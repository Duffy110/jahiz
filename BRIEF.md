# Jahiz site — shared brief (READ FULLY before working)

## The business
"جاهز" (Jahiz): a young Saudi developer sets up complete Arabic Discord servers + custom bots for gamers, streamers, communities, academies and small stores, at fixed package prices with fast delivery. Then sells monthly maintenance.

Packages (single source of truth):
- **الأساسي — 99 ر.س** (one-time): رومات وكاتيجوريات مرتبة، رتب وصلاحيات، رسالة ترحيب، 2 بوت جاهز (تذاكر + ترحيب/تحقق). تسليم خلال 24 ساعة. تعديل واحد.
- **المتقدم — 199 ر.س** (one-time) — MOST POPULAR: كل اللي في الأساسي + 4 بوتات (تذاكر، مستويات، اقتصاد وعملات، رومات صوتية مؤقتة) مضبوطة على هوية السيرفر، تصميم بانرات ورسائل، تسليم 48 ساعة، 3 تعديلات.
- **الاحترافي — 349 ر.س** (one-time): كل اللي في المتقدم + بوت مخصص باسمك وصورتك، أوامر خاصة حسب طلبك، لوحة إعدادات بالأزرار، تسليم 3-5 أيام، تعديلات غير محدودة أسبوعين.
- **الصيانة الشهرية — 39 ر.س/شهر** (add-on): استضافة البوتات 24/7، تحديثات، إصلاح أي مشكلة، تعديل بسيط شهرياً.

Bots available (existing products): تذاكر، مستويات XP، اقتصاد وعملات، تحقق، رومات صوتية مؤقتة، كلانات، ألعاب، موسيقى، اشتراكات VIP، إدارة الطاقم.

Audience: Arabic (mostly Saudi/Gulf) 16–30, server owners, streamers, gamers, small online sellers. Tone: confident, friendly, short punchy Gulf-friendly Arabic (فصحى مبسطة with light Saudi flavor like "جاهز"، "على كيفك"، "بدون وجع راس"). No exaggeration, no fake numbers.

## Design direction: "Blueprint Workshop" (NEW — must NOT look like a generic dark-purple Discord/gaming site)
- Warm paper background (--paper) with subtle blueprint grid lines (--grid-size), deep ink (--ink) for dark sections, ONE hot signal orange (--accent) for CTAs/highlights, lime (--lime) only as tiny badges on dark.
- Mono labels (--font-mono) like build-log annotations: e.g. `// 01 التجهيز`, `STATUS: READY`, `v1.0`. Use them as small eyebrows/labels — latin/mono numerals are fine inside them.
- Display font Readex Pro for headings, IBM Plex Sans Arabic for body.
- "Stamped" hard offset shadow (--shadow-hard) for key cards/buttons. Thin 1px rules (--line). Generous whitespace.
- Visual motif: a server being *assembled* — channel lists, role chips, bot cards, checkmarks, progress ticks. Build these as HTML/CSS/inline SVG (no external images, no stock photos). Don't copy Discord's logo or exact UI; use an original stylized "server panel" look.
- NO emoji anywhere. Use inline SVG icons (simple 1.5px-stroke line icons, currentColor).

## Technical rules
- Arabic RTL (`dir="rtl"` on html). Use CSS logical properties (margin-inline-start, padding-inline, inset-inline-start, text-align: start).
- Use ONLY tokens from `css/tokens.css` for colors/fonts/spacing/radii/shadows (don't hardcode hex except inside inline SVG fills if needed — prefer currentColor). Do NOT rename tokens.
- Mobile-first, must look great at 360px, 768px, 1280px+. No horizontal scroll ever.
- Section HTML files are fragments (no <html>/<head>/<body>), injected into index.html by js/include.js. Each fragment's root is ONE element: `<section class="X" id="X">` (or `<header>`/`<footer>` for nav/footer).
- Prefix every class in your section with your section name (e.g. `.hero__title`, `.pricing__card`) to avoid collisions. Shared classes below are the only exception.
- Only edit files you own (listed in your task). Never touch other agents' files.
- Accessible: semantic HTML, alt/aria-labels, visible focus, contrast AA.

## Shared class contract (defined in css/base.css by the design-system agent — everyone may USE these)
- `.container` — centered max-width wrapper with gutters.
- `.section` — vertical section padding (--section-y). `.section--ink` — dark section (ink bg, on-ink text, grid lines in --line-on-ink). `.section--grid` — paper with blueprint grid background.
- `.section-head` wrapper containing `.eyebrow` (mono small label, e.g. `// 02 الباقات`), `.section-title` (h2), `.section-lead` (p).
- `.btn` + `.btn--primary` (orange, stamped shadow) / `.btn--ghost` (outlined) / `.btn--ink` (dark) / `.btn--lg`. Works on <a> and <button>.
- `.tag` small pill label; `.tag--lime`, `.tag--accent`.
- `.card` — paper card with 1px line border + radius; `.card--stamp` adds hard shadow.
- `.mono` — mono font utility. `.visually-hidden`.
- `.icon` — inline svg sizing (1.25em, stroke currentColor).

## Interaction contract (implemented in js/main.js + css/motion.css by the interaction agent — sections just add these attributes)
- `.reveal` on any element → fades/slides in when scrolled into view (adds `.is-visible`). Optional `style="--d: 120ms"` for stagger delay.
- `[data-nav]` on the header → gets `.is-scrolled` after 10px scroll.
- `[data-nav-toggle]` button toggles `.is-open` on `[data-nav-menu]` (mobile menu), and aria-expanded.
- `[data-count="250"]` → number counts up when visible.
- `[data-compare]` container with two children `[data-compare-before]` and `[data-compare-after]` + an `<input type="range" data-compare-range>` → before/after reveal slider (sets `--pos` % on container).
- `[data-billing]` toggle: a button group with `[data-billing-option="once"]` and `[data-billing-option="care"]`; sets `data-billing-mode` attribute on the closest `[data-billing-scope]` element; elements with `[data-show-when="once"]` / `[data-show-when="care"]` are shown/hidden accordingly.
- `[data-typing]` element: types its `data-typing-lines` (separated by `|`) like a terminal log.
- Respect `prefers-reduced-motion`.
- JS must run after the `sections:loaded` event (or immediately if `window.__sectionsLoaded`).

## Links
- Order CTA → `order.html` (optionally `order.html?plan=basic|advanced|pro`).
- Discord server link placeholder: `#discord`. Contact: Discord only.

## Page order (index.html)
nav → hero → showcase → process → pricing → proof (testimonials-samples + FAQ + final CTA) → footer.


## Pages & shared config
- Pages (fixed names): `index.html`, `order.html`, `terms.html`, `privacy.html`, `maintenance.html`, `thanks.html`, `404.html`. Owners are listed in `company/02-hr-org.md`. `404.html` is served by `server.js` for any unknown path (status 404) and uses `<base href="/">`.
- `js/config.js` defines `window.JAHIZ_CONFIG = { discordUrl, siteName }`. It is the ONLY place to set the real Discord invite. Everyone writes `href="#discord"`; `js/main.js` rewrites those links (and adds `target="_blank" rel="noopener noreferrer"`) once `discordUrl` is a real URL. If `config.js` is missing nothing breaks.
- `css/pages.css` (owned by the designer) holds the styles for the new pages (`.page`, `.prose`, `.page__*`). Load order on inner pages: tokens, base, nav, footer, motion, pages.
- `.skip-link` (defined in `css/base.css`) is the first element in `<body>` on every page and points to `#main`.
- Order draft: `localStorage` key `jahiz_order_draft` only (inside try/catch). Order URL params: `order.html?plan=basic|advanced|pro` and `&care=1`. Prices live in one JS object `PRICES` in `js/order.js` (99 / 199 / 349 / care 39) and must match the packages above.
- Text-safe tokens: `--accent-text` and `--ok-text` are the AA-safe variants for small text on paper; use `--accent` / `--ok` only on ink or for non-text shapes.
- Server: `PORT` env var (default 5320), clean URLs for terms/privacy/maintenance/thanks/order, `nosniff`, dotfiles blocked.