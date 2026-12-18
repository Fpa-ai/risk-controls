/* Risk & Controls — covenant monitoring section */
(function () {
  'use strict';
  var A = window.RCApp, C = window.RCC, D = window.RCD, X = window.FPCharts;

  function fmtVal(v, unit) { return unit === '$M' ? C.money(v * 1e6, 0) : C.num(v, 2) + unit; }
  function statusBadge(s) {
    var cls = s === 'Breach' ? 'red' : s === 'Tight' ? 'amber' : 'green';
    return '<span class="badge ' + cls + '">' + s + '</span>';
  }

  function openCovenant(id) {
    var c = C.covenantRows(A.state.entityId).find(function (x) { return x.id === id; });
    if (!c) return;
    A.drawer({
      title: c.name, sub: statusBadge(c.status) + ' · ' + A.safe(c.facility),
      body: '<div class="stat-row">' +
        '<div class="stat-pill"><small>Actual</small><b>' + fmtVal(c.actual, c.unit) + '</b></div>' +
        '<div class="stat-pill"><small>Threshold</small><b>' + fmtVal(c.threshold, c.unit) + '</b></div>' +
        '<div class="stat-pill"><small>Headroom</small><b>' + C.pct(c.headroomPct, 1) + '</b></div>' +
        '<div class="stat-pill"><small>Test date</small><b>' + A.safe(c.testDate) + '</b></div></div>' +
        '<div class="section-label">Test detail</div><div class="kv">' +
        '<span class="k">Covenant ID</span><span class="v">' + A.safe(c.id) + '</span>' +
        '<span class="k">Direction</span><span class="v">' + (c.direction === 'max' ? 'Must not exceed' : 'Must be at least') + '</span>' +
        '<span class="k">Frequency</span><span class="v">' + A.safe(c.frequency) + '</span>' +
        '<span class="k">Owner</span><span class="v">' + A.safe(c.owner) + '</span>' +
        '<span class="k">Policy floor</span><span class="v">' + C.pct(D.policy.covenantHeadroomMin, 0) + ' headroom</span></div>' +
        '<div class="section-label">Assessment</div>' +
        '<div class="insight ' + (c.status === 'Breach' ? 'red' : c.status === 'Tight' ? 'amber' : 'green') + '">' +
        '<div class="insight-ico">' + A.icon(c.status === 'Compliant' ? 'check-circle-2' : 'alert-triangle') + '</div><div>' +
        '<div class="insight-title">' + c.status + '</div><div class="insight-text">' +
        (c.status === 'Compliant'
          ? 'Headroom of ' + C.pct(c.headroomPct, 1) + ' is above the ' + C.pct(D.policy.covenantHeadroomMin, 0) + ' policy floor. Certificate can be prepared on the standard timetable.'
          : c.status === 'Tight'
            ? 'Headroom of ' + C.pct(c.headroomPct, 1) + ' is below the ' + C.pct(D.policy.covenantHeadroomMin, 0) + ' policy floor. Build a remediation plan and pre-agree any waivers before the test date.'
            : 'The test is outside its threshold. Notify lenders within the contractual cure period and convene the risk committee immediately.') +
        '</div></div></div>',
      footer: '<button class="btn" id="covMark">' + A.icon('check') + ' Mark reviewed</button>' +
        '<button class="btn primary" id="covDl">' + A.icon('download') + ' Certificate</button>'
    });
    A.on(A.byId('covMark'), 'click', function () { A.toast('Covenant reviewed', c.id + ' · ' + c.name + ' marked reviewed.', 'success'); A.closeOverlay(); });
    A.on(A.byId('covDl'), 'click', function () { A.toast('Certificate prepared', c.id + ' · ' + c.name + ' certificate downloaded to the browser.', 'success'); A.closeOverlay(); });
  }

  function render() {
    var e = A.state.entityId, s = C.covenantSummary(e), t = X.theme();
    var tight = s.rows.slice(0, 3);

    A.kpiGrid('covKpiGrid', [
      A.kpiCard({ label: 'Covenants compliant', value: s.compliant + ' / ' + s.total, meta: s.total - s.compliant ? (s.total - s.compliant) + ' need attention' : 'All tests inside threshold', icon: 'file-check-2', accent: s.compliant === s.total ? 'var(--green)' : 'var(--amber)', dim: s.compliant === s.total ? 'var(--green-dim)' : 'var(--amber-dim)' }),
      A.kpiCard({ label: 'Covenant breaches', value: String(s.breaches), meta: s.tight + ' tests tight', icon: 'octagon-alert', accent: s.breaches ? 'var(--red)' : 'var(--green)', dim: s.breaches ? 'var(--red-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Minimum headroom', value: C.pct(s.minHeadroom, 1), meta: 'Policy floor ' + C.pct(D.policy.covenantHeadroomMin, 0), icon: 'move-horizontal', accent: s.minHeadroom < D.policy.covenantHeadroomMin ? 'var(--amber)' : 'var(--green)', dim: s.minHeadroom < D.policy.covenantHeadroomMin ? 'var(--amber-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Next test date', value: '31 Dec', meta: 'FY2026 quarterly certificate', icon: 'calendar-check', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Facilities covered', value: String(new Set(s.rows.map(function (c) { return c.facility; })).size), meta: s.total + ' financial covenants', icon: 'landmark', accent: 'var(--violet)', dim: 'var(--violet-dim)' })
    ]);

    X.line('covChart', {
      labels: D.covenantTrend.labels,
      datasets: [
        { label: 'Net leverage', data: D.covenantTrend.leverage, color: t.cyan, fill: true, width: 2.4 },
        { label: 'Covenant maximum', data: D.covenantTrend.leverage.map(function () { return D.covenantTrend.threshold; }), color: t.red, dash: [5, 5], width: 1.6, points: false }
      ],
      yTick: function (v) { return v.toFixed(1) + 'x'; }
    });
    A.html('covFoot', '<span>Latest leverage <b class="num">' + D.covenantTrend.leverage[D.covenantTrend.leverage.length - 1].toFixed(2) + 'x</b> · headroom ' +
      C.num((D.covenantTrend.threshold - D.covenantTrend.leverage[D.covenantTrend.leverage.length - 1]) / D.covenantTrend.threshold * 100, 1) + '%</span>' +
      '<span style="margin-left:auto">Maximum 3.5x · test 31 Dec 2026</span>');

    A.html('covSummary', tight.map(function (c) {
      var cls = c.status === 'Breach' ? 'red' : c.status === 'Tight' ? 'amber' : 'green';
      return '<div class="insight ' + cls + '" style="margin-bottom:8px"><div class="insight-ico">' + A.icon('file-check-2') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + A.safe(c.name) + '</div>' +
        '<div class="insight-text">' + fmtVal(c.actual, c.unit) + ' vs ' + fmtVal(c.threshold, c.unit) + ' · ' + A.safe(c.testDate) + '</div>' +
        '<div class="insight-meta"><span class="badge ' + cls + '">' + C.pct(c.headroomPct, 1) + ' headroom</span>' +
        '<span class="badge neutral">' + A.safe(c.frequency) + '</span></div>' +
        '<div class="meter ' + (c.status === 'Breach' ? 'red' : c.status === 'Tight' ? 'amber' : 'green') + '" style="margin-top:8px"><span style="width:' + Math.min(100, Math.max(4, c.headroomPct * 100)).toFixed(0) + '%"></span></div>' +
        '</div></div>';
    }).join(''));
    A.refreshIcons();

    A.html(A.q('#covTable tbody'), s.rows.map(function (c) {
      return '<tr class="clickable" data-cov="' + c.id + '">' +
        '<td><div class="cell-main">' + A.safe(c.name) + '</div><div class="cell-sub">' + A.safe(c.id) + ' · ' + A.safe(c.owner) + '</div></td>' +
        '<td>' + A.safe(c.facility) + '</td>' +
        '<td><span class="badge neutral">' + (c.direction === 'max' ? 'Maximum' : 'Minimum') + '</span></td>' +
        '<td class="r">' + fmtVal(c.threshold, c.unit) + '</td>' +
        '<td class="r">' + fmtVal(c.actual, c.unit) + '</td>' +
        '<td class="r">' + C.pct(c.headroomPct, 1) + '</td>' +
        '<td>' + A.safe(c.testDate) + '</td>' +
        '<td>' + statusBadge(c.status) + '</td></tr>';
    }).join(''));
    A.qa('[data-cov]').forEach(function (tr) { A.on(tr, 'click', function () { openCovenant(tr.getAttribute('data-cov')); }); });

    A.on(A.byId('covCsv'), 'click', function () {
      A.csv('covenants.csv', ['Covenant', 'Facility', 'Direction', 'Threshold', 'Unit', 'Actual', 'Headroom %', 'Test date', 'Status'],
        s.rows.map(function (c) { return [c.name, c.facility, c.direction, c.threshold, c.unit, c.actual, c.headroomPct.toFixed(4), c.testDate, c.status]; }));
    });
    A.on(A.byId('covPrint'), 'click', A.print);
    A.on(A.byId('covCertificate'), 'click', function () {
      var text = 'FY2026 COVENANT CERTIFICATE PACK\n' + C.entity(e).name + ' · prepared ' + D.todayLong + '\n\n' +
        s.rows.map(function (c) {
          return c.id + ' · ' + c.name + ' (' + c.facility + ')\n' +
            '  Actual ' + fmtVal(c.actual, c.unit) + ' vs threshold ' + fmtVal(c.threshold, c.unit) + ' · ' + c.status + ' · headroom ' + C.pct(c.headroomPct, 1) + '\n' +
            '  Test date ' + c.testDate + ' · owner ' + c.owner + '\n';
        }).join('\n') + '\nOverall: ' + s.compliant + ' of ' + s.total + ' covenants compliant; minimum headroom ' + C.pct(s.minHeadroom, 1) + '.';
      A.modal({
        title: 'Covenant certificate pack', sub: C.entity(e).name + ' · FY2026',
        body: '<div class="report-doc">' + A.safe(text) + '</div>',
        footer: '<button class="btn" id="cpPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="cpClose">Close</button>'
      });
      A.on(A.byId('cpPrint'), 'click', A.print);
      A.on(A.byId('cpClose'), 'click', A.closeOverlay);
    });
  }

  A.section('covenants', render);
})();
