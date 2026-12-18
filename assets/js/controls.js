/* Risk & Controls — control testing section */
(function () {
  'use strict';
  var A = window.RCApp, C = window.RCC, D = window.RCD, X = window.FPCharts;

  function resultBadge(r) {
    var cls = r === 'Pass' ? 'green' : r === 'Partial' ? 'amber' : 'red';
    return '<span class="badge ' + cls + '">' + r + '</span>';
  }

  function openControl(id) {
    var c = C.controlRows(A.state.entityId).find(function (x) { return x.id === id; });
    if (!c) return;
    var action = c.result === 'Pass'
      ? 'The control operated effectively in the last test. Keep the existing evidence pack and cadence.'
      : c.result === 'Partial'
        ? 'The control operated with exceptions. Refresh the evidence pack, agree an owner per exception and retest within 30 days.'
        : 'The control did not operate effectively. Escalate to the process owner, remediate immediately and retest before the next reporting close.';
    A.drawer({
      title: c.name, sub: resultBadge(c.result) + ' · ' + A.safe(c.id) + ' · ' + A.safe(c.area),
      body: '<div class="stat-row">' +
        '<div class="stat-pill"><small>Result</small><b>' + A.safe(c.result) + '</b></div>' +
        '<div class="stat-pill"><small>Evidence</small><b>' + A.safe(c.evidence) + '</b></div>' +
        '<div class="stat-pill"><small>Issues</small><b>' + c.issues + '</b></div>' +
        '<div class="stat-pill"><small>Last test</small><b>' + A.safe(c.lastTest) + '</b></div></div>' +
        '<div class="section-label">Control detail</div><div class="kv">' +
        '<span class="k">Area</span><span class="v">' + A.safe(c.area) + '</span>' +
        '<span class="k">Owner</span><span class="v">' + A.safe(c.owner) + '</span>' +
        '<span class="k">Frequency</span><span class="v">' + A.safe(c.frequency) + '</span>' +
        '<span class="k">Severity</span><span class="v">' + A.safe(c.severity) + '</span>' +
        '<span class="k">Evidence status</span><span class="v">' + A.safe(c.evidence) + '</span></div>' +
        '<div class="section-label">Assessment</div>' +
        '<div class="insight ' + (c.result === 'Pass' ? 'green' : c.result === 'Partial' ? 'amber' : 'red') + '">' +
        '<div class="insight-ico">' + A.icon(c.result === 'Pass' ? 'check-circle-2' : 'alert-triangle') + '</div><div>' +
        '<div class="insight-title">' + c.result + '</div><div class="insight-text">' + A.safe(action) + '</div></div></div>',
      footer: '<button class="btn" id="askEvidence">' + A.icon('file-search') + ' Request evidence</button>' +
        '<button class="btn primary" id="markTested">' + A.icon('refresh-ccw') + ' Mark retested</button>'
    });
    A.on(A.byId('askEvidence'), 'click', function () { A.toast('Evidence requested', c.owner + ' asked to upload ' + c.name + ' evidence.', 'success'); A.closeOverlay(); });
    A.on(A.byId('markTested'), 'click', function () { A.toast('Control retested', c.name + ' marked retested in the sample workspace.', 'success'); A.closeOverlay(); });
  }

  function render() {
    var e = A.state.entityId, s = C.controlSummary(e), t = X.theme();
    var bad = s.rows.filter(function (c) { return c.result !== 'Pass'; });

    A.kpiGrid('ctlKpiGrid', [
      A.kpiCard({ label: 'Controls in scope', value: String(s.total), meta: 'Finance, treasury and procurement', icon: 'shield-check', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Pass rate', value: C.pct(s.passRate, 0), meta: 'Target ' + C.pct(D.policy.controlPassTarget, 0), icon: 'check-circle-2', accent: s.passRate >= D.policy.controlPassTarget ? 'var(--green)' : 'var(--amber)', dim: s.passRate >= D.policy.controlPassTarget ? 'var(--green-dim)' : 'var(--amber-dim)' }),
      A.kpiCard({ label: 'Failing controls', value: String(s.fail), meta: s.partial + ' partial', icon: 'x-circle', accent: s.fail ? 'var(--red)' : 'var(--green)', dim: s.fail ? 'var(--red-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Evidence gaps', value: String(s.evidenceGaps), meta: 'Incomplete or missing packs', icon: 'file-warning', accent: s.evidenceGaps ? 'var(--amber)' : 'var(--green)', dim: s.evidenceGaps ? 'var(--amber-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'High-severity issues', value: String(s.highIssues), meta: 'Escalate to audit committee', icon: 'octagon-alert', accent: s.highIssues ? 'var(--red)' : 'var(--green)', dim: s.highIssues ? 'var(--red-dim)' : 'var(--green-dim)' })
    ]);

    X.doughnut('ctlDonut', {
      labels: ['Pass', 'Partial', 'Fail'],
      data: [s.pass, s.partial, s.fail],
      colors: [t.green, t.amber, t.red],
      legendPosition: 'bottom',
      cutout: '64%'
    });

    var areas = {};
    s.rows.forEach(function (c) {
      if (!areas[c.area]) areas[c.area] = { pass: 0, partial: 0, fail: 0 };
      areas[c.area][c.result.toLowerCase()]++;
    });
    var areaNames = Object.keys(areas);
    X.stackedBar('ctlArea', {
      labels: areaNames,
      datasets: [
        { label: 'Pass', data: areaNames.map(function (a) { return areas[a].pass; }), color: t.green, stack: 's' },
        { label: 'Partial', data: areaNames.map(function (a) { return areas[a].partial; }), color: t.amber, stack: 's' },
        { label: 'Fail', data: areaNames.map(function (a) { return areas[a].fail; }), color: t.red, stack: 's' }
      ],
      yTick: function (v) { return v; }
    });

    A.html(A.q('#ctlTable tbody'), s.rows.map(function (c) {
      return '<tr class="clickable" data-ctl="' + c.id + '">' +
        '<td><div class="cell-main">' + A.safe(c.name) + '</div><div class="cell-sub">' + A.safe(c.id) + ' · ' + A.safe(c.severity) + ' severity</div></td>' +
        '<td>' + A.safe(c.area) + '</td><td>' + A.safe(c.owner) + '</td><td>' + A.safe(c.frequency) + '</td><td>' + A.safe(c.lastTest) + '</td>' +
        '<td>' + resultBadge(c.result) + '</td>' +
        '<td><span class="badge ' + (c.evidence === 'Complete' ? 'green' : c.evidence === 'Partial' ? 'amber' : 'red') + '">' + A.safe(c.evidence) + '</span></td>' +
        '<td class="r">' + c.issues + '</td></tr>';
    }).join(''));
    A.qa('[data-ctl]').forEach(function (tr) { A.on(tr, 'click', function () { openControl(tr.getAttribute('data-ctl')); }); });

    A.insightList('ctlRemediation', bad.length ? bad.map(function (c) {
      var cls = c.result === 'Fail' ? 'red' : 'amber';
      return { tone: cls, icon: c.result === 'Fail' ? 'x-circle' : 'alert-triangle', title: c.name + ' · ' + c.result, text: c.owner + ' · ' + c.frequency + ' · ' + c.issues + ' issue' + (c.issues === 1 ? '' : 's') + '. ' + (c.evidence === 'Missing' ? 'Evidence pack is missing — rebuild before retest.' : 'Refresh the partial evidence pack and retest within 30 days.') };
    }) : [{ tone: 'good', icon: 'shield-check', title: 'No remediation required', text: 'Every control in scope passed its last test with complete evidence.' }]);

    A.insightList('ctlInsights', [
      { tone: s.passRate >= D.policy.controlPassTarget ? 'good' : 'warn', icon: 'shield-check', title: 'Pass rate ' + C.pct(s.passRate, 0) + ' vs ' + C.pct(D.policy.controlPassTarget, 0) + ' target', text: s.pass + ' of ' + s.total + ' controls passed. ' + (s.fail + s.partial) + ' need remediation before the audit committee review.' },
      { tone: s.highIssues ? 'warn' : 'good', icon: 'octagon-alert', title: s.highIssues + ' controls with high-severity issues', text: 'Journal entry approval and segregation-of-duties access are the priority. Both carry evidence gaps and open exceptions.' },
      { tone: s.evidenceGaps ? 'warn' : 'good', icon: 'file-warning', title: s.evidenceGaps + ' evidence packs incomplete', text: 'Evidence must be complete before a control can be signed off. Assign an owner per gap and attach the pack to the control record.' },
      { tone: 'info', icon: 'calendar-check', title: 'Retest window', text: 'Failed controls have 30 days to remediate; partial controls retest in the next quarterly cycle. All results roll into the FY2026 control report.' }
    ]);
    A.refreshIcons();

    A.on(A.byId('ctlCsv'), 'click', function () {
      A.csv('control-testing.csv', ['ID', 'Control', 'Area', 'Owner', 'Frequency', 'Last test', 'Result', 'Evidence', 'Issues', 'Severity'],
        s.rows.map(function (c) { return [c.id, c.name, c.area, c.owner, c.frequency, c.lastTest, c.result, c.evidence, c.issues, c.severity]; }));
    });
    A.on(A.byId('ctlPrint'), 'click', A.print);
    A.on(A.byId('ctlReport'), 'click', function () {
      var text = 'FY2026 CONTROL TESTING REPORT\n' + C.entity(e).name + ' · ' + D.todayLong + '\n\n' +
        'Controls in scope: ' + s.total + '\nPass rate: ' + C.pct(s.passRate, 1) + ' (target ' + C.pct(D.policy.controlPassTarget, 0) + ')\n' +
        'Pass: ' + s.pass + ' · Partial: ' + s.partial + ' · Fail: ' + s.fail + '\n' +
        'Evidence gaps: ' + s.evidenceGaps + ' · High-severity issues: ' + s.highIssues + '\n\n' +
        'Remediation:\n' + (bad.length ? bad.map(function (c) { return '• ' + c.name + ' (' + c.result + ') — ' + c.owner + ', ' + c.issues + ' issues'; }).join('\n') : '• None') +
        '\n\nNext steps:\n1. Rebuild missing evidence packs.\n2. Retest failed controls within 30 days.\n3. Report outcomes to the audit committee.\n4. Update the risk register for any residual exposure.';
      A.modal({
        title: 'Control testing report', sub: C.entity(e).name + ' · FY2026',
        body: '<div class="report-doc">' + A.safe(text) + '</div>',
        footer: '<button class="btn" id="crPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="crClose">Close</button>'
      });
      A.on(A.byId('crPrint'), 'click', A.print);
      A.on(A.byId('crClose'), 'click', A.closeOverlay);
    });
  }

  A.section('controls', render);
})();
