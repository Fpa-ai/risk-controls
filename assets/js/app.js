/* ============================================================================
   FPA AI — Risk & Controls Studio · application shell
   Single-page tabbed workspace with shared overlay, export and copilot layers.
   ========================================================================== */
window.RCApp = (function () {
  'use strict';
  var D = window.RCD, C = window.RCC;
  var App = {};
  var STORE = 'fpa.riskcontrols.state.v1';

  App.byId = function (id) { return document.getElementById(id); };
  App.q = function (sel, root) { return (root || document).querySelector(sel); };
  App.qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  App.html = function (id, str) { var el = typeof id === 'string' ? App.byId(id) : id; if (el) el.innerHTML = str; return el; };
  App.on = function (el, ev, fn) { if (el) el.addEventListener(ev, fn); };
  App.safe = function (s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  App.icon = function (name, cls) { return '<i data-lucide="' + name + '"' + (cls ? ' class="' + cls + '"' : '') + '></i>'; };
  App.refreshIcons = function () { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); };
  App.money = C.money; App.pct = C.pct; App.num = C.num;

  App.delta = function (v, fmt, invertGood) {
    var cls = Math.abs(v) < 1e-9 ? 'flat' : (invertGood ? v < 0 : v > 0) ? 'up' : 'down';
    var arrow = cls === 'up' ? 'trending-up' : cls === 'down' ? 'trending-down' : 'minus';
    return '<span class="delta ' + cls + '">' + App.icon(arrow) + (fmt || C.signedPct(v)) + '</span>';
  };

  var DEFAULTS = { entityId: 'all', theme: 'dark', collapsed: false, view: 'overview', chat: [], readAlerts: [], decisions: {}, lastRefresh: 'Updated just now' };
  App.state = Object.assign({}, DEFAULTS);

  App.load = function () {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) App.state = Object.assign({}, DEFAULTS, JSON.parse(raw));
    } catch (e) { /* private mode */ }
    if (!D.entities.some(function (e) { return e.id === App.state.entityId; })) App.state.entityId = 'all';
    if (!App.state.decisions || typeof App.state.decisions !== 'object') App.state.decisions = {};
    var hash = (location.hash || '').replace('#', '');
    if (App.NAV.some(function (n) { return n.id === hash; })) App.state.view = hash;
    if (!App.NAV.some(function (n) { return n.id === App.state.view; })) App.state.view = 'overview';
    document.documentElement.setAttribute('data-theme', App.state.theme);
    document.body.classList.toggle('collapsed', !!App.state.collapsed);
  };
  App.save = function () { try { localStorage.setItem(STORE, JSON.stringify(App.state)); } catch (e) { /* ignore */ } };
  App.reset = function () {
    try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ }
    location.replace(location.pathname);
  };

  var NAV = [
    { id: 'overview', label: 'Risk Overview', icon: 'layout-dashboard' },
    { id: 'limits', label: 'Counterparty Limits', icon: 'gauge-circle' },
    { id: 'covenants', label: 'Covenant Monitoring', icon: 'file-check-2' },
    { id: 'approvals', label: 'Approvals & SoD', icon: 'clipboard-check' },
    { id: 'controls', label: 'Control Testing', icon: 'shield-check' },
    { id: 'copilot', label: 'Copilot', icon: 'sparkles' }
  ];
  App.NAV = NAV;
  App.sections = {};
  App.section = function (id, fn) { App.sections[id] = fn; };
  App.pageTitle = function (id) { var n = NAV.find(function (x) { return x.id === id; }); return n ? n.label : 'Risk & Controls'; };

  /* -------------------------------------------------------------- sidebar -- */
  App.renderSidebar = function () {
    var score = C.riskScore(App.state.entityId);
    var band = C.riskBand(score);
    var colour = score >= 55 ? 'red' : score >= 35 ? 'amber' : 'green';
    var unread = C.alerts(App.state.entityId, App.state.decisions).length;
    var h = '<a class="brand" href="../index.html" aria-label="FPA AI — all financial tools" title="FPA AI — all financial tools">' +
      '<span class="brand-logo"><img src="assets/images/fpa-logo-transparent.png" alt="FPA AI"></span>' +
      '<span class="brand-text"><span class="brand-name">Risk &amp; Controls</span>' +
      '<span class="brand-tag">Assurance studio</span></span></a>' +
      '<div class="sidebar-scroll">';
    h += '<div class="nav-group"><div class="nav-group-label">Assurance</div>';
    NAV.slice(0, 5).forEach(function (n) {
      h += '<button class="nav-item' + (n.id === App.state.view ? ' active' : '') + '" data-nav="' + n.id + '" title="' + n.label + '"' +
        (n.id === App.state.view ? ' aria-current="page"' : '') + '>' + App.icon(n.icon) +
        '<span class="nav-label">' + n.label + '</span>' +
        (n.id === 'overview' && unread ? '<span class="nav-badge">' + unread + '</span>' : '') + '</button>';
    });
    h += '</div>';
    h += '<div class="nav-group"><div class="nav-group-label">Intelligence</div>' +
      '<button class="nav-item' + (App.state.view === 'copilot' ? ' active' : '') + '" data-nav="copilot" title="Risk copilot">' +
      App.icon('sparkles') + '<span class="nav-label">Risk Copilot</span></button></div></div>';
    h += '<div class="side-card"><div class="sc-top"><span class="dot"></span> Residual risk score</div>' +
      '<div class="sc-main">' + C.num(score, 0) + ' <small style="font-size:12px;color:var(--muted)">/ 100</small></div>' +
      '<div class="sc-sub">' + band + ' · appetite ≤ ' + D.policy.riskAppetiteScore + '</div>' +
      '<div class="sc-bar"><span style="width:' + C.clamp(score, 4, 100).toFixed(0) + '%;background:var(--' + colour + ')"></span></div></div>';
    h += '<div class="sidebar-foot">' +
      '<a class="nav-item" href="../index.html" title="All finance tools">' + App.icon('layout-grid') + '<span class="nav-label">All finance tools</span></a>' +
      '<button class="nav-item" id="collapseBtn" title="Collapse sidebar">' + App.icon('panel-left-close') + '<span class="nav-label">Collapse sidebar</span></button></div>';
    App.html('sidebar', h);
    App.qa('[data-nav]').forEach(function (b) { App.on(b, 'click', function () { App.go(b.getAttribute('data-nav')); }); });
    App.on(App.byId('collapseBtn'), 'click', function () {
      App.state.collapsed = !App.state.collapsed;
      document.body.classList.toggle('collapsed', App.state.collapsed);
      App.save();
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 240);
    });
    App.refreshIcons();
  };

  /* --------------------------------------------------------------- topbar -- */
  App.renderTopbar = function () {
    var entOpts = D.entities.map(function (e) {
      return '<option value="' + e.id + '"' + (e.id === App.state.entityId ? ' selected' : '') + '>' + App.safe(e.short) + '</option>';
    }).join('');
    var h = '<button class="icon-btn mobile-menu-btn" id="mobileMenu" aria-label="Open navigation">' + App.icon('menu') + '</button>' +
      '<div class="ctx-bar"><select class="ctx-select" id="ctxEntity" aria-label="Legal entity">' + entOpts + '</select>' +
        '<span class="ctx-date hide-lg">' + App.icon('calendar-days') + ' ' + D.todayLong + '</span></div>' +
      '<div class="topbar-right">' +
        '<span class="demo-chip hide-sm">' + App.icon('shield-check') + ' Sample data</span>' +
        '<button class="icon-btn" id="aiBtn" aria-label="Open risk copilot" title="Risk copilot">' + App.icon('sparkles') + '</button>' +
        '<button class="icon-btn" id="notifBtn" aria-label="Alerts" title="Risk alerts">' + App.icon('bell') +
          '<span class="dot-badge" id="notifCount">0</span></button>' +
        '<button class="icon-btn" id="themeBtn" aria-label="Toggle theme" title="Light / dark">' +
          App.icon(App.state.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
        '<button class="user-chip" id="userChip" aria-label="User menu"><span class="avatar">MC</span>' +
          '<span><span class="uc-name">Megan Caldwell</span><span class="uc-role">Chief Financial Officer</span></span>' +
          App.icon('chevron-down') + '</button></div>';
    App.html('topbar', h);
    App.on(App.byId('ctxEntity'), 'change', function () {
      App.state.entityId = this.value; App.save();
      App.renderSidebar(); App.renderContext(); App.go(App.state.view, true); App.updateNotifCount();
      App.toast('Entity changed', C.scopeLabel(App.state.entityId) + ' · risk profile recalculated.', 'info');
    });
    App.on(App.byId('themeBtn'), 'click', App.toggleTheme);
    App.on(App.byId('aiBtn'), 'click', function () { App.copilot.toggle(); });
    App.on(App.byId('notifBtn'), 'click', App.openAlerts);
    App.on(App.byId('userChip'), 'click', App.openUserMenu);
    App.on(App.byId('mobileMenu'), 'click', function () { document.body.classList.toggle('nav-open'); });
    App.refreshIcons();
    App.updateNotifCount();
  };

  App.updateNotifCount = function () {
    var el = App.byId('notifCount');
    if (!el) return;
    var n = C.alerts(App.state.entityId, App.state.decisions).length;
    el.textContent = n;
    el.style.display = n ? 'grid' : 'none';
  };

  App.toggleTheme = function () {
    App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
    App.save();
    document.documentElement.setAttribute('data-theme', App.state.theme);
    App.renderTopbar(); App.renderContext(); App.go(App.state.view, true);
  };

  /* ----------------------------------------------------------- contextbar -- */
  App.renderContext = function () {
    var ent = C.entity(App.state.entityId);
    var h = '<div><span class="context-org">' + App.safe(D.org.name.toUpperCase()) + '</span>' +
      '<span class="context-sep"> / </span><span>' + App.safe(ent.name) + '</span>' +
      '<span class="context-sep"> / </span><span>' + App.safe(App.pageTitle(App.state.view)) + '</span>' +
      '<span class="context-sep"> / </span><span class="num">' + D.org.fiscalYear + '</span></div>' +
      '<div class="context-right"><span><span class="live-dot"></span> ' + App.safe(App.state.lastRefresh) + '</span>' +
      '<span class="hide-sm">' + App.icon('calendar-check') + ' Test date: 31 Dec 2026</span>' +
      '<span class="hide-md">' + App.safe(D.policy.reviewCadence) + '</span></div>';
    App.html('contextbar', h);
    App.refreshIcons();
  };

  /* ---------------------------------------------------------------- router -- */
  App.go = function (id, force) {
    if (!App.sections[id]) id = 'overview';
    if (!force && App.state.view === id && App.byId('view-' + id) && App.byId('view-' + id).classList.contains('active')) return;
    App.state.view = id;
    App.qa('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + id); });
    App.qa('[data-nav]').forEach(function (b) {
      var on = b.getAttribute('data-nav') === id;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    App.renderContext();
    document.title = App.pageTitle(id) + ' · FPA AI Risk & Controls';
    try { App.sections[id](); } catch (e) { console.error(e); App.toast('Could not render page', String(e.message || e), 'error'); }
    App.refreshIcons();
    App.save();
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    document.body.classList.remove('nav-open');
  };

  /* ---------------------------------------------------------------- toasts -- */
  App.toast = function (title, text, kind) {
    var stack = App.byId('toastStack');
    if (!stack) { stack = document.createElement('div'); stack.id = 'toastStack'; stack.className = 'toast-stack'; document.body.appendChild(stack); }
    var icons = { success: 'check-circle-2', error: 'x-circle', info: 'info', warn: 'alert-triangle' };
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.innerHTML = App.icon(icons[kind] || 'info') + '<div><div class="toast-title">' + App.safe(title) + '</div>' +
      (text ? '<div class="toast-text">' + App.safe(text) + '</div>' : '') + '</div>';
    stack.appendChild(el); App.refreshIcons();
    setTimeout(function () {
      el.style.transition = 'opacity .25s ease, transform .25s ease';
      el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 4200);
  };

  /* -------------------------------------------------------- overlays/drawers -- */
  App.closeOverlay = function () { var root = App.byId('overlayRoot'); if (root) root.innerHTML = ''; };
  function ensureOverlay() {
    var root = App.byId('overlayRoot');
    if (!root) { root = document.createElement('div'); root.id = 'overlayRoot'; document.body.appendChild(root); }
    return root;
  }
  App.drawer = function (opts) {
    var root = ensureOverlay();
    root.innerHTML = '<div class="overlay" id="overlayBg"><aside class="drawer" role="dialog" aria-modal="true" aria-label="' +
      App.safe(opts.title || 'Details') + '"><div class="drawer-head"><div style="flex:1"><div class="drawer-title">' +
      App.safe(opts.title || '') + '</div>' + (opts.sub ? '<div class="drawer-sub">' + opts.sub + '</div>' : '') +
      '</div><button class="icon-btn" id="drawerClose" aria-label="Close">' + App.icon('x') + '</button></div>' +
      '<div class="drawer-body">' + (opts.body || '') + '</div>' +
      (opts.footer ? '<div class="drawer-foot">' + opts.footer + '</div>' : '') + '</aside></div>';
    App.refreshIcons();
    App.on(App.byId('overlayBg'), 'click', function (e) { if (e.target === this) App.closeOverlay(); });
    App.on(App.byId('drawerClose'), 'click', App.closeOverlay);
    return root;
  };
  App.modal = function (opts) {
    var root = ensureOverlay();
    root.innerHTML = '<div class="modal-wrap" id="overlayBg"><div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div style="flex:1"><div class="drawer-title">' + App.safe(opts.title || '') + '</div>' +
      (opts.sub ? '<div class="drawer-sub">' + opts.sub + '</div>' : '') + '</div>' +
      '<button class="icon-btn" id="drawerClose" aria-label="Close">' + App.icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') + '</div></div>';
    App.refreshIcons();
    App.on(App.byId('overlayBg'), 'click', function (e) { if (e.target === this) App.closeOverlay(); });
    App.on(App.byId('drawerClose'), 'click', App.closeOverlay);
    return root;
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') App.closeOverlay();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') { e.preventDefault(); App.copilot.toggle(); }
  });

  /* ---------------------------------------------------------------- alerts -- */
  App.openAlerts = function () {
    var list = C.alerts(App.state.entityId, App.state.decisions).map(function (a, i) { return Object.assign({ id: 'rc-' + i }, a); });
    var tone = { danger: 'red', warn: 'amber', info: 'cyan' };
    var body = list.length ? list.map(function (a) {
      return '<div class="insight ' + (tone[a.tone] || 'cyan') + '"><div class="insight-ico">' + App.icon(a.tone === 'danger' ? 'alert-octagon' : 'alert-triangle') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + App.safe(a.title) + '</div><div class="insight-text">' + App.safe(a.meta) + '</div>' +
        '<div class="insight-meta"><button class="badge cyan" data-goto="' + a.view + '">Open ' + App.icon('arrow-right') + '</button></div></div></div>';
    }).join('') : '<div class="empty-state">' + App.icon('shield-check') + '<div>No risk or control exceptions right now.</div></div>';
    App.drawer({
      title: 'Risk & control alerts', sub: C.entity(App.state.entityId).name + ' · ' + D.todayLong,
      body: body,
      footer: '<button class="btn" id="markRead">Mark all read</button><button class="btn primary" id="closeAlerts">Done</button>'
    });
    App.qa('[data-goto]').forEach(function (b) {
      App.on(b, 'click', function () { var v = b.getAttribute('data-goto'); App.closeOverlay(); App.go(v); });
    });
    App.on(App.byId('markRead'), 'click', function () {
      App.state.readAlerts = list.map(function (a) { return a.id; });
      App.save(); App.closeOverlay(); App.renderSidebar(); App.updateNotifCount();
      App.toast('Alerts marked read', 'The badge clears for this session.', 'success');
    });
    App.on(App.byId('closeAlerts'), 'click', App.closeOverlay);
  };

  App.openUserMenu = function () {
    var dec = App.state.decisions || {};
    App.drawer({
      title: 'Megan Caldwell', sub: 'Chief Financial Officer · ' + D.org.name,
      body: '<div class="section-label">Session</div><div class="kv">' +
        '<span class="k">Reporting entity</span><span class="v">' + App.safe(C.entity(App.state.entityId).name) + '</span>' +
        '<span class="k">Theme</span><span class="v">' + App.safe(App.state.theme) + '</span>' +
        '<span class="k">Approvals decided</span><span class="v">' + Object.keys(dec).length + '</span>' +
        '<span class="k">Review cadence</span><span class="v">' + App.safe(D.policy.reviewCadence) + '</span></div>' +
        '<div class="section-label">Data</div><div class="disclaimer">' + App.icon('info') + '<span>' + App.safe(D.disclaimer) + '</span></div>' +
        '<div class="section-label">Policy guardrails</div><div class="kv">' +
        '<span class="k">Risk appetite</span><span class="v">≤ ' + D.policy.riskAppetiteScore + ' / 100</span>' +
        '<span class="k">Limit warning</span><span class="v">' + App.pct(D.policy.limitWarning, 0) + ' utilisation</span>' +
        '<span class="k">Covenant headroom floor</span><span class="v">' + App.pct(D.policy.covenantHeadroomMin, 0) + '</span>' +
        '<span class="k">Control pass target</span><span class="v">' + App.pct(D.policy.controlPassTarget, 0) + '</span>' +
        '<span class="k">Approval SLA</span><span class="v">' + D.policy.approvalSlaDays + ' days</span></div>',
      footer: '<button class="btn danger" id="resetState">' + App.icon('rotate-ccw') + ' Reset workspace</button>' +
        '<button class="btn primary" id="closeUser">Close</button>'
    });
    App.on(App.byId('closeUser'), 'click', App.closeOverlay);
    App.on(App.byId('resetState'), 'click', function () { App.reset(); });
  };

  /* ------------------------------------------------------------- CSV/print -- */
  App.csv = function (filename, headers, rows) {
    var lines = [headers.join(',')].concat(rows.map(function (r) {
      return r.map(function (c) {
        var s = String(c === null || c === undefined ? '' : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }));
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    App.toast('Export ready', filename, 'success');
  };
  App.print = function () { window.print(); };

  /* ------------------------------------------------------------ components -- */
  App.tonemap = { blue: ['--cyan', '--cyan-dim'], cyan: ['--cyan', '--cyan-dim'], teal: ['--green', '--green-dim'], green: ['--green', '--green-dim'], amber: ['--amber', '--amber-dim'], red: ['--red', '--red-dim'], violet: ['--violet', '--violet-dim'] };
  App.tone = function (t) {
    var m = App.tonemap[t] || App.tonemap.cyan;
    return { accent: 'var(' + m[0] + ')', dim: 'var(' + m[1] + ')' };
  };
  App.kpiCard = function (o) {
    var accent = o.accent || 'var(--cyan)';
    var dim = o.dim || 'var(--cyan-dim)';
    return '<div class="kpi" style="--kpi-accent:' + accent + ';--kpi-dim:' + dim + '">' +
      '<div class="kpi-top"><span class="kpi-ico">' + App.icon(o.icon || 'activity') + '</span>' +
      '<span class="kpi-label">' + App.safe(o.label) + '</span></div>' +
      '<div class="kpi-value">' + o.value + (o.unit ? ' <small>' + App.safe(o.unit) + '</small>' : '') + '</div>' +
      '<div class="kpi-meta">' + (o.meta || '') + '</div></div>';
  };
  App.kpiGrid = function (id, cards) { App.html(id, cards.join('')); App.refreshIcons(); };

  App.insightList = function (id, list) {
    App.html(id, list.map(function (i) {
      return '<div class="insight ' + (i.tone || 'cyan') + '"><div class="insight-ico">' + App.icon(i.icon || 'sparkles') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + App.safe(i.title) + '</div>' +
        '<div class="insight-text">' + App.safe(i.text) + '</div></div></div>';
    }).join(''));
    App.refreshIcons();
  };

  App.listAlerts = function (id) {
    var list = C.alerts(App.state.entityId, App.state.decisions);
    var tone = { danger: 'red', warn: 'amber', info: 'cyan' };
    App.html(id, list.map(function (a) {
      return '<div class="insight ' + (tone[a.tone] || 'cyan') + '"><div class="insight-ico">' + App.icon('alert-triangle') + '</div>' +
        '<div style="flex:1"><div class="insight-title">' + App.safe(a.title) + '</div><div class="insight-text">' + App.safe(a.meta) + '</div></div>' +
        '<button class="badge cyan" data-goto="' + a.view + '">Open ' + App.icon('arrow-right') + '</button></div>';
    }).join('') || '<div class="empty-state">' + App.icon('shield-check') + '<div>No exceptions.</div></div>');
    App.qa('[data-goto]', App.byId(id)).forEach(function (b) {
      App.on(b, 'click', function () { App.go(b.getAttribute('data-goto')); });
    });
    App.refreshIcons();
  };

  App.setDecision = function (id, decision) {
    App.state.decisions[id] = decision;
    App.save();
    App.updateNotifCount();
    App.renderSidebar();
    App.toast('Approval ' + decision.toLowerCase(), id + ' · decision recorded in the audit trail.', decision === 'Approved' ? 'success' : 'warn');
    App.go('approvals', true);
  };

  /* ============================================================== copilot == */
  App.copilot = (function () {
    var open = false;
    function answer(q) {
      try { return C.copilotReply(q, App.state.entityId, App.state.decisions); }
      catch (e) { return { tone: 'warn', title: 'Could not compute that', text: 'Try a question about limits, covenants, approvals, controls, incidents or the risk score.', metrics: [] }; }
    }
    function bubble(msg, isUser) {
      if (isUser) return '<div class="msg user"><span class="msg-avatar">' + App.icon('user') + '</span><div class="msg-bubble">' + App.safe(msg) + '</div></div>';
      return '<div class="msg"><span class="msg-avatar">' + App.icon('sparkles') + '</span><div class="msg-bubble"><b>' + App.safe(msg.title) + '</b>' + App.safe(msg.text) +
        (msg.metrics && msg.metrics.length ? '<div class="msg-metrics">' + msg.metrics.map(function (m) {
          return '<span class="msg-metric"><small>' + App.safe(m.label) + '</small><b>' + App.safe(m.value) + '</b></span>';
        }).join('') + '</div>' : '') +
        (msg.note ? '<div class="msg-note">' + App.safe(msg.note) + '</div>' : '') + '</div></div>';
    }
    function welcome() {
      if (App.state.chat.length) return;
      var rs = C.riskSummary(App.state.entityId);
      App.state.chat.push({
        user: false,
        data: {
          title: 'Risk copilot ready',
          text: 'I can explain the risk score, limit utilisation, covenants, approvals, control testing and incidents — all computed from the same model as the pages. Currently scoped to ' + C.entity(App.state.entityId).name + '.',
          metrics: [{ label: 'Risk score', value: C.num(rs.score, 0) }, { label: 'High risks', value: String(rs.high) }, { label: 'Appetite', value: '≤' + D.policy.riskAppetiteScore }],
          note: 'Ask a question or pick a prompt below.'
        }
      });
    }
    function chatHtml() { welcome(); return App.state.chat.map(function (m) { return bubble(m.user ? m.text : m.data, m.user); }).join(''); }
    function paintDock() {
      var body = App.byId('copilotBody'); if (!body) return;
      body.innerHTML = chatHtml(); body.scrollTop = body.scrollHeight; App.refreshIcons();
    }
    function paintPage() {
      var body = App.byId('copilotPageBody'); if (!body) return;
      body.innerHTML = chatHtml(); body.scrollTop = body.scrollHeight; App.refreshIcons();
    }
    function paint() { paintDock(); paintPage(); }
    function send(q) {
      q = (q || '').trim(); if (!q) return;
      App.state.chat.push({ user: true, text: q });
      App.state.chat.push({ user: false, data: answer(q) });
      if (App.state.chat.length > 40) App.state.chat = App.state.chat.slice(-40);
      App.save(); paint();
    }
    function renderDock() {
      var host = App.byId('copilotHost'); if (!host) return;
      if (!open) {
        host.innerHTML = '<button class="copilot-fab" id="copilotFab" aria-label="Open risk copilot">' + App.icon('sparkles') + '</button>';
        App.refreshIcons();
        App.on(App.byId('copilotFab'), 'click', function () { open = true; renderDock(); });
        return;
      }
      var chips = D.copilotPrompts.slice(0, 4).map(function (p) {
        return '<button class="chip" data-prompt="' + App.safe(p) + '">' + App.safe(p) + '</button>';
      }).join('');
      host.innerHTML = '<div class="copilot-dock" role="dialog" aria-label="Risk copilot">' +
        '<div class="copilot-head"><span class="copilot-orb">' + App.icon('sparkles') + '</span>' +
        '<div style="flex:1"><div class="copilot-name">Risk &amp; Controls Copilot</div>' +
        '<div class="copilot-sub"><span class="live-dot"></span> Deterministic · computed in your browser</div></div>' +
        '<button class="icon-btn" id="copilotClear" title="Clear chat" aria-label="Clear chat">' + App.icon('eraser') + '</button>' +
        '<button class="icon-btn" id="copilotClose" title="Close" aria-label="Close copilot">' + App.icon('x') + '</button></div>' +
        '<div class="copilot-body" id="copilotBody"></div><div class="copilot-chips">' + chips + '</div>' +
        '<div class="copilot-input"><input id="copilotText" placeholder="Ask about limits, covenants, approvals, controls…" aria-label="Ask the copilot">' +
        '<button class="send-btn" id="copilotSend" aria-label="Send">' + App.icon('arrow-up') + '</button></div></div>';
      App.refreshIcons(); paintDock();
      App.on(App.byId('copilotClose'), 'click', function () { open = false; renderDock(); });
      App.on(App.byId('copilotClear'), 'click', function () { App.state.chat = []; App.save(); paint(); });
      App.on(App.byId('copilotSend'), 'click', function () { var i = App.byId('copilotText'); send(i ? i.value : ''); if (i) i.value = ''; });
      App.on(App.byId('copilotText'), 'keydown', function (e) { if (e.key === 'Enter') { send(this.value); this.value = ''; } });
      App.qa('.chip', host).forEach(function (b) { App.on(b, 'click', function () { send(b.getAttribute('data-prompt')); }); });
      var inp = App.byId('copilotText'); if (inp) inp.focus();
    }
    function renderPage() {
      paintPage();
      var sendBtn = App.byId('copilotPageSend'), input = App.byId('copilotPageText');
      App.on(sendBtn, 'click', function () { send(input ? input.value : ''); if (input) input.value = ''; });
      App.on(input, 'keydown', function (e) { if (e.key === 'Enter') { send(this.value); this.value = ''; } });
      App.qa('[data-prompt]', App.byId('copilotPageChips')).forEach(function (b) {
        App.on(b, 'click', function () { send(b.getAttribute('data-prompt')); });
      });
      App.on(App.byId('copilotPageClear'), 'click', function () { App.state.chat = []; App.save(); paint(); });
    }
    return { toggle: function () { open = !open; renderDock(); }, render: function () { renderDock(); }, renderPage: renderPage, paint: paint, isOpen: function () { return open; } };
  })();

  /* ================================================================== boot = */
  App.boot = function () {
    App.load();
    App.renderSidebar();
    App.renderTopbar();
    App.renderContext();
    var foot = App.byId('pageFooter');
    if (foot) {
      foot.innerHTML = App.icon('info') + '<span>' + App.safe(D.disclaimer) + '</span>' +
        '<span style="margin-left:auto" class="num">' + App.safe(D.org.fiscalYear) + ' · ' + App.safe(D.org.hq) + '</span>';
      App.refreshIcons();
    }
    var host = document.createElement('div');
    host.id = 'copilotHost';
    document.body.appendChild(host);
    App.copilot.render();
    App.go(App.state.view, true);
  };

  document.addEventListener('DOMContentLoaded', function () { App.boot(); });
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (id && App.sections[id] && id !== App.state.view) App.go(id, true);
  });

  return App;
})();
