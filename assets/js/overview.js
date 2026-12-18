/* Risk & Controls — overview section */
(function () {
  'use strict';
  var A = window.RCApp, C = window.RCC, D = window.RCD, X = window.FPCharts;

  function renderMatrix(e) {
    var grid = C.riskMatrix(e);
    var h = '<div class="matrix-label"></div>';
    for (var l = 1; l <= 5; l++) h += '<div class="matrix-label">' + l + '</div>';
    grid.forEach(function (row) {
      h += '<div class="matrix-label">' + row.impact + '</div>';
      row.cells.forEach(function (cell) {
        h += '<div class="matrix-cell ' + cell.tone + '" title="' + A.safe(cell.names.join(', ') || 'No risks') + '">' +
          (cell.count ? cell.count : '·') + '</div>';
      });
    });
    A.html('riskMatrix', h);
  }

  function render() {
    var e = A.state.entityId, rs = C.riskSummary(e), t = X.theme();
    A.kpiGrid('rcKpiGrid', C.kpis(e, A.state.decisions).map(function (k) {
      var tone = A.tone(k.tone);
      return A.kpiCard({ label: k.label, value: k.value, icon: k.icon, meta: '<span class="num">' + A.safe(k.sub) + '</span>', accent: tone.accent, dim: tone.dim });
    }));

    renderMatrix(e);

    A.html('topRisks', rs.top.map(function (r) {
      var cls = r.band === 'High' ? 'red' : r.band === 'Medium' ? 'amber' : 'green';
      return '<div class="insight ' + cls + '" style="margin-bottom:8px"><div class="insight-ico">' + A.icon('alert-triangle') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + A.safe(r.name) + '</div>' +
        '<div class="insight-text">' + A.safe(r.category) + ' · owner ' + A.safe(r.owner) + ' · ' + A.safe(r.mitigation) + '</div>' +
        '<div class="insight-meta"><span class="badge neutral">L' + r.likelihood + ' × I' + r.impact + ' = ' + r.score + '</span>' +
        '<span class="badge ' + cls + '">' + r.band + '</span><span class="badge neutral">' + A.safe(r.trend) + '</span></div></div></div>';
    }).join(''));
    A.refreshIcons();

    X.line('riskTrend', {
      labels: D.riskTrend.labels,
      datasets: [
        { label: 'Residual score', data: D.riskTrend.scores, color: t.amber, fill: true, width: 2.4 },
        { label: 'Appetite', data: D.riskTrend.scores.map(function () { return D.policy.riskAppetiteScore; }), color: t.faint, dash: [5, 5], width: 1.4, points: false }
      ]
    });
    A.html('riskTrendFoot', '<span>Current score <b class="num">' + C.num(rs.score, 0) + '</b> · ' + C.riskBand(rs.score) + '</span>' +
      '<span style="margin-left:auto">Appetite ceiling ' + D.policy.riskAppetiteScore + ' · ' + rs.high + ' high risks</span>');

    A.listAlerts('rcAlertList');

    A.html(A.q('#incTable tbody'), C.incidentRows(e).map(function (i) {
      var sev = i.severity === 'High' ? 'red' : i.severity === 'Medium' ? 'amber' : 'green';
      var st = i.status === 'Open' ? 'amber' : 'neutral';
      return '<tr><td><div class="cell-main">' + A.safe(i.title) + '</div><div class="cell-sub">' + A.safe(i.id) + ' · ' + A.safe(i.date) + '</div></td>' +
        '<td>' + A.safe(i.category) + '</td><td><span class="badge ' + sev + '">' + A.safe(i.severity) + '</span></td>' +
        '<td><span class="badge ' + st + '">' + A.safe(i.status) + '</span></td><td>' + A.safe(i.owner) + '</td><td>' + A.safe(i.impact) + '</td></tr>';
    }).join(''));

    A.insightList('rcInsights', C.insights(e, A.state.decisions));
    A.html('rcDisc', D.disclaimer);
    A.refreshIcons();

    A.on(A.byId('ovCsv'), 'click', function () {
      A.csv('risk-register.csv', ['Risk', 'Category', 'Likelihood', 'Impact', 'Score', 'Band', 'Owner', 'Trend'],
        rs.rows.map(function (r) { return [r.name, r.category, r.likelihood, r.impact, r.score, r.band, r.owner, r.trend]; }));
    });
    A.on(A.byId('incCsv'), 'click', function () {
      A.csv('incidents.csv', ['ID', 'Incident', 'Date', 'Category', 'Severity', 'Status', 'Owner', 'Impact'],
        C.incidentRows(e).map(function (i) { return [i.id, i.title, i.date, i.category, i.severity, i.status, i.owner, i.impact]; }));
    });
    A.on(A.byId('ovPrint'), 'click', A.print);
    A.on(A.byId('ovAlerts2'), 'click', A.openAlerts);
    A.on(A.byId('ovReport'), 'click', function () {
      var lim = C.limitsSummary(e), cov = C.covenantSummary(e), ctl = C.controlSummary(e), appr = C.approvalSummary(e, A.state.decisions), inc = C.incidentSummary(e);
      var text = 'RISK & CONTROLS SUMMARY\n' + C.entity(e).name + ' · ' + D.todayLong + '\n\n' +
        'Residual risk score: ' + C.num(rs.score, 0) + '/100 (' + C.riskBand(rs.score) + ') · appetite ≤ ' + D.policy.riskAppetiteScore + '\n' +
        'Risks: ' + rs.high + ' high, ' + rs.medium + ' medium, ' + rs.low + ' low\n\n' +
        'Counterparty exposure: ' + C.money(lim.exposure, 1) + ' against ' + C.money(lim.limit, 1) + ' of limits (' + C.pct(lim.utilisation, 0) + ')\n' +
        'Limit breaches: ' + lim.breaches + ' · watch: ' + lim.watch + '\n\n' +
        'Covenants: ' + cov.compliant + '/' + cov.total + ' compliant · minimum headroom ' + C.pct(cov.minHeadroom, 0) + '\n' +
        'Controls: ' + C.pct(ctl.passRate, 0) + ' pass rate · ' + ctl.evidenceGaps + ' evidence gaps · ' + ctl.fail + ' failing\n' +
        'Approvals: ' + appr.pending + ' pending (' + C.money(appr.value, 1) + ') · ' + appr.overdue + ' overdue · ' + appr.sod + ' SoD exceptions\n' +
        'Incidents: ' + inc.open + ' open · ' + inc.highOpen + ' high severity\n\n' +
        'Top risks:\n' + rs.top.map(function (r, i) { return (i + 1) + '. ' + r.name + ' (L' + r.likelihood + '×I' + r.impact + ', ' + r.band + ') — ' + r.mitigation; }).join('\n');
      A.modal({
        title: 'Risk & controls report', sub: C.entity(e).name + ' · FY2026',
        body: '<div class="report-doc">' + A.safe(text) + '</div>',
        footer: '<button class="btn" id="repPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="repClose">Close</button>'
      });
      A.on(A.byId('repPrint'), 'click', A.print);
      A.on(A.byId('repClose'), 'click', A.closeOverlay);
    });
  }

  A.section('overview', render);
})();
