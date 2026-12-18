/* Risk & Controls — counterparty limits section */
(function () {
  'use strict';
  var A = window.RCApp, C = window.RCC, D = window.RCD, X = window.FPCharts;

  function statusBadge(s) {
    var cls = s === 'Breach' ? 'red' : s === 'Watch' ? 'amber' : 'green';
    return '<span class="badge ' + cls + '">' + s + '</span>';
  }

  function openCounterparty(id) {
    var c = C.counterpartyRows(A.state.entityId).find(function (x) { return x.id === id; });
    if (!c) return;
    var action = c.status === 'Breach'
      ? 'Exposure is above the approved limit. Reduce immediately, escalate to treasury and freeze new exposure until the limit is reset.'
      : c.status === 'Watch'
        ? 'Utilisation is above the ' + C.pct(D.policy.limitWarning, 0) + ' warning threshold. Prepare a reduction plan and review the limit at the next treasury meeting.'
        : 'Inside the warning threshold. Keep the existing monitoring cadence.';
    A.drawer({
      title: c.name, sub: statusBadge(c.status) + ' · ' + A.safe(c.type) + ' · ' + C.entity(c.entity).short,
      body: '<div class="stat-row">' +
        '<div class="stat-pill"><small>Exposure</small><b>' + C.money(c.exposure, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Approved limit</small><b>' + C.money(c.limit, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Headroom</small><b>' + C.money(c.headroom, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Utilisation</small><b>' + C.pct(c.utilisation, 1) + '</b></div></div>' +
        '<div class="section-label">Facility detail</div><div class="kv">' +
        '<span class="k">Counterparty ID</span><span class="v">' + A.safe(c.id) + '</span>' +
        '<span class="k">Type</span><span class="v">' + A.safe(c.type) + '</span>' +
        '<span class="k">Product</span><span class="v">' + A.safe(c.product) + '</span>' +
        '<span class="k">Credit rating</span><span class="v">' + A.safe(c.rating) + '</span>' +
        '<span class="k">Tenor</span><span class="v">' + A.safe(c.tenor) + '</span>' +
        '<span class="k">Owner</span><span class="v">' + A.safe(c.owner) + '</span></div>' +
        '<div class="section-label">Action</div>' +
        '<div class="insight ' + (c.status === 'Breach' ? 'red' : c.status === 'Watch' ? 'amber' : 'green') + '">' +
        '<div class="insight-ico">' + A.icon(c.status === 'OK' ? 'shield-check' : 'alert-triangle') + '</div>' +
        '<div><div class="insight-title">' + c.status + '</div><div class="insight-text">' + A.safe(action) + '</div></div></div>',
      footer: '<button class="btn" id="flagCp">' + A.icon('flag') + ' Flag for review</button>' +
        '<button class="btn primary" id="limitCp">' + A.icon('sliders-horizontal') + ' Request limit change</button>'
    });
    A.on(A.byId('flagCp'), 'click', function () { A.toast('Flagged for review', c.name + ' added to the treasury review agenda.', 'success'); A.closeOverlay(); });
    A.on(A.byId('limitCp'), 'click', function () { A.toast('Limit change requested', c.name + ' · change request queued for treasury approval.', 'success'); A.closeOverlay(); });
  }

  function render() {
    var e = A.state.entityId, s = C.limitsSummary(e), t = X.theme();
    var watch = s.rows.filter(function (c) { return c.status !== 'OK'; });

    A.kpiGrid('limKpiGrid', [
      A.kpiCard({ label: 'Total exposure', value: C.money(s.exposure, 1), meta: C.moneyFull(s.exposure), icon: 'banknote', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Approved limits', value: C.money(s.limit, 1), meta: 'Aggregate across ' + s.rows.length + ' counterparties', icon: 'shield', accent: 'var(--violet)', dim: 'var(--violet-dim)' }),
      A.kpiCard({ label: 'Weighted utilisation', value: C.pct(s.utilisation, 1), meta: 'Warning at ' + C.pct(D.policy.limitWarning, 0), icon: 'gauge', accent: s.utilisation > D.policy.limitWarning ? 'var(--amber)' : 'var(--green)', dim: s.utilisation > D.policy.limitWarning ? 'var(--amber-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Limit breaches', value: String(s.breaches), meta: s.watch + ' counterparties on watch', icon: 'octagon-alert', accent: s.breaches ? 'var(--red)' : 'var(--green)', dim: s.breaches ? 'var(--red-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Headroom', value: C.money(s.headroom, 1), meta: 'Before any limit reset', icon: 'move-horizontal', accent: 'var(--teal)', dim: 'var(--green-dim)' })
    ]);

    var top = s.rows.slice(0, 8);
    X.bar('limChart', {
      labels: top.map(function (c) { return c.name; }),
      datasets: [
        { label: 'Exposure', data: top.map(function (c) { return Math.round(c.exposure); }), color: t.cyan },
        { label: 'Limit', data: top.map(function (c) { return Math.round(c.limit); }), color: t.faint, solid: false }
      ],
      yTick: function (v) { return C.money(v, 0); },
      x: { ticks: { maxRotation: 34, minRotation: 34, autoSkip: false, font: { size: 9.2, family: 'Inter' } } },
      tooltipCallbacks: { label: function (ctx) { return ' ' + ctx.dataset.label + ': ' + C.money(ctx.raw, 2); } }
    });

    A.insightList('limInsights', [
      { tone: watch.length ? 'warn' : 'good', icon: 'gauge', title: watch.length ? watch.length + ' counterparties need action' : 'All counterparties inside limits', text: watch.length ? watch.map(function (c) { return c.name + ' at ' + C.pct(c.utilisation, 0); }).join(', ') + '. Treasury must agree a reduction or limit reset.' : 'Utilisation is ' + C.pct(s.utilisation, 0) + ' across the portfolio; keep the monthly review cadence.' },
      { tone: 'info', icon: 'banknote', title: 'Largest exposure: ' + (s.rows[0] ? s.rows[0].name : '—'), text: s.rows[0] ? C.money(s.rows[0].exposure, 1) + ' (' + C.pct(s.rows[0].utilisation, 0) + ' of its limit) in ' + s.rows[0].product.toLowerCase() + '.' : '—' },
      { tone: 'warn', icon: 'refresh-ccw', title: 'FX hedge capacity', text: 'The EUR/USD rolling hedge uses ' + C.pct((s.rows.find(function (c) { return c.type === 'FX'; }) || {}).utilisation || 0, 0) + ' of its notional limit; keep at least six months of cover.' },
      { tone: 'info', icon: 'shield-check', title: 'Policy guardrail', text: 'Warning threshold is ' + C.pct(D.policy.limitWarning, 0) + ' of any single limit. A breach requires sign-off from the CFO and group treasurer within five business days.' }
    ]);

    A.html(A.q('#limTable tbody'), s.rows.map(function (c) {
      return '<tr class="clickable" data-cp="' + c.id + '">' +
        '<td><div class="cell-main">' + A.safe(c.name) + '</div><div class="cell-sub">' + A.safe(c.id) + ' · ' + C.entity(c.entity).short + '</div></td>' +
        '<td>' + A.safe(c.type) + '</td><td>' + A.safe(c.product) + '</td><td><span class="badge neutral">' + A.safe(c.rating) + '</span></td>' +
        '<td class="r">' + C.money(c.exposure, 2) + '</td><td class="r">' + C.money(c.limit, 2) + '</td><td class="r">' + C.money(c.headroom, 2) + '</td>' +
        '<td><div class="meter-row"><span class="meter ' + (c.utilisation > 1 ? 'red' : c.utilisation >= D.policy.limitWarning ? 'amber' : 'green') + '">' +
          '<span style="width:' + Math.min(100, c.utilisation * 100).toFixed(0) + '%"></span></span><span class="meter-val">' + C.pct(c.utilisation, 0) + '</span></div></td>' +
        '<td>' + statusBadge(c.status) + '</td></tr>';
    }).join(''));
    A.qa('[data-cp]').forEach(function (tr) { A.on(tr, 'click', function () { openCounterparty(tr.getAttribute('data-cp')); }); });

    A.on(A.byId('limCsv'), 'click', function () {
      A.csv('counterparty-limits.csv', ['Counterparty', 'Type', 'Product', 'Entity', 'Rating', 'Exposure', 'Limit', 'Headroom', 'Utilisation', 'Status'],
        s.rows.map(function (c) { return [c.name, c.type, c.product, C.entity(c.entity).name, c.rating, c.exposure, c.limit, c.headroom, c.utilisation.toFixed(4), c.status]; }));
    });
    A.on(A.byId('limPrint'), 'click', A.print);
    A.on(A.byId('limReview'), 'click', function () {
      A.modal({
        title: 'Counterparty limit review', sub: C.entity(e).name + ' · ' + D.todayLong,
        body: '<div class="report-doc">' + A.safe(
          'Portfolio exposure: ' + C.money(s.exposure, 2) + '\nApproved limits: ' + C.money(s.limit, 2) + '\n' +
          'Utilisation: ' + C.pct(s.utilisation, 1) + '\nHeadroom: ' + C.money(s.headroom, 2) + '\n' +
          'Breaches: ' + s.breaches + ' · Watch: ' + s.watch + '\n\n' +
          'Watch list:\n' + (watch.length ? watch.map(function (c) { return '• ' + c.name + ' — ' + C.pct(c.utilisation, 1) + ' of ' + C.money(c.limit, 2) + ' (' + c.status + ')'; }).join('\n') : '• None') +
          '\n\nRequired actions:\n1. Reduce or reset any limit above 100% immediately.\n2. Agree a reduction plan for watch-list names.\n' +
          '3. Re-run the exposure check after each payment run.\n4. Report breaches to the CFO within five business days.') + '</div>',
        footer: '<button class="btn" id="lrPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="lrClose">Close</button>'
      });
      A.on(A.byId('lrPrint'), 'click', A.print);
      A.on(A.byId('lrClose'), 'click', A.closeOverlay);
    });
  }

  A.section('limits', render);
})();
