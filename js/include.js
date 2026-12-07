// Loads every <div data-include="..."> with its section file, then fires "sections:loaded".
// The kit's modules scan the page once, so a page lists them in data-then and they load after
// the shared nav and footer are in: <script src="js/include.js" data-then="assets/system.js ..."></script>
(async () => {
  const then = (document.currentScript && document.currentScript.dataset.then || '').split(/\s+/).filter(Boolean);
  const slots = [...document.querySelectorAll('[data-include]')];
  await Promise.all(slots.map(async (el) => {
    try {
      const res = await fetch(el.dataset.include, { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      const tpl = document.createElement('template');
      tpl.innerHTML = (await res.text()).trim();
      el.replaceWith(tpl.content);
    } catch (e) {
      el.remove();
      console.warn('include failed:', el.dataset.include, e);
    }
  }));
  window.__sectionsLoaded = true;
  document.dispatchEvent(new Event('sections:loaded'));
  for (const src of then) import(new URL(src, document.baseURI).href).catch(e => console.warn('include:', src, e));
})();
