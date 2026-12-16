# USDF PTS round 3: profile header highlight, phone header, Service time and Reach out modals, click-to-keep tooltips, loading indicator, office cards, date picker, dropdown lists, Work Tracker log, FEATs list corners

## Files

```
static/css/pts-profile-header.css          drop-in replacement (live file + additions)
static/js/pts-profile-header.js            drop-in replacement (live file + additions)
patches/pts-profile-header.css.diff        the CSS change as a unified diff (pure append)
patches/pts-profile-header.js.diff         the JS change as a unified diff (pure append)
static/js/cleanup.js                       drop-in replacement (live file + items 4 and 7)
patches/cleanup.js.diff                    items 4 and 7 as a unified diff (item 4 is a small edit, item 7 an append)
static/css/cleanup.css                     drop-in replacement (live file + items 5 to 10 at the end)
patches/cleanup.css.diff                   items 5 to 10 as a unified diff (pure append)
docs/screenshots/                          before/after images used below
previous/                                  the earlier proposals (round 1 and round 2)
```

---

## Changes

All screenshots use the saved profile of `s_id=858` (Controllable.), the
default "warm" theme and Christmas mode on, at 1400×900 (phones: 390×844).
Corner close-ups are zoomed 4× with Christmas mode off, because the ribbons
cover the corners. The only difference between BEFORE and AFTER is the
files above.

### 1. Header highlight stays inside the card

![Header highlight before and after](docs/screenshots/header-highlight.png)

The 3px gold-to-teal bar on top of the header is an absolutely placed
`::before` with `width:100%` and `border-radius:12px 12px 0 0`. On a 3px-tall
element that radius is squashed to almost nothing, so the bar's ends are nearly
square and stick out past the card's rounded corners.

It is now painted as part of the card's background, the same way as the round 2
OCS History band: the card's rounded corners clip it, so it stays inside the
card, and its lower edge stays a straight line from end to end. Same colours,
same height.

<details>
<summary>Full header, before and after</summary>

![Full header before and after](docs/screenshots/header-full.png)

</details>

<details>
<summary>Code</summary>

```css
/* 1. The 3px bar was an absolutely placed ::before with nearly square ends,
   so its corners stuck out past the card's 12px rounded corners. It is now
   painted as part of the card background: the card's rounded corners clip it,
   and its lower edge stays a straight line from end to end. */
#pts-profile > .pf-hero.ph-ready::before{content:none!important}
/* Extra .ph-ready: the base rule above is html.pts-beta #pts-profile > .pf-hero.ph-ready with !important. */
html.pts-beta #pts-profile > .pf-hero.ph-ready.ph-ready{
  border-top-color:transparent!important;
  background:
    linear-gradient(90deg,var(--ph-gold),var(--ph-link)) top / 100% 3px no-repeat border-box,
    var(--ph-surface)!important;
}
```

</details>

### 2. Phone: the HCC line no longer breaks into single letters

![Phone header before and after](docs/screenshots/header-phone-hcc.png)

Below 515px the header turns `.pf-id` into `display:contents`, so its children
become grid items. `keepDistinction()` puts `#pts-hcc-row` inside `.pf-id`, and
with no grid position it lands in the 86px avatar column: "Member of the
official Habbo Community Council" wraps a couple of letters per line. It now
spans the full width of the card under the avatar.

<details>
<summary>Code</summary>

```css
/* 2. Below 515px .pf-id is display:contents, so #pts-hcc-row became a grid
   item in the 86px avatar column and its text broke into one-letter lines. */
@container ptsheader (max-width:515px){
  #pts-profile .ph-ready .pf-id > .pts-hcc-row{grid-column:1/-1;margin-top:6px}
}
```

</details>

### 3. Service time and Reach out modals in the header style

![Service time modal before and after](docs/screenshots/service-time.png)

![Reach out modal before and after](docs/screenshots/reach-out.png)

Both modals used the plain Bootstrap table look. They now use the header's
colours, type and labels, and they follow every theme:

![Both modals in every theme](docs/screenshots/modal-themes.png)

**Service time** (`#stLogModal`, opened by the (i) next to Service time)
- Title "Service time" with a small "Service record · name" line above it.
- The long sentence in the footer becomes three boxes: service time (the same
  number as the header), off duty (days, weeks, number of logs) and
  adjustments (reset / filler days). The other numbers from the sentence stay
  in one line at the bottom.
- The table becomes a list, newest first, with short dates
  ("19 Oct 2025 → 2 Nov 2025") and the days on the right.
- Entries of 0 days or less are shown in orange with "End date is before the
  start date". This sailor has two (31 Oct → 30 Oct and 31 Oct → 29 Oct); the
  −1 one is included in the 40-day total.
- On a phone each entry wraps onto two lines. Before, the table ran off the
  screen and hid the End Date and # of Days columns.

![Service time on a phone](docs/screenshots/service-time-phone.png)

**Reach out** (`#COFModal`, opened by the Reach out button)
- Title "Availability" with "Reach out · name" above it.
- The red "All times are listed in Eastern Standard Time (EST)" line becomes a
  small "All times in EST" label under the title.
- The days are a simple list; "Flexible" is in the accent colour. Today's day
  (in US Eastern time) has a "Today" tag and a light rounded background; the
  gold marker on its left stays inside the rounded corners with a straight edge.
- "Reach out to their executive assistant" gets its own box at the bottom with
  the assistant's name and a "View profile ›" link (same link as before).

![Reach out on a phone](docs/screenshots/reach-out-phone.png)

**How it works**
- The JS reads the tables PTS already rendered. It sends no requests and
  stores nothing. The original table stays in the page (hidden), and all text
  is added with `textContent`, never as HTML.
- The new layout only shows once the JS has added `.pm-ready` to the
  `.modal-content`. If a table doesn't look as expected (different columns, or
  the footer numbers are missing), that modal is left exactly as it is today.
- It runs once on page load and again when a modal opens, in case PTS fills a
  modal later.
- Class names start with `pm-`; nothing else on the site uses that prefix.

<details>
<summary>CSS</summary>

```css
/* 3. Modals. pts-profile-header.js adds .pm-ready to the .modal-content once
   it has built the new layout; without it the original table stays visible.
   Colours are the header's own --ph-* values for each theme. */
html.pts-beta :is(#stLogModal,#COFModal){
  --ph-ink:#f3f3f6;--ph-dim:#b4bdc8;--ph-rule:#36434a;--ph-surface:#1c2129;--ph-edge:#354c49;--ph-port:#141a20;
  --ph-gold:#e8cd84;--ph-link:#72ddbc;--ph-warn:#f0a36b;
}
html.pts-beta[data-theme="warm"] :is(#stLogModal,#COFModal){
  --ph-surface:#28242f;--ph-rule:#49414e;--ph-edge:#514a51;--ph-port:#1c1a22;--ph-gold:#f0cf84;--ph-link:#83dbce;--ph-dim:#c2baca}
html.pts-beta[data-theme="dress-blues"] :is(#stLogModal,#COFModal){
  --ph-surface:#141f34;--ph-rule:#314157;--ph-edge:#40506a;--ph-port:#101a2b;--ph-dim:#b8c5d9;--ph-gold:#eed08b;--ph-link:#80dcca}
html.pts-beta[data-theme="plum"] :is(#stLogModal,#COFModal){
  --ph-surface:#2d2333;--ph-rule:#4e4254;--ph-edge:#5e4e60;--ph-port:#201925;--ph-dim:#cdbed1;--ph-gold:#f7ce82;--ph-link:#efc784}
html.pts-beta[data-theme="dress-whites"] :is(#stLogModal,#COFModal){
  --ph-surface:#fff;--ph-rule:#dce3e9;--ph-edge:#c8d5df;--ph-ink:#162c40;--ph-dim:#52677b;--ph-port:#f1f5f8;
  --ph-gold:#865b0b;--ph-link:#006c59;--ph-warn:#a4510f}

html.pts-beta #stLogModal:has(.pm-ready) .modal-dialog{max-width:620px}
html.pts-beta #COFModal:has(.pm-ready) .modal-dialog{max-width:480px}
html.pts-beta :is(#stLogModal,#COFModal) .modal-content.pm-ready{
  background:var(--ph-surface);color:var(--ph-ink);border:1px solid var(--ph-edge);border-radius:12px;
  box-shadow:0 24px 60px -20px #000a;font-family:Inter,"Segoe UI",Arial,sans-serif;overflow:hidden;
}
html.pts-beta .pm-ready .modal-header{align-items:flex-start;gap:12px;padding:22px 24px 16px;border-bottom:1px solid var(--ph-rule);background:none}
html.pts-beta .pm-ready .modal-title{font:700 22px/1.2 Inter,"Segoe UI",Arial,sans-serif;letter-spacing:-.02em;color:var(--ph-ink);margin:0}
html.pts-beta .pm-ready .btn-close{
  flex:none;width:32px;height:32px;padding:0;margin:-4px -6px 0 auto;border-radius:8px;opacity:1;
  background:none;color:var(--ph-dim);display:grid;place-items:center;filter:none;box-shadow:none;
}
html.pts-beta .pm-ready .btn-close::before{content:"\f00d";font:900 15px/1 "Font Awesome 6 Free"}
html.pts-beta .pm-ready .btn-close:hover{background:color-mix(in srgb,var(--ph-dim) 14%,transparent);color:var(--ph-ink)}
html.pts-beta .pm-ready .btn-close:focus-visible{outline:2px solid var(--ph-link);outline-offset:2px;box-shadow:none}
html.pts-beta .pm-ready .modal-body{padding:18px 24px 22px}
html.pts-beta .pm-ready .modal-body > .table-responsive,
html.pts-beta #stLogModal .pm-ready .modal-footer{display:none!important}
.pm-ready .pm-kicker{display:block;margin-bottom:5px;font:700 10.8px/1.3 Inter,"Segoe UI",Arial,sans-serif;text-transform:uppercase;letter-spacing:.105em;color:var(--ph-dim)}
.pm-ready .pm-kicker b{color:var(--ph-gold);font-weight:700}
.pm-ready .pm-caption{margin:0;font:700 10.8px/1.3 Inter,"Segoe UI",Arial,sans-serif;text-transform:uppercase;letter-spacing:.105em;color:var(--ph-dim)}

/* Service time */
.pm-ready .pm-stats{display:grid;grid-template-columns:1.25fr 1fr 1fr;margin:0 0 20px;border:1px solid var(--ph-rule);border-radius:10px;background:var(--ph-port)}
.pm-ready .pm-stat{padding:13px 16px;min-width:0}
.pm-ready .pm-stat + .pm-stat{border-left:1px solid var(--ph-rule)}
.pm-ready .pm-stat dt{font:700 10.3px/1.3 Inter,"Segoe UI",Arial,sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--ph-dim)}
.pm-ready .pm-stat dd{margin:5px 0 0;font:600 18px/1.25 Inter,"Segoe UI",Arial,sans-serif;letter-spacing:-.015em;color:var(--ph-ink);font-variant-numeric:tabular-nums}
.pm-ready .pm-stat dd small{display:block;margin-top:2px;font:500 12.5px/1.4 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-dim);letter-spacing:0}
.pm-ready .pm-stat--main dd{color:var(--ph-gold)}
.pm-ready .pm-section{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 8px}
.pm-ready .pm-section span{font-size:12.5px;color:var(--ph-dim)}
.pm-ready .pm-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--ph-rule)}
.pm-ready .pm-row{display:grid;grid-template-columns:70px minmax(0,1fr) auto;gap:14px;align-items:center;padding:11px 2px;border-bottom:1px solid var(--ph-rule)}
.pm-ready .pm-type{justify-self:start;padding:5px 7px;border-radius:5px;font:700 10.5px/1 Inter,"Segoe UI",Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;
  color:var(--ph-link);background:color-mix(in srgb,var(--ph-link) 13%,transparent)}
.pm-ready .pm-range{font:500 14.5px/1.4 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-ink);font-variant-numeric:tabular-nums}
.pm-ready .pm-range .pm-arrow{color:var(--ph-dim);margin:0 7px}
.pm-ready .pm-flag{display:block;font-size:12px;color:var(--ph-warn)}
.pm-ready .pm-days{font:600 14.5px/1.3 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-ink);text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.pm-ready .pm-days small{margin-left:3px;font-size:12.5px;font-weight:500;color:var(--ph-dim)}
.pm-ready .pm-row--flag .pm-days{color:var(--ph-warn)}
.pm-ready .pm-note{margin:16px 0 0;font:500 12.5px/1.5 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-dim)}
.pm-ready .pm-note b{font-weight:600;color:var(--ph-ink)}

/* Reach out / availability */
.pm-ready .pm-chip{display:inline-flex;align-items:center;gap:6px;margin-top:9px;padding:4px 9px;border:1px solid var(--ph-rule);border-radius:999px;
  font:600 12px/1.3 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-dim)}
.pm-ready .pm-chip i{color:var(--ph-gold);font-size:11px}
.pm-ready .pm-week{list-style:none;margin:0;padding:0}
.pm-ready .pm-day{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-top:1px solid var(--ph-rule)}
.pm-ready .pm-day:first-child,.pm-ready .pm-day.is-today,.pm-ready .pm-day.is-today + .pm-day{border-top-color:transparent}
.pm-ready .pm-day-name{display:flex;align-items:center;gap:8px;font:600 14.5px/1.3 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-ink)}
.pm-ready .pm-day-val{font:500 14px/1.3 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-ink);text-align:right}
.pm-ready .pm-day-val.is-flex{color:var(--ph-link)}
.pm-ready .pm-day-val.is-empty{color:var(--ph-dim)}
/* Today: rounded row; the gold marker is painted into its background, so the
   rounded corners clip it and its inner edge stays a straight line. */
.pm-ready .pm-day.is-today{border-radius:8px;
  background:linear-gradient(var(--ph-gold),var(--ph-gold)) left / 3px 100% no-repeat border-box,
    color-mix(in srgb,var(--ph-gold) 10%,transparent)}
.pm-ready .pm-today{padding:3px 6px;border-radius:4px;border:1px solid color-mix(in srgb,var(--ph-gold) 45%,transparent);
  font:700 9.8px/1 Inter,"Segoe UI",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ph-gold)}
.pm-ready .pm-ea{display:flex;align-items:center;gap:12px;margin-top:16px;padding:13px 14px;border:1px solid var(--ph-rule);border-radius:10px;background:var(--ph-port)}
.pm-ready .pm-ea-icon{flex:none;width:36px;height:36px;border-radius:8px;display:grid;place-items:center;color:var(--ph-gold);background:color-mix(in srgb,var(--ph-gold) 12%,transparent)}
.pm-ready .pm-ea-text{flex:1;min-width:0}
.pm-ready .pm-ea-text .pm-caption{display:block;font:500 12.5px/1.4 Inter,"Segoe UI",Arial,sans-serif;text-transform:none;letter-spacing:0}
.pm-ready .pm-ea-text b{display:block;margin-top:2px;font:600 15px/1.35 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-ink);overflow-wrap:anywhere}
.pm-ready .pm-ea a{flex:none;display:inline-flex;align-items:center;gap:7px;padding:9px 0 9px 8px;font:600 13px/1 Inter,"Segoe UI",Arial,sans-serif;color:var(--ph-link);text-decoration:none}
.pm-ready .pm-ea a::after{content:"";width:6px;height:6px;border-top:1.5px solid currentColor;border-right:1.5px solid currentColor;transform:rotate(45deg)}
.pm-ready .pm-ea a:hover{text-decoration:underline;text-underline-offset:3px}
.pm-ready .pm-ea a:focus-visible{outline:2px solid var(--ph-link);outline-offset:2px;border-radius:4px}

@media (max-width:575.98px){
  html.pts-beta :is(#stLogModal,#COFModal):has(.pm-ready) .modal-dialog{margin:12px}
  html.pts-beta .pm-ready .modal-header{padding:18px 18px 14px}
  html.pts-beta .pm-ready .modal-title{font-size:20px}
  html.pts-beta .pm-ready .modal-body{padding:16px 18px 18px}
  .pm-ready .pm-stats{grid-template-columns:1fr 1fr}
  .pm-ready .pm-stat--main{grid-column:1/-1;border-bottom:1px solid var(--ph-rule)}
  .pm-ready .pm-stat--main + .pm-stat{border-left:0}
  .pm-ready .pm-row{grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}
  .pm-ready .pm-type{grid-area:1/1}
  .pm-ready .pm-days{grid-area:1/2}
  .pm-ready .pm-range{grid-column:1/-1;font-size:14px}
}
```

</details>

<details>
<summary>JS</summary>

```js
/* Round 3 (proposal 2026-12-16): Service time and Reach out modals in the header style.
   Reads the tables PTS already rendered; the originals stay in the page (hidden by CSS once
   .pm-ready is set). No requests or storage. If a table does not look as expected, the modal
   is left as it is. */
(function () {
  'use strict';
  const clean = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const shortDate = s => {
    const m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})$/.exec(s);
    return m ? `${+m[1]} ${m[2].slice(0, 3)} ${m[3]}` : s;
  };
  const int = s => { const n = parseInt(String(s).replace(/[^\d-]/g, ''), 10); return Number.isFinite(n) ? n : null; };
  const fmt = n => n.toLocaleString('en-US');
  const sailorName = () => clean(document.querySelector('#pts-profile .pf-name'));

  function heading(content, kicker, title) {
    const t = content.querySelector('.modal-title');
    if (!t) return null;
    const wrap = make('div', 'pm-head');
    const k = make('span', 'pm-kicker', kicker);
    const name = sailorName();
    if (name) { k.append(' · '); k.append(make('b', '', name)); }
    t.before(wrap);
    wrap.append(k, t);
    t.textContent = title;
    return wrap;
  }

  function stat(cls, label, value, sub) {
    const d = make('div', 'pm-stat' + (cls ? ' ' + cls : ''));
    const dd = make('dd', '', value);
    if (sub) dd.append(make('small', '', sub));
    d.append(make('dt', '', label), dd);
    return d;
  }

  function serviceTime(content) {
    const rows = [...content.querySelectorAll('.modal-body tbody tr')].map(r => [...r.cells].map(clean));
    const bold = [...content.querySelectorAll('.modal-footer b')].map(b => int(clean(b)));
    if (!rows.every(r => r.length === 4) || bold.length < 4 || bold.some(n => n === null)) return false;
    const [off, before, reset, filler] = bold;
    const weeks = (clean(content.querySelector('.modal-footer')).match(/\((\d+) weeks?\)/) || [])[1];
    const fact = document.querySelector('#pts-profile .ph-service');
    const heroSub = (clean(fact?.querySelector('.pf-fact-sub')).match(/[\d,]+\s*days?/) || [])[0];
    const heroVal = clean(fact?.querySelector('.pf-fact-val'));

    heading(content, 'Service record', 'Service time');
    const body = content.querySelector('.modal-body');
    const stats = make('dl', 'pm-stats');
    stats.append(
      stat('pm-stat--main', 'Service time', heroSub || fmt(before - off - reset + filler) + ' days', heroVal),
      stat('', 'Off duty', fmt(off) + ' days', `${weeks || Math.round(off / 7)} weeks · ${rows.length} ${rows.length === 1 ? 'log' : 'logs'}`),
      stat('', 'Adjustments', `${reset ? '−' + reset : 0} / ${filler ? '+' + filler : 0}`, 'reset / filler days'));

    const section = make('div', 'pm-section');
    section.append(make('h5', 'pm-caption', 'Leave & absence logs'), make('span', '', rows.length ? 'Newest first' : 'None'));
    const list = make('ul', 'pm-list');
    rows.slice().reverse().forEach(([type, start, end, days]) => {
      const n = int(days);
      const li = make('li', 'pm-row' + (n !== null && n <= 0 ? ' pm-row--flag' : ''));
      const range = make('span', 'pm-range', shortDate(start));
      range.append(make('span', 'pm-arrow', '→'), shortDate(end));
      if (n !== null && n <= 0) range.append(make('span', 'pm-flag', 'End date is before the start date'));
      const d = make('span', 'pm-days', n === null ? days : (n < 0 ? '−' + Math.abs(n) : String(n)));
      if (n !== null) d.append(make('small', '', Math.abs(n) === 1 ? 'day' : 'days'));
      li.append(make('span', 'pm-type', type), range, d);
      list.append(li);
    });

    const note = make('p', 'pm-note');
    note.append(make('b', '', fmt(before) + ' days'), ' before leave, discharges or R2 · ',
      make('b', '', String(off)), ' days off duty · reset removed ', make('b', '', String(reset)),
      ' · filler added ', make('b', '', String(filler)));
    body.append(stats, section, list, note);
    return true;
  }

  function availability(content) {
    const rows = [...content.querySelectorAll('.modal-body tbody tr')];
    const days = rows.filter(r => r.cells.length === 2).map(r => [...r.cells].map(clean));
    if (!days.length) return false;
    const ea = rows.find(r => r.cells.length === 1)?.querySelector('a[href]');
    const zone = (clean(content.querySelector('.modal-body .form-text')).match(/\(([A-Z]{2,5})\)/) || [])[1];

    const head = heading(content, 'Reach out', 'Availability');
    if (head && zone) {
      const chip = make('span', 'pm-chip');
      chip.append(make('i', 'fa-regular fa-clock'), `All times in ${zone}`);
      head.append(chip);
    }
    let today = '';
    try { today = new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }); } catch (e) { /* old browser */ }
    const week = make('ul', 'pm-week');
    days.forEach(([day, value]) => {
      const li = make('li', 'pm-day' + (day === today ? ' is-today' : ''));
      const name = make('span', 'pm-day-name', day);
      if (day === today) name.append(make('span', 'pm-today', 'Today'));
      const v = make('span', 'pm-day-val', value || 'Not set');
      if (/flexible/i.test(value)) v.classList.add('is-flex');
      if (!value) v.classList.add('is-empty');
      li.append(name, v);
      week.append(li);
    });
    const body = content.querySelector('.modal-body');
    body.append(week);
    if (ea) {
      const box = make('div', 'pm-ea');
      const icon = make('span', 'pm-ea-icon');
      icon.append(make('i', 'fa-solid fa-user-tie'));
      const text = make('span', 'pm-ea-text');
      text.append(make('span', 'pm-caption', 'Reach out to their executive assistant'), make('b', '', clean(ea)));
      const link = make('a', '', 'View profile');
      link.href = ea.href;
      box.append(icon, text, link);
      body.append(box);
    }
    return true;
  }

  function enhance() {
    if (!document.querySelector('html.pts-beta #pts-profile')) return;
    for (const [id, build] of [['stLogModal', serviceTime], ['COFModal', availability]]) {
      const content = document.querySelector(`#${id} > .modal-dialog > .modal-content`);
      if (!content || content.dataset.pmTried) continue;
      content.dataset.pmTried = '1';
      try { if (build(content)) content.classList.add('pm-ready'); }
      catch (e) { if (window.console) console.warn('pts-profile-header: modal left as is', e); }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, { once: true });
  else enhance();
  // In case PTS fills a modal later: try again when one opens.
  document.addEventListener('show.bs.modal', e => {
    const c = e.target?.querySelector?.(':scope > .modal-dialog > .modal-content');
    if (c && !c.classList.contains('pm-ready')) { delete c.dataset.pmTried; enhance(); }
  });
})();
```

</details>

### 4. Click a ribbon to keep its tooltip open

![Pinned tooltip before and after](docs/screenshots/pinned-tooltip.png)

Hovering a medal ribbon shows its tooltip, but it closes as soon as the mouse
moves, so the description can't be selected or copied. Clicking a ribbon only
gave it a focus outline. The tooltip code in `cleanup.js` already had a
"pinned" state, but only touch taps used it.

Hovering works exactly as before: the tooltip shows while you hover and closes
when you move off it or onto another ribbon. The tooltip looks the same. What's new:
- **Click** a ribbon (or coin, service stripe, profile tag or insignia; anything
  with these tooltips) and its tooltip stays open. Moving the mouse away, or
  over other ribbons, doesn't close or change it.
- The text can be **selected and copied**, and the "Awarded by" name link in
  the tooltip can be clicked.
- It closes when you **click anywhere outside it** or press **Escape**.
- Clicking **another ribbon** keeps that one open instead. Clicking the **same
  ribbon** again turns it back into a normal hover tooltip.
- **Keyboard:** Enter or Space on a focused ribbon keeps it open; Escape closes it.
- **Touch** works as before: tap to open, tap outside to close.
- A tooltip kept open follows its ribbon when the page scrolls.

The chart tooltips on the Statistics page use separate code and are unchanged.

<details>
<summary>JS (diff of the tooltip block in cleanup.js)</summary>

```diff
diff --git a/static/js/cleanup.js b/static/js/cleanup.js
index 1a2a368..30ab8c1 100644
--- a/static/js/cleanup.js
+++ b/static/js/cleanup.js
@@ -5788,6 +5788,8 @@
       window.addEventListener("scroll", function () {
         /* Keep a focus tip open when the browser scrolls the host into view. */
         if (!tipPinned && tipOwner && document.activeElement !== tipOwner) hide();
+        /* Pinned (clicked) tips stay open and follow their icon. */
+        if (tipPinned && tipOwner) position(null, tipOwner);
       }, true);
     }
     return tipEl;
@@ -5838,6 +5840,13 @@
     hide();
   }
 
+  /* Click / tap / Enter: keep the tip open until a click outside it (or Escape),
+     so its text can be selected and copied and its links clicked. */
+  function pin(owner, ev, html) {
+    tipPinned = true;
+    show(owner, ev, html);
+  }
+
   function disarmNativeTip(el) {
     if (el.getAttribute("title") && !el.getAttribute("data-pd-orig-title")) {
       el.setAttribute("data-pd-orig-title", el.getAttribute("title"));
@@ -5879,11 +5888,11 @@
     function html() { return tipHTML(el, info); }
     el.addEventListener("pointerenter", function (e) {
       if (e.pointerType === "touch") return;
-      tipPinned = false;
+      if (tipPinned) return; /* a clicked tip stays until a click outside it */
       show(el, e, html());
     });
     el.addEventListener("pointermove", function (e) {
-      if (e.pointerType === "touch") return;
+      if (e.pointerType === "touch" || tipPinned) return;
       if (tipOwner === el && tipEl && !tipEl.hidden) position(e, el);
     });
     el.addEventListener("pointerleave", function (e) {
@@ -5893,6 +5902,7 @@
       hide();
     });
     el.addEventListener("focus", function (e) {
+      if (tipPinned && tipOwner === el) return;
       tipPinned = false;
       show(el, e, html());
     });
@@ -5900,17 +5910,33 @@
       if (!tipPinned && tipOwner === el) hide();
     });
     el.addEventListener("pointerup", function (e) {
+      if (e.pointerType === "mouse") {
+        /* Mouse click pins the tip; clicking the same icon again unpins it
+           (it then behaves like a hover tip again). Links still navigate. */
+        if (e.button !== 0) return;
+        if (tipPinned && tipOwner === el) {
+          tipPinned = false;
+          return;
+        }
+        pin(el, e, html());
+        return;
+      }
       if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
       e.preventDefault();
       e.stopPropagation();
       if (tipPinned && tipOwner === el) { unpin(); return; }
-      tipPinned = true;
-      show(el, e, html());
+      pin(el, e, html());
     });
     el.addEventListener("keydown", function (e) {
       if (e.key === "Escape" && tipOwner === el) {
         unpin();
         el.blur();
+        return;
+      }
+      if ((e.key === "Enter" || e.key === " ") && !(el.closest && el.closest("a[href], button"))) {
+        e.preventDefault();
+        if (tipPinned && tipOwner === el) unpin();
+        else pin(el, null, html());
       }
     });
   }
```

</details>

### 5. A loading indicator that actually turns

![Loading indicator before and after](docs/screenshots/loading.png)

![The new loader turning](docs/screenshots/loading.gif)

Every `loadData()` on the site (profile FEATs and Historical data tabs, Work
Tracker tables and popups) shows this while it waits:

```html
<div class="text-center"><i class="fa-solid text-secondary fa-spinner me-1"></i> loading...</div>
```

The icon has no `fa-spin`, so it never turned, and it sat on one cramped line.
It is now a thin ring in the theme's accent colour that turns, with "Loading"
under it, centred in the space the table will fill.

- **CSS only**, added at the end of `cleanup.css`. The PHP / loadData markup
  stays exactly as it is, and other spinners on the site aren't affected (it
  only matches that exact markup).
- Follows every theme; slows down for people with "reduce motion" turned on.
- The IRDT tab in `cleanup.js` uses the same markup, so it gets it too.

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --------------------------------------------------------------------------
   Round 3 (proposal 2026-12-16): loading indicator
   The site's loadData() (profile FEATs / Historical data, Work Tracker
   tables and popups) writes
     <div class="text-center"><i class="fa-solid text-secondary fa-spinner me-1"></i> loading...</div>
   The icon has no fa-spin, so it never turned. It is now a thin ring in the
   theme accent that turns, with "Loading" under it. CSS only; the markup is
   unchanged and other spinners on the site are not affected.
   -------------------------------------------------------------------------- */
html.pts-beta .text-center:has(> i.fa-spinner.text-secondary:first-child) {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 140px;
  padding: 24px 0;
  font-size: 0; /* hides the lowercase "loading..." text node; ::after shows "Loading" */
}
html.pts-beta .text-center:has(> i.fa-spinner.text-secondary:first-child)::after {
  content: "Loading";
  font: 500 13px/1.2 Inter, "Segoe UI", Arial, sans-serif;
  letter-spacing: 0.02em;
  color: var(--ui-text-muted);
}
html.pts-beta .text-center > i.fa-spinner.text-secondary:first-child {
  display: block;
  width: 30px;
  height: 30px;
  margin: 0 !important;
  font-size: 0;
  border-radius: 50%;
  border: 3px solid color-mix(in srgb, var(--ui-accent) 20%, transparent);
  border-top-color: var(--ui-accent);
  animation: pts-load-spin 0.75s linear infinite;
}
html.pts-beta .text-center > i.fa-spinner.text-secondary:first-child::before {
  content: none;
}
@keyframes pts-load-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  html.pts-beta .text-center > i.fa-spinner.text-secondary:first-child {
    animation-duration: 2.4s;
  }
}
```

</details>

Items 6 to 10 are on other pages (office page, Transfer, Work Tracker log and
the profile's FEATs card), with Christmas mode off, in warm and dress-whites.

### 6. Office cards look like the main page cards

![Office cards before and after](docs/screenshots/office-cards.png)

The position cards on an office page (`index.php?office=NSC&page=office`)
still had the old square photo boxes. They now match the roster cards on the
main page:

- The photo is a round avatar (head and shoulders), like on the main page.
- The member's **name comes first, in gold**, with the rank smaller under it.
- The position code (SECDEF, CCO …) is a small gold label above the title.
- Same card colours, border and 10px corners as the main page cards; the
  border picks up a little gold on hover.
- The same `.id-badge` card is used on the Offices, Branch Councils and
  Command pages, so they change too.
- CSS only; the PHP markup is unchanged (the name/rank order is swapped with
  CSS only).

<details>
<summary>Dress-whites and phone</summary>

![Office cards in dress-whites](docs/screenshots/office-cards-dress-whites.png)

![Office cards on a phone](docs/screenshots/office-cards-phone.png)

</details>

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --- A. Office / council position cards, like the main page roster cards --- */
html.pts-beta .id-member-col{margin-bottom:1.25rem}
html.pts-beta .id-member-col .id-badge.id-badge{
  display:flex;flex-direction:column;flex-wrap:nowrap;height:100%;padding:0;
  background:var(--ui-bg-card)!important;border:1px solid var(--ui-line-strong);
  border-radius:10px;box-shadow:none!important;overflow:hidden;text-align:left;
}
html.pts-beta .id-member-col .id-badge.id-badge > div{flex:none;padding:0;margin:0}
html.pts-beta .id-member-col .id-badge .id-body.id-body{
  padding:14px 16px 12px;margin:0;border-bottom:1px solid var(--ui-line);
}
html.pts-beta .id-member-col .id-badge .id-body h5{
  margin:0 0 4px;font:650 11px/1.3 Inter,Arial,sans-serif;letter-spacing:.08em;
  text-transform:uppercase;color:var(--ui-gold);
}
html.pts-beta .id-member-col .id-badge .id-body h3{
  margin:0;font:700 15.5px/1.3 Inter,Arial,sans-serif;letter-spacing:-.2px;color:var(--ui-text-strong);
}
html.pts-beta .id-member-col .id-badge .id-member-info.id-member-info{
  flex:1 0 auto;display:flex;align-items:center;gap:13px;padding:13px 16px 14px;
  background:color-mix(in srgb,var(--ui-bg) 40%,var(--ui-bg-card));
}
html.pts-beta .id-member-col .id-badge .id-member-info .id-img{
  flex:0 0 62px;width:62px;height:62px;margin:0;padding:0;border-radius:50%;
  background:var(--ui-bg-raised);border:1px solid var(--ui-line-strong);box-shadow:none;
  display:block;position:relative;overflow:hidden;
}
html.pts-beta .id-member-col .id-badge .id-member-info .id-img > a{display:block;height:100%}
html.pts-beta .id-member-col .id-badge .id-member-info .id-img img{
  position:absolute;left:50%;top:-9px;width:64px;min-width:0;max-width:none;height:auto;
  margin:0;transform:translateX(-50%);opacity:1;
}
html.pts-beta .id-member-col .id-badge .id-member-info .id-img i{font-size:30px;padding:0;line-height:60px;display:block;text-align:center}
html.pts-beta .id-member-col .id-badge .id-member-info > span:last-child{
  display:flex;flex-direction:column-reverse;gap:3px;min-width:0;
}
html.pts-beta .id-member-col .id-badge .id-member-info h6{
  margin:0;font:400 12.5px/1.35 Inter,Arial,sans-serif;letter-spacing:-.1px;color:var(--ui-text-muted);
}
html.pts-beta .id-member-col .id-badge .id-member-info strong,
html.pts-beta .id-member-col .id-badge .id-member-info strong a{
  font:700 16px/1.25 Inter,Arial,sans-serif;letter-spacing:-.25px;color:var(--ui-gold);text-decoration:none;
}
html.pts-beta .id-member-col .id-badge .id-member-info strong a:hover{text-decoration:underline;text-underline-offset:2px}
html.pts-beta .id-member-col .id-badge:hover{border-color:color-mix(in srgb,var(--ui-gold) 45%,var(--ui-line-strong))}
```

</details>

### 7. A modern date picker that's easier to use (everywhere)

![Date picker before and after](docs/screenshots/datepicker.png)

Every date field on the site (Transfer, Reinstate, Position Records, action
forms …) uses the same picker: `usdf-min.js` starts it on every
`.input-group-date input`. So this one change updates all of them.

- Clean arrow icons instead of « »; the month title is on the left with a ˅.
- **Faster to get to an old date:** tap "December 2026 ˅" for a month grid,
  tap again for a year grid. Picking an account creation date in 2019 takes
  three taps instead of dozens of arrow clicks.
- **Today** is marked in gold and there is a **Today** button next to
  **Clear**.
- The picked date is filled with the theme's button colour; days from the
  next and previous month are faded.
- Bigger day buttons on phones.
- In dress-whites the old picker was dark grey with grey text and hard to
  read; it now follows the theme.
- Typing the date in the field still works as before.

The look is CSS. The Today button and today marker are picker options, so a
few lines in `cleanup.js` turn them on (`setOptions`, the picker's own API)
before the picker opens. No other picker behaviour changes.

<details>
<summary>Dress-whites and phone</summary>

![Date picker in dress-whites](docs/screenshots/datepicker-dress-whites.png)

![Date picker on a phone](docs/screenshots/datepicker-phone.png)

</details>

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --- D. Date picker (every page that uses it) --- */
html.pts-beta .datepicker-dropdown{padding-top:6px}
html.pts-beta .datepicker .datepicker-picker{
  width:296px;padding:12px;border-radius:12px;background:var(--ui-bg-raised);color:var(--ui-text);
  border:1px solid var(--ui-line-strong);box-shadow:0 16px 40px rgba(0,0,0,.38);
  font-family:Inter,Arial,sans-serif;
}
html.pts-beta[data-theme="dress-whites"] .datepicker .datepicker-picker{box-shadow:0 16px 40px rgba(40,32,20,.16)}
html.pts-beta .datepicker .datepicker-header .datepicker-controls{display:flex;align-items:center;gap:6px;padding:0 0 10px}
html.pts-beta .datepicker .datepicker-controls .btn{
  height:34px;border:0;border-radius:8px;background:transparent;color:var(--ui-text);
  font:600 14px/1 Inter,Arial,sans-serif;box-shadow:none;
}
html.pts-beta .datepicker .datepicker-header .view-switch{
  order:-1;flex:1;justify-content:flex-start;text-align:left;padding:0 10px;display:flex;align-items:center;gap:7px;
  color:var(--ui-text-strong);font-size:15px;letter-spacing:-.2px;
}
html.pts-beta .datepicker .datepicker-header .view-switch::after{
  content:"";width:7px;height:7px;margin-top:-4px;border:solid var(--ui-text-muted);border-width:0 2px 2px 0;transform:rotate(45deg);
}
html.pts-beta .datepicker .datepicker-header .view-switch:disabled::after{content:none}
html.pts-beta .datepicker .datepicker-header :is(.prev-btn,.next-btn){
  flex:0 0 34px;width:34px;padding:0;font-size:0;position:relative;color:var(--ui-text-muted);
}
html.pts-beta .datepicker .datepicker-header :is(.prev-btn,.next-btn)::before{
  content:"";position:absolute;inset:0;margin:auto;width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;
}
html.pts-beta .datepicker .datepicker-header .prev-btn::before{transform:translateX(2px) rotate(135deg)}
html.pts-beta .datepicker .datepicker-header .next-btn::before{transform:translateX(-2px) rotate(-45deg)}
html.pts-beta .datepicker .datepicker-picker .datepicker-controls .btn:is(:focus,:active,.active):not(:hover){background:transparent!important;color:var(--ui-text-strong);box-shadow:none}
html.pts-beta .datepicker .datepicker-picker .datepicker-footer .btn:is(:focus,:active):not(:hover){border-color:var(--ui-line-strong)}
html.pts-beta .datepicker .datepicker-picker .datepicker-footer .today-btn:is(:focus,:active):not(:hover){background:var(--ui-accent-dim)!important;border-color:transparent;color:var(--ui-accent)}
html.pts-beta .datepicker .datepicker-picker .datepicker-controls .btn:focus-visible{outline:2px solid var(--ui-focus);outline-offset:1px}
html.pts-beta .datepicker .datepicker-picker .datepicker-controls .btn:hover:not(:disabled){background:var(--ui-accent-dim)!important;color:var(--ui-text-strong)}
html.pts-beta .datepicker .datepicker-controls .btn:disabled{opacity:.3}
html.pts-beta .datepicker .days-of-week{margin-bottom:2px}
html.pts-beta .datepicker .dow{height:28px;font:650 10.5px/28px Inter,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--ui-text-muted)}
html.pts-beta .datepicker .datepicker-view{width:100%}
html.pts-beta .datepicker .datepicker-grid{width:100%;gap:2px 0}
html.pts-beta .datepicker .datepicker-cell{
  height:36px;line-height:36px;border-radius:8px;font:500 13.5px/36px Inter,Arial,sans-serif;color:var(--ui-text);
  font-variant-numeric:tabular-nums;
}
html.pts-beta .datepicker .datepicker-view .days .datepicker-cell{flex-basis:calc(100% / 7)}
html.pts-beta .datepicker .datepicker-view .months .datepicker-cell,
html.pts-beta .datepicker .datepicker-view .years .datepicker-cell,
html.pts-beta .datepicker .datepicker-view .decades .datepicker-cell{height:52px;line-height:52px}
html.pts-beta .datepicker .datepicker-cell:not(.disabled):hover{background:var(--ui-accent-dim);color:var(--ui-text-strong)}
html.pts-beta .datepicker .datepicker-cell.focused:not(.selected){background:transparent;box-shadow:inset 0 0 0 1.5px var(--ui-line-strong);color:var(--ui-text-strong)}
html.pts-beta .datepicker .datepicker-cell:is(.prev,.next):not(.selected){color:var(--ui-text-muted);opacity:.5}
html.pts-beta .datepicker .datepicker-cell.today:not(.selected){background:transparent;color:var(--ui-gold);font-weight:700;position:relative}
html.pts-beta .datepicker .datepicker-cell.today:not(.selected)::after{content:"";position:absolute;left:50%;bottom:5px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--ui-gold)}
html.pts-beta .datepicker .datepicker-cell.selected,
html.pts-beta .datepicker .datepicker-cell.selected:hover{background:var(--ui-btn-bg);color:var(--ui-btn-text);font-weight:700}
html.pts-beta .datepicker .datepicker-cell.disabled{color:var(--ui-text-muted);opacity:.3;cursor:not-allowed}
html.pts-beta .datepicker .datepicker-footer{margin-top:10px;padding-top:10px;border-top:1px solid var(--ui-line);background:transparent;box-shadow:none}
html.pts-beta .datepicker .datepicker-footer .datepicker-controls{display:flex;gap:8px;padding:0}
html.pts-beta .datepicker .datepicker-footer .btn{flex:1;height:34px;font-size:13px;border:1px solid var(--ui-line-strong);margin:0}
html.pts-beta .datepicker .datepicker-footer .today-btn{background:var(--ui-accent-dim);border-color:transparent;color:var(--ui-accent)}
html.pts-beta .datepicker .datepicker-footer .clear-btn{color:var(--ui-text-muted)}
@media (pointer:coarse){
  html.pts-beta .datepicker .datepicker-picker{width:min(320px,calc(100vw - 24px))}
  html.pts-beta .datepicker .datepicker-cell{height:40px;line-height:40px}
  html.pts-beta .datepicker .datepicker-controls .btn{height:40px}
  html.pts-beta .datepicker .datepicker-header :is(.prev-btn,.next-btn){flex-basis:40px;width:40px}
}
```

</details>

<details>
<summary>JS (end of cleanup.js)</summary>

```js
/* Date picker: show a Today button and mark today's date. Every date field
   (.input-group-date input) uses the same picker, so this covers all of them. */
(function () {
  "use strict";
  var OPTS = { todayBtn: true, todayBtnMode: 1, todayHighlight: true };
  function apply(input) {
    var dp = input && input.datepicker;
    if (!dp || input.hasAttribute("data-pts-dp") || !document.documentElement.classList.contains("pts-beta")) return;
    input.setAttribute("data-pts-dp", "1");
    try { dp.setOptions(OPTS); } catch (e) { /* older picker: keep its defaults */ }
  }
  function all() {
    var inputs = document.querySelectorAll(".input-group-date input");
    for (var i = 0; i < inputs.length; i++) apply(inputs[i]);
  }
  document.addEventListener("focusin", function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest(".input-group-date")) apply(t);
  }, true);
  if (document.readyState === "complete") all();
  else window.addEventListener("load", all);
})();
```

</details>

### 8. Dropdown lists match the theme (profile FEATs Conducted and forms)

![FEATs Conducted dropdown before and after](docs/screenshots/dropdown-feats-conducted.png)

The closed dropdowns on the profile's **FEATs Conducted** and **IRDT
Conducted** tabs (Type, Year, Sort) were already styled, but the list that
opens was still the browser's default (a plain white or grey system list).
The same goes for the dropdowns in forms, such as Expected Rank on the
Transfer page.

- The open list uses the theme colours, rounded corners, a hover highlight,
  and the chosen option in the accent colour with a ✓.
- Long options (rank names) wrap instead of being cut off.
- The list stays on screen: near the right or bottom edge it opens the other
  way.
- **Chrome and Edge** (version 135 and up) only. Firefox and Safari can't
  style this list yet, so they keep their normal list; nothing breaks there.
  The `@supports` check makes sure of that.
- CSS only. It covers `select.form-select` and the profile FEAT filters.

<details>
<summary>Dress-whites, phone and form dropdowns</summary>

![FEATs Conducted dropdowns in dress-whites and on a phone](docs/screenshots/dropdown-feats-conducted-more.png)

![Form dropdown](docs/screenshots/dropdown-forms.png)

</details>

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --- C. Open dropdown lists (Chrome/Edge 135+; other browsers keep their own list) --- */
@supports (appearance: base-select) {
  html.pts-beta :is(select.form-select, #featData .ptx-select select):not([multiple]):not([size]),
  html.pts-beta :is(select.form-select, #featData .ptx-select select)::picker(select){appearance:base-select}
  html.pts-beta :is(select.form-select, #featData .ptx-select select)::picker-icon{display:none}
  html.pts-beta :is(select.form-select, #featData .ptx-select select)::picker(select){
    margin-block:6px;padding:5px;max-height:min(340px,55vh);min-width:anchor-size(width);width:max-content;max-width:min(420px,calc(100vw - 24px));position-try-fallbacks:flip-inline,flip-block,flip-block flip-inline;overflow-y:auto;overscroll-behavior:contain;
    background:var(--ui-bg-raised);color:var(--ui-text);border:1px solid var(--ui-line-strong);
    border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.35);scrollbar-width:thin;
  }
  html.pts-beta[data-theme="dress-whites"] :is(select.form-select, #featData .ptx-select select)::picker(select){box-shadow:0 14px 34px rgba(40,32,20,.16)}
  html.pts-beta :is(select.form-select, #featData .ptx-select select) option{
    display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:7px;
    font:400 13.5px/1.35 Inter,Arial,sans-serif;color:var(--ui-text);background:transparent;white-space:normal;
  }
  html.pts-beta :is(select.form-select, #featData .ptx-select select) option::checkmark{order:1;margin-left:auto;color:var(--ui-accent);font-weight:700}
  html.pts-beta :is(select.form-select, #featData .ptx-select select) option:is(:hover,:focus-visible){background:var(--ui-accent-dim);color:var(--ui-text-strong);outline:0}
  html.pts-beta :is(select.form-select, #featData .ptx-select select) option:checked{color:var(--ui-accent);font-weight:600}
  html.pts-beta :is(select.form-select, #featData .ptx-select select) option:disabled{color:var(--ui-text-muted);opacity:.6}
  html.pts-beta :is(select.form-select, #featData .ptx-select select) optgroup{font:650 10.5px/1.6 Inter,Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--ui-text-muted);padding:6px 4px 2px}
}
```

</details>

### 9. Work Tracker log styled like the profile lists

![Work Tracker log before and after](docs/screenshots/wt-log.png)

The log table (`page=work-tracker&mode=sow&tracker=user_records`) used the old
dark table with a black Points column. It now looks like the FEATs &
trainings list on the profile:

- A rounded card with small uppercase column headings.
- Thin lines between rows and a hover highlight; the black Points column is gone.
- The date fits on one line; the time stays under it.
- Category colours (HQ, OJFD …) and status colours are unchanged.
- Same colours as the profile lists in every theme.
- Dress-whites: the "Tracking Log" heading was white on the light page and
  the names a pale teal; both are now readable.
- CSS only.

<details>
<summary>Dress-whites and phone</summary>

![Work Tracker log in dress-whites](docs/screenshots/wt-log-dress-whites.png)

![Work Tracker log on a phone](docs/screenshots/wt-log-phone.png)

</details>

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --- B. Work Tracker log table, like the profile lists --- */
html.pts-beta .user-table{
  --wl-base:#231f29;--wl-head:#302b36;--wl-hover:#2b2732;--wl-line:#423b49;--wl-rule:#383440;
  --wl-ink:#f4f2f6;--wl-soft:#beb8c7;
  border:1px solid var(--wl-line);border-radius:10px;overflow:hidden;background:var(--wl-base);
}
html.pts-beta[data-theme="dress-blues"] .user-table{--wl-base:#162338;--wl-head:#233955;--wl-hover:#1c2e48;--wl-line:#374f6b;--wl-rule:#2a405b;--wl-soft:#b4c6d9}
html.pts-beta[data-theme="slate-emerald"] .user-table{--wl-base:#1b2430;--wl-head:#283644;--wl-hover:#22303e;--wl-line:#384956;--wl-rule:#2e3d4a;--wl-soft:#bac9d3}
html.pts-beta[data-theme="plum"] .user-table{--wl-base:#291e30;--wl-head:#3b2c44;--wl-hover:#35273c;--wl-line:#51405a;--wl-rule:#42334b;--wl-soft:#cdbdd3}
html.pts-beta[data-theme="dress-whites"] .user-table{--wl-base:#fff;--wl-head:#edf2f7;--wl-hover:#f2f6fa;--wl-line:#c8d4df;--wl-rule:#e0e6ee;--wl-ink:#1b2e42;--wl-soft:#506379}
html.pts-beta .user-table .table-responsive{margin:0}
html.pts-beta .user-table .table{
  --bs-table-bg:transparent;--bs-table-striped-bg:transparent;--bs-table-hover-bg:transparent;
  margin:0;background:transparent;color:var(--wl-ink);font:400 13.5px/1.45 Inter,Arial,sans-serif;
  font-variant-numeric:tabular-nums;border-collapse:collapse;
}
html.pts-beta .user-table .table > :is(thead,tbody) > tr > :is(th,td){
  background:transparent!important;box-shadow:none!important;border:0;
  padding:11px 14px;vertical-align:middle;
}
html.pts-beta .user-table .table > thead > tr > th{
  background:var(--wl-head)!important;border-bottom:1px solid var(--wl-line);color:var(--wl-soft);
  font:650 10.5px/17px Inter,Arial,sans-serif;letter-spacing:.065em;text-transform:uppercase;padding-block:10px;
}
html.pts-beta .user-table .table > tbody > tr + tr > td{border-top:1px solid var(--wl-rule)}
html.pts-beta .user-table .table > tbody > tr:hover > td{background:var(--wl-hover)!important}
html.pts-beta .user-table .table > tbody > tr > td:first-child,
html.pts-beta .user-table .table > tbody > tr > td:first-child a{color:var(--wl-soft);font-size:12px}
html.pts-beta .user-table .table > tbody > tr > td.total-points{
  width:1%;text-align:center;
}
html.pts-beta .user-table td.total-points{font:650 14px/1 Inter,Arial,sans-serif;color:var(--wl-ink)}
html.pts-beta .user-table .table > tbody > tr > td .d-block.font-monospace{font-size:11.5px;color:var(--wl-soft)}
html.pts-beta .user-table .table > tbody > tr > td .text-muted{color:var(--wl-soft)!important}
html.pts-beta .user-table .bil{white-space:nowrap}
/* Dress Whites: the heading above the table was white and the name links a pale teal on a light page. */
html.pts-beta[data-theme="dress-whites"] main h4.f-m{color:var(--ui-text-strong)}
html.pts-beta[data-theme="dress-whites"] .user-table .table > tbody > tr > td a:not(.link-unset){color:var(--ui-accent)}
```

</details>

### 10. FEATs & trainings list stays inside its card

![FEATs list corner before and after](docs/screenshots/feats-corner.png)

The scrolling list inside the profile's FEATs & trainings card had square
corners, so its bottom corners stuck out past the card's rounded corners. They
are now rounded to match. CSS only.

<details>
<summary>CSS (end of cleanup.css)</summary>

```css
/* --- E. Profile FEATs & trainings list: round its bottom corners to sit inside the card --- */
html.pts-beta #pts-profile .pf-card #featData[data-pqs-active]{
  border-radius:0 0 calc(var(--ui-radius, 11.2px) - 1px) calc(var(--ui-radius, 11.2px) - 1px);
}
```

</details>

---

## Checked

- Both modals open from the real buttons and pick up the new layout; the
  BEFORE page (live files) is unchanged.
- Themes: warm, dress-blues, slate-emerald, plum, dress-whites.
- Phone (390px): no sideways scrolling on the profile, with or without a modal open.
- Item 4: hovering works exactly as before; click to keep open, moving away
  and over other ribbons, selecting the text, click outside, switching
  ribbons, clicking the same ribbon again, Enter / Escape, scrolling while
  open, and touch tap / tap outside.
- Item 5: the real `loadData()` on the profile (FEATs) and on the Work Tracker
  (Overall standings popup), in warm and dress-whites; the ring turns and the
  "Loading" label shows.
- Items 6 to 10: no sideways scrolling at 390px on the main page, Offices, an
  office page, Command, Transfer and the Work Tracker log.
- Item 7: the picker on the Transfer page; days, months and years views,
  Today, Clear and picking a date. The other saved pages had no date field to
  test, but they use the same picker.
- Item 8: FEATs Conducted Type, Year and Sort lists (filled with sample rows,
  as the tab loads its data from the server), and Expected Rank on Transfer.
- No new JS errors on any of these pages.
