/* Risk & Controls — approvals and segregation of duties section */
(function () {
  'use strict';
  var A = window.RCApp, C = window.RCC, D = window.RCD;

  var SOD = [
    { conflict: 'Vendor master + payment release', roles: 'AP clerk · Treasury', people: 2, status: 'Open' },
    { conflict: 'Credit limit approval + collections', roles: 'Credit manager · Collections', people: 1, status: 'Remediated' },
    { conflict: 'Journal entry + reconciliation', roles: 'GL accountant · Controller', people: 3, status: 'Open' },
    { conflict: 'Purchase order + goods receipt', roles: 'Procurement · Operations', people: 2, status: 'Open' }
  ];

  function statusBadge(a) {
    var cls = a.decision === 'Approved' ? 'green' : a.decision === 'Held' ? 'neutral' : a.status === 'Overdue' ? 'red' : 'amber';
    return '<span class="badge ' + cls + '">' + A.safe(a.status) + '</span>';
  }
  function riskBadge(r) {
    var cls = r === 'High' ? 'red' : r === 'Medium' ? 'amber' : 'green';
    return '<span class="badge ' + cls + '">' + A.safe(r) + '</span>';
  }

  function openApproval(id) {
    var a = C.approvalRows(A.state.entityId, A.state.decisions).find(function (x) { return x.id === id; });
    if (!a) return;
    var pending = a.decision === 'Pending';
    A.drawer({
      title: a.title, sub: statusBadge(a) + ' · ' + A.safe(a.id) + ' · ' + C.entity(a.entity).short,
      body: '<div class="stat-row">' +
        '<div class="stat-pill"><small>Amount</small><b>' + C.money(a.amount, 2) + '</b></div>' +
        '<div class="stat-pill"><small>Age</small><b>' + a.ageDays + ' days</b></div>' +
        '<div class="stat-pill"><small>Risk</small><b>' + A.safe(a.risk) + '</b></div>' +
        '<div class="stat-pill"><small>Approver</small><b>' + A.safe(a.approver) + '</b></div></div>' +
        '<div class="section-label">Request</div><div class="kv">' +
        '<span class="k">Type</span><span class="v">' + A.safe(a.type) + '</span>' +
        '<span class="k">Requestor</span><span class="v">' + A.safe(a.requestor) + '</span>' +
        '<span class="k">Department</span><span class="v">' + A.safe(a.department) + '</span>' +
        '<span class="k">Submitted</span><span class="v">' + A.safe(a.submitted) + '</span>' +
        '<span class="k">SLA</span><span class="v">' + D.policy.approvalSlaDays + ' days · ' + (a.overdue ? 'overdue' : 'inside') + '</span></div>' +
        '<div class="section-label">Segregation of duties</div>' +
        '<div class="insight ' + (a.sod ? 'red' : 'green') + '"><div class="insight-ico">' + A.icon(a.sod ? 'user-x' : 'shield-check') + '</div><div>' +
        '<div class="insight-title">' + (a.sod ? 'Exception detected' : 'No conflict') + '</div>' +
        '<div class="insight-text">' + (a.sod ? 'The requestor can influence the outcome or holds conflicting access. A second, independent approver must sign off before the decision is valid.' : 'Requestor and approver are independent; the standard approval route applies.') + '</div></div></div>' +
        (pending ? '' : '<div class="section-label">Decision</div><div class="insight cyan"><div class="insight-ico">' + A.icon('history') + '</div><div>' +
          '<div class="insight-title">' + A.safe(a.decision) + '</div><div class="insight-text">Recorded in the browser audit trail for this session.</div></div></div>'),
      footer: pending ? '<button class="btn" id="holdAp">' + A.icon('pause') + ' Hold</button>' +
        '<button class="btn primary" id="approveAp">' + A.icon('check') + ' Approve</button>' : '<button class="btn primary" id="closeAp">Close</button>'
    });
    A.on(A.byId('holdAp'), 'click', function () { A.closeOverlay(); A.setDecision(a.id, 'Held'); });
    A.on(A.byId('approveAp'), 'click', function () { A.closeOverlay(); A.setDecision(a.id, 'Approved'); });
    A.on(A.byId('closeAp'), 'click', A.closeOverlay);
  }

  function render() {
    var e = A.state.entityId, s = C.approvalSummary(e, A.state.decisions);

    A.kpiGrid('apprKpiGrid', [
      A.kpiCard({ label: 'Pending approvals', value: String(s.pending), meta: s.total + ' requests in scope', icon: 'clipboard-check', accent: 'var(--cyan)', dim: 'var(--cyan-dim)' }),
      A.kpiCard({ label: 'Value awaiting decision', value: C.money(s.value, 1), meta: C.moneyFull(s.value), icon: 'banknote', accent: 'var(--violet)', dim: 'var(--violet-dim)' }),
      A.kpiCard({ label: 'Overdue vs SLA', value: String(s.overdue), meta: 'SLA ' + D.policy.approvalSlaDays + ' days', icon: 'alarm-clock', accent: s.overdue ? 'var(--red)' : 'var(--green)', dim: s.overdue ? 'var(--red-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'SoD exceptions', value: String(s.sod), meta: 'Independent approver required', icon: 'user-x', accent: s.sod ? 'var(--amber)' : 'var(--green)', dim: s.sod ? 'var(--amber-dim)' : 'var(--green-dim)' }),
      A.kpiCard({ label: 'Decided this session', value: String(s.approved + s.held), meta: s.approved + ' approved · ' + s.held + ' held', icon: 'history', accent: 'var(--teal)', dim: 'var(--green-dim)' })
    ]);

    A.html(A.q('#apprTable tbody'), s.rows.map(function (a) {
      var actions = a.decision === 'Pending'
        ? '<div style="display:flex;gap:6px"><button class="btn sm" data-hold="' + a.id + '">Hold</button><button class="btn sm primary" data-approve="' + a.id + '">Approve</button></div>'
        : '<span class="cell-sub">Decision recorded</span>';
      return '<tr class="clickable" data-appr="' + a.id + '">' +
        '<td><div class="cell-main">' + A.safe(a.title) + '</div><div class="cell-sub">' + A.safe(a.id) + ' · ' + A.safe(a.type) + (a.sod ? ' · <span style="color:var(--red)">SoD</span>' : '') + '</div></td>' +
        '<td>' + A.safe(a.requestor) + '</td><td>' + A.safe(a.department) + '</td>' +
        '<td class="r">' + C.money(a.amount, 2) + '</td>' +
        '<td class="r">' + (a.overdue ? '<span style="color:var(--red)">' + a.ageDays + 'd</span>' : a.ageDays + 'd') + '</td>' +
        '<td>' + riskBadge(a.risk) + '</td><td>' + A.safe(a.approver) + '</td>' +
        '<td>' + statusBadge(a) + '</td><td>' + actions + '</td></tr>';
    }).join(''));

    A.qa('[data-appr]').forEach(function (tr) {
      A.on(tr, 'click', function () { openApproval(tr.getAttribute('data-appr')); });
    });
    A.qa('[data-approve]').forEach(function (b) {
      A.on(b, 'click', function (ev) { ev.stopPropagation(); A.setDecision(b.getAttribute('data-approve'), 'Approved'); });
    });
    A.qa('[data-hold]').forEach(function (b) {
      A.on(b, 'click', function (ev) { ev.stopPropagation(); A.setDecision(b.getAttribute('data-hold'), 'Held'); });
    });

    A.html(A.q('#sodTable tbody'), SOD.map(function (s) {
      return '<tr><td><div class="cell-main">' + A.safe(s.conflict) + '</div></td><td>' + A.safe(s.roles) + '</td>' +
        '<td class="r">' + s.people + '</td><td><span class="badge ' + (s.status === 'Open' ? 'red' : 'green') + '">' + A.safe(s.status) + '</span></td></tr>';
    }).join(''));

    A.html('apprPolicy',
      '<div class="kv"><span class="k">Up to $250K</span><span class="v">Department director</span>' +
      '<span class="k">$250K – $1M</span><span class="v">CFO</span>' +
      '<span class="k">$1M – $3M</span><span class="v">CFO + COO</span>' +
      '<span class="k">Above $3M</span><span class="v">CFO + CEO</span>' +
      '<span class="k">Decision SLA</span><span class="v">' + D.policy.approvalSlaDays + ' business days</span></div>' +
      '<div class="insight amber mt-14"><div class="insight-ico">' + A.icon('user-x') + '</div><div>' +
      '<div class="insight-title">SoD rule</div><div class="insight-text">No requestor may approve their own request. Any conflict requires an independent second approver before the decision is valid.</div></div></div>' +
      '<div class="insight cyan mt-14"><div class="insight-ico">' + A.icon('history') + '</div><div>' +
      '<div class="insight-title">Audit trail</div><div class="insight-text">Decisions recorded here persist in this browser session and are exported with the approval CSV.</div></div></div>');
    A.refreshIcons();

    A.on(A.byId('apprCsv'), 'click', function () {
      A.csv('approvals.csv', ['ID', 'Request', 'Type', 'Requestor', 'Department', 'Amount', 'Age', 'Risk', 'Approver', 'SoD', 'Status'],
        s.rows.map(function (a) { return [a.id, a.title, a.type, a.requestor, a.department, a.amount, a.ageDays, a.risk, a.approver, a.sod ? 'Yes' : 'No', a.status]; }));
    });
    A.on(A.byId('apprPrint'), 'click', A.print);
    A.on(A.byId('apprSod'), 'click', function () {
      var open = SOD.filter(function (x) { return x.status === 'Open'; });
      A.modal({
        title: 'Segregation-of-duties review', sub: C.entity(e).name + ' · ' + D.todayLong,
        body: '<div class="report-doc">' + A.safe(
          'Open conflicts: ' + open.length + '\n\n' +
          SOD.map(function (x) { return '• ' + x.conflict + ' — ' + x.roles + ' · ' + x.people + ' people · ' + x.status; }).join('\n') +
          '\n\nRequired actions:\n1. Remove conflicting access before the next payment run.\n2. Require an independent second approver for any open conflict.\n' +
          '3. Re-test access after remediation and attach evidence to the control record.\n4. Report unresolved conflicts to the audit committee.') + '</div>',
        footer: '<button class="btn" id="sodPrint">' + A.icon('printer') + ' Print</button><button class="btn primary" id="sodClose">Close</button>'
      });
      A.on(A.byId('sodPrint'), 'click', A.print);
      A.on(A.byId('sodClose'), 'click', A.closeOverlay);
    });
  }

  A.section('approvals', render);
})();
