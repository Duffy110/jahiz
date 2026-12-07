// Shared page script (every page). The kit (assets/system.js, assets/motion/motion.js) runs the nav
// sheet, the hover layer and the hero entrance; this file only adds what is Jahiz's own:
// the Discord link from config.js, the Arabic menu-button label, the pricing care switch and the
// hero window's story.
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Replace every <a href="#discord"> with JAHIZ_CONFIG.discordUrl once it is a real URL.
  function discord() {
    const cfg = window.JAHIZ_CONFIG;
    const url = cfg && typeof cfg.discordUrl === 'string' ? cfg.discordUrl.trim() : '';
    if (!url || url === '#discord') return;
    $$('a[href="#discord"]').forEach(a => {
      a.setAttribute('href', url);
      if (/^https?:\/\//i.test(url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });
  }

  // system.js flips aria-expanded on the menu button; the label follows it in Arabic.
  function menuLabel() {
    const t = document.querySelector('.nav__toggle');
    if (!t) return;
    const set = () => t.setAttribute('aria-label', t.getAttribute('aria-expanded') === 'true' ? 'اقفل القائمة' : 'افتح القائمة');
    new MutationObserver(set).observe(t, { attributes: true, attributeFilter: ['aria-expanded'] });
  }

  // The open phone sheet keeps Tab inside the nav: the links come before the toggle in the DOM, so
  // without this Tab from the toggle walks into the page under the sheet. Escape (system.js) closes it.
  function menuTrap() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    document.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || !nav.classList.contains('is-open')) return;
      const items = $$('a[href]:not(.skip-link), button:not([disabled])', nav).filter(el => el.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1], at = document.activeElement;
      if (!nav.contains(at)) { e.preventDefault(); first.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    });
  }

  // Pricing: "with monthly care" shows one reserved line per card and adds &care=1 to the order links.
  function careSwitch() {
    const sw = document.querySelector('[data-care-switch]');
    if (!sw) return;
    const scope = sw.closest('section') || document;
    const apply = on => {
      $$('button[data-care]', sw).forEach(b => b.setAttribute('aria-pressed', String((b.dataset.care === '1') === on)));
      $$('[data-care-line]', scope).forEach(l => l.classList.toggle('is-on', on));
      $$('[data-plan-link]', scope).forEach(a => {
        const u = new URL(a.getAttribute('href'), location.href);
        if (on) u.searchParams.set('care', '1'); else u.searchParams.delete('care');
        a.setAttribute('href', 'order.html' + u.search);
      });
    };
    sw.addEventListener('click', e => { const b = e.target.closest('button[data-care]'); if (b) apply(b.dataset.care === '1'); });
  }

  // The hero window's story: a member joins, the welcome arrives, "تحقق" is pressed, the role lands.
  // 3.2 s a cycle, played twice, then it rests on the finished picture (the HTML as written); it
  // replays while hovered; the pause button holds it. Reduced motion: the finished picture only.
  function story() {
    const srv = document.querySelector('[data-story]');
    if (!srv || reduced()) return;
    const frame = srv.closest('[data-story-frame]');
    const btn = srv.querySelector('[data-story-btn]');
    const pause = frame && frame.querySelector('[data-story-pause]');
    const STEPS = [[0, 0], [400, 1], [1000, 2], [1800, 'press'], [2200, 3], [2400, 4]];
    const CYCLE = 3200;
    let timers = [], runs = 0, paused = false, playing = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const finish = () => { clear(); playing = false; srv.removeAttribute('data-at'); btn && btn.classList.add('is-pressed'); if (pause) pause.hidden = true; };
    const cycle = () => {
      playing = true;
      btn && btn.classList.remove('is-pressed');
      STEPS.forEach(([t, s]) => timers.push(setTimeout(() => {
        if (s === 'press') btn && btn.classList.add('is-pressed'); else srv.setAttribute('data-at', String(s));
      }, t)));
      timers.push(setTimeout(() => { runs -= 1; runs > 0 ? cycle() : finish(); }, CYCLE));
    };
    const play = n => { if (paused) return; clear(); runs = n; if (pause) pause.hidden = false; cycle(); };
    if (pause) pause.addEventListener('click', () => {
      paused = !paused;
      pause.setAttribute('aria-label', paused ? 'شغّل الحركة' : 'أوقف الحركة');
      pause.innerHTML = paused
        ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
      // paused: hold the finished picture, not a half-faded step
      if (paused) { clear(); playing = false; srv.removeAttribute('data-at'); btn && btn.classList.add('is-pressed'); } else play(1);
    });
    if (frame) frame.addEventListener('pointerenter', () => { if (!playing) play(1); });
    btn && btn.classList.add('is-pressed');
    setTimeout(() => play(2), 600);
  }

  // order.html keeps one filled button: the nav's order button becomes a plain "الباقات" link there.
  function orderNav() {
    const a = document.body.dataset.page === 'order' && document.querySelector('[data-nav-order]');
    if (!a) return;
    a.className = 'nav__link'; a.textContent = 'الباقات'; a.setAttribute('href', 'index.html#pricing');
  }

  function init() {
    [discord, menuLabel, menuTrap, careSwitch, story, orderNav].forEach(fn => { try { fn(); } catch (e) { console.warn('main.js:', fn.name, e); } });
  }
  // inner pages get their nav and footer from js/include.js
  if (document.querySelector('[data-include]') && !window.__sectionsLoaded) document.addEventListener('sections:loaded', init, { once: true });
  else init();
})();
