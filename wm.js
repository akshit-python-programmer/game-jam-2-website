/* Lowkey a Game: interface components after Watermelon UI (ui.watermelon.sh),
   rebuilt in plain JavaScript for this page:
   - Fluid Tabs: a sliding pill under the selected day tab
   - Tooltip Navbar: a pill that glides between header links on hover
   - Command Search: press Ctrl/Cmd + K or "/" to jump anywhere
   - Onboarding Checklist: tick off what your team needs before registering
   (the Shimmer Button is pure CSS, in styles.css) */
(function () {
  'use strict';
  var root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- Fluid Tabs ---------- */
  function fluidTabs() {
    var list = $('.day-tabs');
    if (!list) return;
    var pill = document.createElement('span');
    pill.className = 'tab-pill';
    pill.setAttribute('aria-hidden', 'true');
    list.insertBefore(pill, list.firstChild);
    list.classList.add('has-pill');
    function move() {
      var sel = $('[role="tab"][aria-selected="true"]', list);
      if (!sel || !list.offsetParent) return;
      pill.style.width = sel.offsetWidth + 'px';
      pill.style.height = sel.offsetHeight + 'px';
      pill.style.transform = 'translate(' + sel.offsetLeft + 'px,' + sel.offsetTop + 'px)';
    }
    new MutationObserver(move).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
    new ResizeObserver(move).observe(list);
    move();
  }

  /* ---------- Tooltip Navbar ---------- */
  function navPill() {
    var nav = $('.site-nav');
    if (!nav) return;
    var pill = document.createElement('span');
    pill.className = 'nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    nav.insertBefore(pill, nav.firstChild);
    function to(a) {
      if (!a) { pill.style.opacity = '0'; return; }
      pill.style.opacity = '1';
      pill.style.width = a.offsetWidth + 'px';
      pill.style.height = a.offsetHeight + 'px';
      pill.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
    }
    nav.addEventListener('pointerover', function (e) { var a = e.target.closest('a'); if (a) to(a); });
    nav.addEventListener('pointerleave', function () { to(null); });
    nav.addEventListener('focusin', function (e) { to(e.target.closest('a')); });
    nav.addEventListener('focusout', function () { to(null); });
  }

  /* ---------- Command Search ---------- */
  function commandSearch() {
    var items = [
      { label: 'Schedule', hint: 'Both days, stop by stop', href: '#schedule', keys: 'timeline map day agenda' },
      { label: 'Final submission deadline', hint: 'Day 2, 1:00 PM', href: '#schedule', keys: 'submit deadline countdown boss' },
      { label: 'Workshop and guest', hint: 'AI tools, plugins, connectors', href: '#workshop', keys: 'ai guest speaker topics' },
      { label: 'Rules', hint: 'What to hand in', href: '#rules', keys: 'rules anonymous late assets' },
      { label: 'How games are scored', hint: '100-point judging guide', href: '#rules', keys: 'judging score points criteria' },
      { label: 'Key details', hint: 'Dates, venue, fee, prizes', href: '#details', keys: 'date venue fee eligibility prize' },
      { label: 'Register your team', hint: 'Team of 5', href: '#register', keys: 'register sign up join team' },
      { label: 'Results', hint: 'After scores are locked', href: '#results', keys: 'winners results leaderboard', results: true },
      { label: 'Contact the coordinators', hint: 'Questions about the jam', href: '#contact', keys: 'contact help phone email' },
      { label: 'Turn sound on or off', hint: 'Arcade sound effects', action: 'sound', keys: 'audio sfx mute' }
    ];

    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'cmd-open';
    open.setAttribute('aria-haspopup', 'dialog');
    open.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M5 2h4v1h1v1h1v4h-1v1H9v1H5V9H4V8H3V4h1V3h1zm0 2v4h4V4zm5 6h1v1h1v1h1v1h1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z"/></svg><span class="cmd-open-label">Jump to</span><kbd>/</kbd>';
    open.setAttribute('aria-label', 'Jump to a section');
    var tools = $('.header-tools');
    if (tools) tools.insertBefore(open, tools.firstChild);

    var overlay = document.createElement('div');
    overlay.className = 'cmd';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="cmd-panel" role="dialog" aria-modal="true" aria-label="Jump to a section">' +
        '<div class="cmd-field"><svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M5 2h4v1h1v1h1v4h-1v1H9v1H5V9H4V8H3V4h1V3h1zm0 2v4h4V4zm5 6h1v1h1v1h1v1h1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z"/></svg>' +
        '<input class="cmd-input" type="text" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list" placeholder="Jump to… schedule, rules, register" autocomplete="off" spellcheck="false">' +
        '<kbd>Esc</kbd></div>' +
        '<ul class="cmd-list" id="cmd-list" role="listbox" aria-label="Sections"></ul>' +
        '<p class="cmd-empty" hidden>Nothing matches. Try “schedule” or “register”.</p>' +
      '</div>';
    document.body.appendChild(overlay);
    var input = $('.cmd-input', overlay), list = $('.cmd-list', overlay), empty = $('.cmd-empty', overlay);
    var shown = [], active = 0, lastFocus = null;

    function available() {
      var resultsOn = !$('#results').hidden;
      return items.filter(function (it) { return !it.results || resultsOn; });
    }
    function render() {
      var q = input.value.trim().toLowerCase();
      shown = available().filter(function (it) {
        return !q || (it.label + ' ' + it.hint + ' ' + it.keys).toLowerCase().indexOf(q) !== -1;
      });
      active = Math.min(active, Math.max(0, shown.length - 1));
      list.textContent = '';
      shown.forEach(function (it, i) {
        var li = document.createElement('li');
        li.id = 'cmd-opt-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === active ? 'true' : 'false');
        li.className = 'cmd-item';
        var b = document.createElement('span'); b.className = 'cmd-label'; b.textContent = it.label;
        var h = document.createElement('span'); h.className = 'cmd-hint'; h.textContent = it.hint;
        li.appendChild(b); li.appendChild(h);
        li.addEventListener('pointermove', function () { if (active !== i) { active = i; mark(); } });
        li.addEventListener('click', function () { choose(i); });
        list.appendChild(li);
      });
      empty.hidden = shown.length > 0;
      mark();
    }
    function mark() {
      $$('.cmd-item', list).forEach(function (li, i) { li.setAttribute('aria-selected', i === active ? 'true' : 'false'); });
      var cur = $('#cmd-opt-' + active, list);
      if (cur) { input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      var it = shown[i];
      if (!it) return;
      close(true);
      if (it.action === 'sound') { var s = $('#sound-toggle'); if (s) s.click(); return; }
      var target = $(it.href);
      if (target) {
        target.scrollIntoView({ behavior: root.getAttribute('data-motion') === 'off' ? 'auto' : 'smooth' });
        history.replaceState(null, '', it.href);
        var h = $('h2', target);
        if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      }
    }
    function show() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      input.value = '';
      active = 0;
      render();
      requestAnimationFrame(function () { overlay.classList.add('is-open'); input.focus(); });
    }
    function close(moved) {
      overlay.classList.remove('is-open');
      overlay.hidden = true;
      if (!moved && lastFocus && lastFocus.focus) lastFocus.focus();
    }
    open.addEventListener('click', show);
    input.addEventListener('input', function () { active = 0; render(); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    overlay.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(1, shown.length); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + shown.length) % Math.max(1, shown.length); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
      else if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); overlay.hidden ? show() : close(); }
      else if (e.key === '/' && !typing && overlay.hidden) { e.preventDefault(); show(); }
    });
  }

  /* ---------- Onboarding Checklist ---------- */
  function checklist() {
    var ul = $('.need-list');
    if (!ul) return;
    var KEY = 'jam-checklist';
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
    var lis = $$('li', ul);
    var total = lis.length;

    var head = document.createElement('div');
    head.className = 'check-head';
    head.innerHTML = '<span class="check-title">Getting ready</span><span class="check-bar" aria-hidden="true"></span><span class="check-count" aria-live="polite"></span>';
    ul.parentNode.insertBefore(head, ul);
    var bar = $('.check-bar', head), count = $('.check-count', head), title = $('.check-title', head);
    for (var i = 0; i < total; i++) bar.appendChild(document.createElement('i'));

    ul.classList.add('is-checklist');
    lis.forEach(function (li, i) {
      var text = li.textContent;
      li.textContent = '';
      var label = document.createElement('label');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = saved.indexOf(i) !== -1;
      var mark = document.createElement('span'); mark.className = 'check-box'; mark.setAttribute('aria-hidden', 'true');
      var t = document.createElement('span'); t.className = 'check-text'; t.textContent = text;
      label.appendChild(box); label.appendChild(mark); label.appendChild(t);
      li.appendChild(label);
      box.addEventListener('change', update);
    });

    function update(e) {
      var boxes = $$('input', ul);
      var done = [];
      boxes.forEach(function (b, i) { if (b.checked) done.push(i); b.closest('li').classList.toggle('is-done', b.checked); });
      try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (er) {}
      $$('i', bar).forEach(function (seg, i) { seg.classList.toggle('on', i < done.length); });
      count.textContent = done.length + ' of ' + total;
      var all = done.length === total;
      head.classList.toggle('is-complete', all);
      title.textContent = all ? 'Your team is ready to register' : 'Getting ready';
      if (all && e && e.type === 'change') {
        var cta = $('[data-register-cta]');
        if (cta) cta.classList.add('is-ready');
      }
    }
    update();
  }

  function start() {
    fluidTabs();
    navPill();
    commandSearch();
    checklist();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
