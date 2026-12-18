/* ============================================================================
   FPA AI — Risk & Controls Studio · calculation engine
   ========================================================================== */
window.RCC = (function () {
  'use strict';
  var D = window.RCD;

  function money(v, dp) {
    dp = dp == null ? 1 : dp;
    var n = Math.abs(v || 0);
    if (n >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (v / 1e6).toFixed(dp) + 'M';
    if (n >= 1e3) return '$' + (v / 1e3).toFixed(0) + 'K';
    return '$' + (v || 0).toFixed(0);
  }
  function moneyFull(v) { return '$' + Math.round(v || 0).toLocaleString('en-US'); }
  function num(v, dp) { return (v || 0).toFixed(dp == null ? 1 : dp); }
  function pct(v, dp) { return ((v || 0) * 100).toFixed(dp == null ? 1 : dp) + '%'; }
  function signedPct(v) { return (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function sum(arr, fn) { return arr.reduce(function (a, x) { return a + (fn ? fn(x) : x); }, 0); }

  function entity(id) { return D.entities.find(function (e) { return e.id === id; }) || D.entities[0]; }
  function scopeLabel(id) { var e = entity(id); return e.id === 'all' ? 'Group consolidated' : e.name; }
  function match(rec, entityId) { return entityId === 'all' || rec.entity === 'all' || rec.entity === entityId; }

  /* -------------------------------------------------------- counterparties -- */
  function counterpartyRows(entityId) {
    return D.counterparties.filter(function (c) { return c.entity === entityId || entityId === 'all'; }).map(function (c) {
      var util = c.limit ? c.exposure / c.limit : 0;
      var status = util > 1 ? 'Breach' : util >= D.policy.limitWarning ? 'Watch' : 'OK';
      return Object.assign({}, c, { utilisation: util, headroom: c.limit - c.exposure, status: status });
    }).sort(function (a, b) { return b.exposure - a.exposure; });
  }
  function limitsSummary(entityId) {
    var rows = counterpartyRows(entityId);
    var exposure = sum(rows, function (c) { return c.exposure; });
    var limit = sum(rows, function (c) { return c.limit; });
    return {
      exposure: exposure, limit: limit, headroom: limit - exposure,
      utilisation: limit ? exposure / limit : 0,
      breaches: rows.filter(function (c) { return c.status === 'Breach'; }).length,
      watch: rows.filter(function (c) { return c.status === 'Watch'; }).length,
      rows: rows
    };
  }

  /* -------------------------------------------------------------- covenants -- */
  function covenantRows(entityId) {
    return D.covenants.filter(function (c) { return match(c, entityId); }).map(function (c) {
      var headroomPct = c.direction === 'max'
        ? (c.threshold - c.actual) / c.threshold
        : (c.actual - c.threshold) / c.threshold;
      var status = headroomPct < 0 ? 'Breach' : headroomPct < D.policy.covenantHeadroomMin ? 'Tight' : 'Compliant';
      return Object.assign({}, c, { headroomPct: headroomPct, headroomAbs: Math.abs(c.actual - c.threshold), status: status });
    }).sort(function (a, b) { return a.headroomPct - b.headroomPct; });
  }
  function covenantSummary(entityId) {
    var rows = covenantRows(entityId);
    return {
      total: rows.length,
      compliant: rows.filter(function (c) { return c.status === 'Compliant'; }).length,
      tight: rows.filter(function (c) { return c.status === 'Tight'; }).length,
      breaches: rows.filter(function (c) { return c.status === 'Breach'; }).length,
      minHeadroom: rows.length ? Math.min.apply(null, rows.map(function (c) { return c.headroomPct; })) : 0,
      rows: rows
    };
  }

  /* -------------------------------------------------------------- approvals -- */
  function approvalRows(entityId, decisions) {
    decisions = decisions || {};
    return D.approvals.filter(function (a) { return a.entity === entityId || entityId === 'all'; }).map(function (a) {
      var decision = decisions[a.id] || 'Pending';
      return Object.assign({}, a, {
        decision: decision,
        overdue: decision === 'Pending' && a.ageDays > D.policy.approvalSlaDays,
        status: decision === 'Pending' ? (a.ageDays > D.policy.approvalSlaDays ? 'Overdue' : 'Pending') : decision
      });
    }).sort(function (a, b) { return b.ageDays - a.ageDays; });
  }
  function approvalSummary(entityId, decisions) {
    var rows = approvalRows(entityId, decisions);
    var pending = rows.filter(function (a) { return a.decision === 'Pending'; });
    return {
      total: rows.length, pending: pending.length,
      value: sum(pending, function (a) { return a.amount; }),
      overdue: pending.filter(function (a) { return a.overdue; }).length,
      sod: pending.filter(function (a) { return a.sod; }).length,
      approved: rows.filter(function (a) { return a.decision === 'Approved'; }).length,
      held: rows.filter(function (a) { return a.decision === 'Held'; }).length,
      rows: rows
    };
  }

  /* --------------------------------------------------------------- controls -- */
  function controlRows(entityId) {
    return D.controls.filter(function (c) { return match(c, entityId); });
  }
  function controlSummary(entityId) {
    var rows = controlRows(entityId);
    var pass = rows.filter(function (c) { return c.result === 'Pass'; }).length;
    var partial = rows.filter(function (c) { return c.result === 'Partial'; }).length;
    var fail = rows.filter(function (c) { return c.result === 'Fail'; }).length;
    return {
      total: rows.length, pass: pass, partial: partial, fail: fail,
      passRate: rows.length ? pass / rows.length : 0,
      evidenceGaps: rows.filter(function (c) { return c.evidence !== 'Complete'; }).length,
      highIssues: rows.filter(function (c) { return c.severity === 'High' || c.issues >= 3; }).length,
      rows: rows
    };
  }

  /* --------------------------------------------------------------- incidents -- */
  function incidentRows(entityId) {
    return D.incidents.filter(function (i) { return match(i, entityId); })
      .sort(function (a, b) { return b.date < a.date ? -1 : 1; });
  }
  function incidentSummary(entityId) {
    var rows = incidentRows(entityId);
    return {
      total: rows.length,
      open: rows.filter(function (i) { return i.status === 'Open'; }).length,
      highOpen: rows.filter(function (i) { return i.status === 'Open' && i.severity === 'High'; }).length,
      rows: rows
    };
  }

  /* ------------------------------------------------------------ risk register -- */
  function riskRows(entityId) {
    return D.risks.filter(function (r) { return match(r, entityId); }).map(function (r) {
      var score = r.likelihood * r.impact;
      var band = score >= 15 ? 'High' : score >= 8 ? 'Medium' : 'Low';
      return Object.assign({}, r, { score: score, band: band });
    }).sort(function (a, b) { return b.score - a.score; });
  }
  function riskScore(entityId) {
    var rows = riskRows(entityId);
    return rows.length ? sum(rows, function (r) { return r.score; }) / (rows.length * 25) * 100 : 0;
  }
  function riskBand(score) {
    return score >= 75 ? 'Severe' : score >= 55 ? 'High' : score >= 35 ? 'Moderate' : 'Low';
  }
  function riskMatrix(entityId) {
    var rows = riskRows(entityId);
    var grid = [];
    for (var impact = 5; impact >= 1; impact--) {
      var line = [];
      for (var likelihood = 1; likelihood <= 5; likelihood++) {
        var hits = rows.filter(function (r) { return r.impact === impact && r.likelihood === likelihood; });
        var score = likelihood * impact;
        line.push({ likelihood: likelihood, impact: impact, count: hits.length, names: hits.map(function (r) { return r.name; }), tone: score >= 15 ? 'high' : score >= 8 ? 'med' : 'low' });
      }
      grid.push({ impact: impact, cells: line });
    }
    return grid;
  }
  function riskSummary(entityId) {
    var rows = riskRows(entityId);
    return {
      total: rows.length,
      high: rows.filter(function (r) { return r.band === 'High'; }).length,
      medium: rows.filter(function (r) { return r.band === 'Medium'; }).length,
      low: rows.filter(function (r) { return r.band === 'Low'; }).length,
      top: rows.slice(0, 4),
      score: riskScore(entityId),
      rows: rows
    };
  }

  /* --------------------------------------------------------------- overview -- */
  function kpis(entityId, decisions) {
    var rs = riskSummary(entityId);
    var inc = incidentSummary(entityId);
    var ctl = controlSummary(entityId);
    var lim = limitsSummary(entityId);
    var appr = approvalSummary(entityId, decisions);
    return [
      { label: 'Residual risk score', value: num(rs.score, 0) + ' / 100', sub: riskBand(rs.score) + ' · appetite ≤ ' + D.policy.riskAppetiteScore, icon: 'gauge', tone: rs.score > D.policy.riskAppetiteScore ? 'amber' : 'green', href: '#overview' },
      { label: 'Open incidents', value: String(inc.open), sub: inc.highOpen + ' high severity', icon: 'siren', tone: inc.highOpen ? 'red' : inc.open ? 'amber' : 'green', href: '#overview' },
      { label: 'Controls passing', value: pct(ctl.passRate, 0), sub: ctl.pass + ' of ' + ctl.total + ' · target ' + pct(D.policy.controlPassTarget, 0), icon: 'shield-check', tone: ctl.passRate >= D.policy.controlPassTarget ? 'green' : 'amber', href: '#controls' },
      { label: 'Limit breaches', value: String(lim.breaches), sub: lim.watch + ' counterparties on watch', icon: 'gauge-circle', tone: lim.breaches ? 'red' : 'green', href: '#limits' },
      { label: 'Pending approvals', value: String(appr.pending), sub: money(appr.value, 1) + ' · ' + appr.overdue + ' overdue', icon: 'clipboard-check', tone: appr.overdue ? 'amber' : 'cyan', href: '#approvals' },
      { label: 'Covenant breaches', value: String(covenantSummary(entityId).breaches), sub: covenantSummary(entityId).compliant + ' compliant · min headroom ' + pct(covenantSummary(entityId).minHeadroom, 0), icon: 'file-check-2', tone: covenantSummary(entityId).breaches ? 'red' : 'green', href: '#covenants' }
    ];
  }

  /* ---------------------------------------------------------------- insights -- */
  function insights(entityId, decisions) {
    var rs = riskSummary(entityId);
    var lim = limitsSummary(entityId);
    var cov = covenantSummary(entityId);
    var appr = approvalSummary(entityId, decisions);
    var ctl = controlSummary(entityId);
    var inc = incidentSummary(entityId);
    var tight = cov.rows[0];
    var watch = lim.rows.filter(function (c) { return c.status !== 'OK'; });
    return [
      { tone: rs.score > D.policy.riskAppetiteScore ? 'warn' : 'good', icon: 'gauge', title: 'Residual risk score ' + num(rs.score, 0) + ' / 100 (' + riskBand(rs.score) + ')', text: rs.high + ' high, ' + rs.medium + ' medium and ' + rs.low + ' low residual risks. Top exposure: ' + (rs.top[0] ? rs.top[0].name : '—') + '.' },
      { tone: watch.length ? 'warn' : 'good', icon: 'gauge-circle', title: lim.breaches + ' limit breach' + (lim.breaches === 1 ? '' : 'es') + ' · ' + lim.watch + ' on watch', text: 'Exposure is ' + money(lim.exposure, 1) + ' against ' + money(lim.limit, 1) + ' of approved limits (' + pct(lim.utilisation, 0) + ' utilisation).' + (watch.length ? ' Nearest: ' + watch[0].name + ' at ' + pct(watch[0].utilisation, 0) + '.' : '') },
      { tone: tight && tight.status !== 'Compliant' ? 'warn' : 'good', icon: 'file-check-2', title: cov.compliant + ' of ' + cov.total + ' covenants compliant', text: tight ? 'Tightest test is ' + tight.name + ' with ' + pct(tight.headroomPct, 0) + ' headroom against the ' + tight.threshold + tight.unit + ' threshold. All facilities test on ' + tight.testDate + '.' : 'No covenant tests configured.' },
      { tone: appr.overdue ? 'warn' : 'good', icon: 'clipboard-check', title: appr.pending + ' approvals pending · ' + appr.overdue + ' overdue', text: money(appr.value, 1) + ' of requests awaiting a decision, including ' + appr.sod + ' segregation-of-duties exceptions.' },
      { tone: ctl.evidenceGaps ? 'warn' : 'good', icon: 'shield-check', title: ctl.passRate >= D.policy.controlPassTarget ? 'Controls at ' + pct(ctl.passRate, 0) + ' pass rate' : 'Control pass rate ' + pct(ctl.passRate, 0) + ' below target', text: ctl.fail + ' failing and ' + ctl.partial + ' partial controls; ' + ctl.evidenceGaps + ' have incomplete evidence and ' + inc.open + ' incidents remain open.' }
    ];
  }

  /* ------------------------------------------------------------------ alerts -- */
  function alerts(entityId, decisions) {
    var out = [];
    var lim = limitsSummary(entityId);
    var cov = covenantSummary(entityId);
    var appr = approvalSummary(entityId, decisions);
    var ctl = controlSummary(entityId);
    var inc = incidentSummary(entityId);
    var rs = riskSummary(entityId);
    if (lim.breaches) out.push({ tone: 'danger', title: lim.breaches + ' counterparty limit breach', meta: 'Exposure above approved limit', view: 'limits' });
    if (lim.watch) out.push({ tone: 'warn', title: lim.watch + ' counterparties near their limit', meta: 'Utilisation above ' + pct(D.policy.limitWarning, 0), view: 'limits' });
    if (cov.breaches) out.push({ tone: 'danger', title: 'Covenant breach', meta: cov.breaches + ' test outside threshold', view: 'covenants' });
    if (cov.tight) out.push({ tone: 'warn', title: cov.tight + ' covenant test tight', meta: 'Headroom below ' + pct(D.policy.covenantHeadroomMin, 0), view: 'covenants' });
    if (appr.overdue) out.push({ tone: 'warn', title: appr.overdue + ' approvals overdue', meta: 'Above the ' + D.policy.approvalSlaDays + '-day SLA', view: 'approvals' });
    if (appr.sod) out.push({ tone: 'danger', title: appr.sod + ' segregation-of-duties exceptions', meta: 'Requester can influence the outcome', view: 'approvals' });
    if (ctl.fail) out.push({ tone: 'danger', title: ctl.fail + ' controls failing', meta: ctl.evidenceGaps + ' evidence gaps', view: 'controls' });
    else if (ctl.partial) out.push({ tone: 'warn', title: ctl.partial + ' controls partially effective', meta: ctl.evidenceGaps + ' evidence gaps', view: 'controls' });
    if (inc.highOpen) out.push({ tone: 'danger', title: inc.highOpen + ' high-severity incidents open', meta: inc.open + ' incidents in total', view: 'overview' });
    if (rs.score > D.policy.riskAppetiteScore) out.push({ tone: 'warn', title: 'Risk score above appetite', meta: num(rs.score, 0) + ' vs ≤ ' + D.policy.riskAppetiteScore, view: 'overview' });
    return out;
  }

  /* --------------------------------------------------------------- copilot -- */
  function copilotReply(q, entityId, decisions) {
    var s = (q || '').toLowerCase();
    var label = entity(entityId).short;
    var rs = riskSummary(entityId);
    var lim = limitsSummary(entityId);
    var cov = covenantSummary(entityId);
    var appr = approvalSummary(entityId, decisions);
    var ctl = controlSummary(entityId);
    var inc = incidentSummary(entityId);

    if (/score|top risk|biggest risk|risk register|heat|exposure/.test(s)) {
      return {
        tone: rs.score > D.policy.riskAppetiteScore ? 'warn' : 'good',
        title: 'Risk profile — ' + label,
        text: 'Residual risk score is ' + num(rs.score, 0) + '/100 (' + riskBand(rs.score) + '). The largest exposures are ' +
          rs.top.slice(0, 3).map(function (r) { return r.name + ' (' + r.likelihood + '×' + r.impact + ')'; }).join(', ') + '.',
        metrics: [{ label: 'Score', value: num(rs.score, 0) }, { label: 'High risks', value: String(rs.high) }, { label: 'Appetite', value: '≤' + D.policy.riskAppetiteScore }],
        note: 'Open the overview for the 5×5 heat map and the full register.'
      };
    }
    if (/counterpart|limit|bank|exposure|fx/.test(s)) {
      var watch = lim.rows.filter(function (c) { return c.status !== 'OK'; });
      return {
        tone: watch.length ? 'warn' : 'good',
        title: 'Counterparty limits — ' + label,
        text: 'Exposure is ' + money(lim.exposure, 1) + ' against ' + money(lim.limit, 1) + ' of limits (' + pct(lim.utilisation, 0) + ' used). ' +
          (watch.length ? 'Watch list: ' + watch.map(function (c) { return c.name + ' ' + pct(c.utilisation, 0); }).join(', ') + '.' : 'Every counterparty is inside its warning threshold.'),
        metrics: [{ label: 'Exposure', value: money(lim.exposure, 1) }, { label: 'Headroom', value: money(lim.headroom, 1) }, { label: 'Breaches', value: String(lim.breaches) }],
        note: 'Breaches require treasury sign-off and a remediation plan within five business days.'
      };
    }
    if (/covenant|complian|facility|leverage|headroom/.test(s)) {
      var tight = cov.rows[0];
      return {
        tone: cov.breaches || cov.tight ? 'warn' : 'good',
        title: 'Covenant position — ' + label,
        text: cov.compliant + ' of ' + cov.total + ' tests are compliant' + (cov.tight ? '; ' + cov.tight + ' are tight' : '') + '. ' +
          (tight ? 'The tightest is ' + tight.name + ' at ' + tight.actual + tight.unit + ' against a ' + tight.threshold + tight.unit + ' threshold (' + pct(tight.headroomPct, 0) + ' headroom).' : ''),
        metrics: [{ label: 'Compliant', value: cov.compliant + '/' + cov.total }, { label: 'Min headroom', value: pct(cov.minHeadroom, 0) }, { label: 'Breaches', value: String(cov.breaches) }],
        note: 'Next test date is 31 December 2026; certificates are prepared by group treasury.'
      };
    }
    if (/approval|queue|overdue|sod|segregation|decision/.test(s)) {
      return {
        tone: appr.overdue || appr.sod ? 'warn' : 'good',
        title: 'Approval queue — ' + label,
        text: appr.pending + ' requests are pending worth ' + money(appr.value, 1) + '; ' + appr.overdue + ' are beyond the ' + D.policy.approvalSlaDays + '-day SLA and ' + appr.sod + ' carry a segregation-of-duties exception.',
        metrics: [{ label: 'Pending', value: String(appr.pending) }, { label: 'Value', value: money(appr.value, 1) }, { label: 'SoD exceptions', value: String(appr.sod) }],
        note: 'Use the Approvals screen to approve, hold or inspect the trail.'
      };
    }
    if (/control|audit|evidence|test|pass/.test(s)) {
      var bad = ctl.rows.filter(function (c) { return c.result !== 'Pass'; });
      return {
        tone: ctl.passRate >= D.policy.controlPassTarget ? 'good' : 'warn',
        title: 'Control testing — ' + label,
        text: 'Pass rate is ' + pct(ctl.passRate, 0) + ' (' + ctl.pass + '/' + ctl.total + ') against a ' + pct(D.policy.controlPassTarget, 0) + ' target. ' +
          (bad.length ? 'Attention: ' + bad.map(function (c) { return c.name + ' (' + c.result + ')'; }).join(', ') + '.' : 'All tested controls are passing.'),
        metrics: [{ label: 'Pass rate', value: pct(ctl.passRate, 0) }, { label: 'Failing', value: String(ctl.fail) }, { label: 'Evidence gaps', value: String(ctl.evidenceGaps) }],
        note: 'Failing controls have 30 days to remediate before escalation to the audit committee.'
      };
    }
    if (/incident|issue|breach|event/.test(s)) {
      return {
        tone: inc.highOpen ? 'warn' : 'info',
        title: 'Incident position — ' + label,
        text: inc.open + ' incidents are open, including ' + inc.highOpen + ' high severity. ' +
          inc.rows.filter(function (i) { return i.status === 'Open'; }).slice(0, 3).map(function (i) { return i.title; }).join('; ') + '.',
        metrics: [{ label: 'Open', value: String(inc.open) }, { label: 'High', value: String(inc.highOpen) }, { label: 'Total', value: String(inc.total) }],
        note: 'High-severity incidents are reviewed at the monthly risk committee.'
      };
    }
    return {
      tone: 'info', title: 'Risk snapshot — ' + label,
      text: 'Risk score ' + num(rs.score, 0) + '/100, ' + lim.breaches + ' limit breaches, ' + cov.compliant + '/' + cov.total + ' covenants compliant, ' + ctl.fail + ' failing controls and ' + appr.pending + ' pending approvals.',
      metrics: [{ label: 'Risk score', value: num(rs.score, 0) }, { label: 'Controls', value: pct(ctl.passRate, 0) }, { label: 'Approvals', value: String(appr.pending) }],
      note: 'Ask about limits, covenants, approvals, controls, incidents or the top risks.'
    };
  }

  return {
    money: money, moneyFull: moneyFull, num: num, pct: pct, signedPct: signedPct, clamp: clamp, sum: sum,
    entity: entity, scopeLabel: scopeLabel,
    counterpartyRows: counterpartyRows, limitsSummary: limitsSummary,
    covenantRows: covenantRows, covenantSummary: covenantSummary,
    approvalRows: approvalRows, approvalSummary: approvalSummary,
    controlRows: controlRows, controlSummary: controlSummary,
    incidentRows: incidentRows, incidentSummary: incidentSummary,
    riskRows: riskRows, riskScore: riskScore, riskBand: riskBand, riskMatrix: riskMatrix, riskSummary: riskSummary,
    kpis: kpis, insights: insights, alerts: alerts, copilotReply: copilotReply
  };
})();
