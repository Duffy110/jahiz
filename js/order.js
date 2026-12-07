// Order wizard. Nothing is sent anywhere: the summary is copied to the clipboard and the visitor
// pastes it into Discord. The draft lives in this browser's localStorage only (jahiz_order_draft).
(() => {
  // Single source of truth for prices (SAR). Must match company/04-shared-facts.md.
  const PRICES = { basic: 99, advanced: 199, pro: 349, care: 39 };
  const DEPOSIT_RATE = 0.5; // 50% before we start, the rest on delivery
  const PLANS = {
    basic: { name: 'الأساسي', delivery: '24 ساعة', revisions: 'تعديل واحد' },
    advanced: { name: 'المتقدم', delivery: '48 ساعة', revisions: '3 تعديلات' },
    pro: { name: 'الاحترافي', delivery: '3-5 أيام', revisions: 'تعديلات غير محدودة لمدة أسبوعين' }
  };
  const STEP_NAMES = ['الباقة', 'سيرفرك', 'المراجعة'];
  const NEXT_LABEL = { 1: 'التالي: بيانات السيرفر', 2: 'التالي: راجع الطلب', 3: 'انسخ الطلب' };
  const PREV_LABEL = { 2: 'رجوع للباقة', 3: 'رجوع لبيانات السيرفر' };
  const LIMITS = { name: 60, notes: 600, discord: 32 };
  const KEY = 'jahiz_order_draft';
  const OLD_KEY = 'jahiz-order-draft';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NUM = new Intl.NumberFormat('ar-SA', { numberingSystem: 'latn', maximumFractionDigits: 2 });
  const fmt = n => `${NUM.format(n)} ر.س`;

  let step = 1;
  let form, refId, storageOk = true;

  // localStorage can be blocked (private mode, policy): every access is wrapped.
  function store(fn) { try { return fn(window.localStorage); } catch (e) { storageOk = false; return null; } }

  function read() {
    const plan = (form.querySelector('[name=plan]:checked') || {}).value || '';
    return {
      plan,
      care: form.care.checked,
      serverName: form.serverName.value.trim(),
      serverType: form.serverType.value,
      bots: $$('[name=bots]:checked', form).map(i => i.value),
      notes: form.notes.value.trim(),
      discord: form.discord.value.trim().replace(/^@+/, '')
    };
  }

  function save() {
    const d = read();
    const empty = !d.plan && !d.care && !d.serverName && !d.serverType && !d.bots.length && !d.notes && !d.discord;
    if (empty) store(s => s.removeItem(KEY));
    else store(s => s.setItem(KEY, JSON.stringify(d)));
  }

  function load() {
    const raw = store(s => s.getItem(KEY));
    if (!raw) return false;
    try {
      const d = JSON.parse(raw);
      if (PLANS[d.plan]) form.querySelector(`[name=plan][value="${d.plan}"]`).checked = true;
      form.care.checked = !!d.care;
      form.serverName.value = String(d.serverName || '').slice(0, LIMITS.name);
      if ([...form.serverType.options].some(o => o.value === d.serverType)) form.serverType.value = d.serverType;
      $$('[name=bots]', form).forEach(i => { i.checked = Array.isArray(d.bots) && d.bots.includes(i.value); });
      form.notes.value = String(d.notes || '').slice(0, LIMITS.notes);
      form.discord.value = String(d.discord || '').slice(0, LIMITS.discord);
      return true;
    } catch (e) { return false; }
  }

  function money(d) {
    const once = PLANS[d.plan] ? PRICES[d.plan] : 0;
    const deposit = Math.ceil(once * DEPOSIT_RATE);
    return { once, deposit, rest: once - deposit, monthly: d.care ? PRICES.care : 0 };
  }

  function newRef() {
    const t = new Date();
    const ymd = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`;
    let n;
    try { n = window.crypto.getRandomValues(new Uint16Array(1))[0] % 10000; }
    catch (e) { n = Math.floor(Math.random() * 10000); }
    return `JZ-${ymd}-${String(n).padStart(4, '0')}`;
  }

  // ---------- the text the visitor pastes (also the live preview) ----------
  function summaryText() {
    const d = read();
    const m = money(d);
    const p = PLANS[d.plan];
    return [
      `طلب جديد من موقع جاهز - رقم مرجعي ${refId}`,
      '--------------------',
      `الباقة: ${p ? `${p.name} - ${fmt(PRICES[d.plan])} (مرة وحدة)` : '-'}`,
      `مدة التسليم: ${p ? p.delivery : '-'} (تبدأ بعد الدفعة المقدمة ووصول المعلومات)`,
      `التعديلات: ${p ? p.revisions : '-'}`,
      `صيانة شهرية: ${d.care ? `نعم - ${fmt(PRICES.care)}/شهر (اشتراك منفصل)` : 'لا'}`,
      `اسم السيرفر: ${d.serverName || '-'}`,
      `نوع السيرفر: ${d.serverType || '-'}`,
      `البوتات: ${d.bots.length ? d.bots.join('، ') : '-'}`,
      `ملاحظات الستايل: ${d.notes || '-'}`,
      `يوزر ديسكورد: ${d.discord ? '@' + d.discord : '-'}`,
      '--------------------',
      `سعر الباقة: ${fmt(m.once)}`,
      `الدفعة المقدمة 50%: ${fmt(m.deposit)}`,
      `الباقي عند التسليم: ${fmt(m.rest)}`,
      d.care ? `الصيانة الشهرية (منفصلة): ${fmt(PRICES.care)}/شهر` : null,
      // the copy needs the box ticked; the live preview must not claim consent before it is
      form.consent.checked ? 'الموافقة على الشروط وسياسة الخصوصية: نعم' : null
    ].filter(Boolean).join('\n');
  }

  function render() {
    const d = read();
    const m = money(d);
    $('[data-r=once]').textContent = fmt(m.once);
    $('[data-r=deposit]').textContent = fmt(m.deposit);
    $('[data-r=rest]').textContent = fmt(m.rest);
    $('[data-r=monthly]').textContent = `${fmt(PRICES.care)}/شهر`;
    $('[data-r-care-row]').hidden = !d.care;
    const has = !!PLANS[d.plan];
    $('[data-preview-empty]').hidden = has;
    const pre = $('[data-preview]');
    pre.hidden = !has;
    if (has) pre.textContent = summaryText();
    // the phone's summary bar: "{plan} · {price} ر.س" (+39/month when care is on)
    const bar = $('[data-bar-info]');
    bar.textContent = has ? `${PLANS[d.plan].name} · ${fmt(PRICES[d.plan])}` : 'ما اخترت باقة للحين';
    if (has && d.care) {
      const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = `+${NUM.format(PRICES.care)}`;
      bar.append(' ', b, ' ر.س/شهر');
    }
  }

  // ---------- validation (on "next" and on copy, never while typing) ----------
  function validate(d) {
    const errs = {};
    const name = form.serverName.value.trim(), notes = form.notes.value.trim();
    if (!d.plan) errs.plan = 'اختر باقة من الثلاث عشان نكمل. مثال: المتقدم.';
    if (!name) errs.name = 'اكتب اسم السيرفر. مثال: ديوانية القيمرز.';
    else if (name.length > LIMITS.name) errs.name = 'اسم السيرفر أطول من 60 حرف. اختصره، والاسم الكامل تقدر تكتبه في الملاحظات.';
    if (!d.serverType) errs.type = 'اختر نوع السيرفر من القائمة. مثال: ألعاب.';
    if (notes.length > LIMITS.notes) errs.notes = 'الملاحظات تتعدى 600 حرف. خلها على الألوان والأجواء، والتفاصيل نكملها في ديسكورد.';
    if (!d.discord) errs.discord = 'اكتب يوزرك في ديسكورد عشان نكلمك. مثال: saud_plays';
    else if (d.discord.length > LIMITS.discord) errs.discord = 'يوزر ديسكورد ما يتعدى 32 حرف. انسخه من ملفك في ديسكورد. مثال: saud_plays';
    else if (!/^[A-Za-z0-9_.]{2,32}$/.test(d.discord)) errs.discord = 'يوزر ديسكورد يقبل حروف إنجليزية وأرقام و _ و . فقط، بدون @ ولا مسافات. مثال: saud_plays';
    return errs;
  }

  function setErr(key, msg, el) {
    const p = $('#err-' + key);
    if (p) p.textContent = msg || '';
    if (el) { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
  }

  const FIELD = () => ({ plan: $('#plan-group'), name: form.serverName, type: form.serverType, notes: form.notes, discord: form.discord });
  const FOCUS = () => ({ plan: $('[name=plan]', form), name: form.serverName, type: form.serverType, notes: form.notes, discord: form.discord });
  const STEP2 = ['name', 'type', 'notes', 'discord'];

  // Shows errors for the given keys and focuses the first invalid one. Returns true when all pass.
  function check(keys, focus) {
    const errs = validate(read());
    const f = FIELD(), fo = FOCUS();
    let first = null;
    keys.forEach(k => { setErr(k, errs[k], f[k]); if (errs[k] && !first) first = fo[k]; });
    if (first && focus) first.focus();
    return !first;
  }

  function go(n, opts = {}) {
    n = Math.max(1, Math.min(3, n));
    let refocus = null;
    if (n > step) {
      if (!check(['plan'], false)) { n = 1; refocus = ['plan']; }
      else if (n >= 3 && !check(STEP2, false)) { n = 2; refocus = STEP2; }
    }
    step = n;
    $$('[data-panel]').forEach(p => { p.hidden = Number(p.dataset.panel) !== step; });
    $$('[data-pipe-item]').forEach(li => {
      const i = Number(li.dataset.pipeItem);
      li.classList.toggle('is-current', i === step);
      li.classList.toggle('is-done', i < step);
      const b = li.querySelector('button');
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('[data-step-label]').textContent = `الخطوة ${step} من 3: ${STEP_NAMES[step - 1]}`;
    const prev = $('[data-prev]'), next = $('[data-next]');
    prev.hidden = step === 1;
    if (PREV_LABEL[step]) prev.textContent = PREV_LABEL[step];
    next.hidden = step === 3;
    next.textContent = NEXT_LABEL[step];
    const barBtn = $('[data-bar-next]');
    barBtn.textContent = NEXT_LABEL[step];
    barBtn.hidden = step === 3;
    render();
    save();
    if (refocus) {
      const fo = FOCUS(), errs = validate(read());
      const k = refocus.find(x => errs[x]);
      if (k) fo[k].focus();
      return;
    }
    if (!opts.silent) {
      $('[data-track]').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
      const panel = $(`[data-panel="${step}"]`);
      const f = $('input, select, textarea', panel);
      if (f && step === 2) setTimeout(() => f.focus({ preventScroll: true }), 250);
      // steps 1 and 3: the control that moved us may now be hidden, so focus would fall to <body>
      else {
        const a = document.activeElement;
        if (!a || a === document.body || !a.getClientRects().length) { panel.tabIndex = -1; panel.focus({ preventScroll: true }); }
      }
    }
  }

  // ---------- copy ----------
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        const ok = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true),
          new Promise(res => setTimeout(() => res(false), 1500))
        ]);
        if (ok) return true;
      }
    } catch (e) { /* fall through to the textarea fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;opacity:0;inset-block-start:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  async function doCopy() {
    if (!check(['plan'], false)) { go(1, { silent: true }); check(['plan'], true); return; }
    if (!check(STEP2, false)) { go(2, { silent: true }); check(STEP2, true); return; }
    if (step !== 3) go(3);
    if (!form.consent.checked) {
      setErr('consent', 'علّم على خانة الموافقة عشان تنسخ الطلب', form.consent);
      form.consent.focus();
      return;
    }
    setErr('consent', '', form.consent);
    const label = $('[data-copy-label]');
    label.textContent = 'جارٍ النسخ…';
    const text = summaryText();
    const ok = await copyText(text);
    const succ = $('[data-success]'), man = $('[data-manual]');
    if (ok) {
      man.hidden = true;
      succ.hidden = false;
      label.textContent = 'تم النسخ';
      succ.focus();
      setTimeout(() => { label.textContent = 'انسخ الطلب مرة ثانية'; }, 2500);
    } else {
      label.textContent = 'انسخ الطلب';
      succ.hidden = true;
      man.hidden = false;
      const ta = $('#f-manual'); ta.value = text; ta.focus(); ta.select();
    }
  }

  // ---------- draft ----------
  function draftMsg(text) { const el = $('[data-draft-msg]'); if (el) el.textContent = text; }

  function clearDraft() {
    store(s => { s.removeItem(KEY); s.removeItem(OLD_KEY); });
    form.reset();
    ['plan', 'name', 'type', 'notes', 'discord', 'consent'].forEach(k => setErr(k, ''));
    $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));
    $('[data-success]').hidden = true;
    $('[data-manual]').hidden = true;
    $('[data-copy-label]').textContent = 'انسخ الطلب';
    $('[data-choice-msg]').textContent = '';
    refId = newRef();
    draftMsg('انمسحت المسودة');
    go(1, { silent: true });
  }

  function init() {
    form = $('#orderForm');
    if (!form || form.dataset.ready) return;
    form.dataset.ready = '1';
    refId = newRef();
    $$('[data-price]').forEach(el => { el.textContent = NUM.format(PRICES[el.dataset.price]); });

    store(s => s.removeItem(OLD_KEY));
    const restored = load();

    // URL params: ?plan=basic|advanced|pro and care=1
    const qs = new URLSearchParams(location.search);
    const qp = qs.get('plan');
    if (qp && PLANS[qp]) form.querySelector(`[name=plan][value="${qp}"]`).checked = true;
    if (qs.get('care') === '1') form.care.checked = true;

    storageOk = store(s => { s.setItem('jahiz_t', '1'); s.removeItem('jahiz_t'); return true; }) === true;
    draftMsg(!storageOk
      ? 'متصفحك ما يسمح بحفظ المسودة. الطلب يشتغل عادي، بس لا تقفل الصفحة قبل النسخ.'
      : restored ? 'رجّعنا مسودتك من آخر مرة. كمّل من حيث وقفت.' : 'مسودتك محفوظة في متصفحك فقط');

    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('change', e => {
      const d = read();
      if (e.target.name === 'plan' && PLANS[d.plan]) {
        $('[data-choice-msg]').textContent = `اخترت ${PLANS[d.plan].name} بـ ${fmt(PRICES[d.plan])}`;
        setErr('plan', '', $('#plan-group'));
      }
      if (e.target.name === 'care' && d.care) $('[data-choice-msg]').textContent = `أضفنا الصيانة الشهرية: ${fmt(PRICES.care)} في الشهر.`;
    });
    form.addEventListener('input', e => {
      // an error clears once its field is fixed; new errors only show on next/copy
      const errs = validate(read());
      const map = { serverName: 'name', serverType: 'type', notes: 'notes', discord: 'discord' };
      const k = map[e.target.name];
      if (k && $('#err-' + k).textContent && !errs[k]) setErr(k, '', FIELD()[k]);
      if (form.consent.checked && $('#err-consent').textContent) setErr('consent', '', form.consent);
      $('[data-success]').hidden = true;
      render(); save();
    });
    form.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') {
        e.preventDefault();
        if (step < 3) go(step + 1);
      }
    });

    $('[data-next]').addEventListener('click', () => go(step + 1));
    $('[data-prev]').addEventListener('click', () => go(step - 1));
    $('[data-bar-next]').addEventListener('click', () => (step === 3 ? doCopy() : go(step + 1)));
    $$('[data-goto]').forEach(b => b.addEventListener('click', () => go(Number(b.dataset.goto))));
    $('[data-copy]').addEventListener('click', doCopy);
    const confirmBox = $('[data-draft-confirm]'), clearBtn = $('[data-draft-clear]');
    clearBtn.addEventListener('click', () => { confirmBox.hidden = false; $('[data-draft-no]').focus(); });
    $('[data-draft-no]').addEventListener('click', () => { confirmBox.hidden = true; clearBtn.focus(); });
    $('[data-draft-yes]').addEventListener('click', () => { confirmBox.hidden = true; clearDraft(); clearBtn.focus(); });

    go(1, { silent: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // self-check (ponytail: money logic carries one assert)
  console.assert(Math.ceil(PRICES.advanced * DEPOSIT_RATE) === 100 && NUM.format(1250) === '1,250', 'order.js: money format');
})();
