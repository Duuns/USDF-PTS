# USDF PTS: tooltips, back-to-top, dropdowns, scrollbars, form hints, login card, footer, OCS History and Work Tracker

A proposed change to the PTS beta UI (`html.pts-beta`). It **only adds code at
the end** of two files; nothing existing is edited or removed, so it is easy to
review and easy to roll back. No HTML or PHP changes are needed.

| File | Change |
|---|---|
| `static/css/cleanup.css` | 894 lines added at the end (items 1–10) |
| `static/js/cleanup.js` | 45 lines added at the end (item 5 only) |

Both files are the live versions from 2026-12-08 (including the Work Tracker
OSEAC fix) plus the additions. If either live file has changed since, apply
the diffs in `patches/` instead; they are pure appends.

---

## Files

```
static/css/cleanup.css                     drop-in replacement (live file + additions)
static/js/cleanup.js                       drop-in replacement (live file + additions)
patches/cleanup.css.diff                   the CSS change as a unified diff (pure append)
patches/cleanup.js.diff                    the JS change as a unified diff (pure append)
patches/cleanup.unscoped-additions.css     the CSS additions without the html.pts-beta
                                           scope, for tools/cleanup.unscoped.css
docs/screenshots/                          before/after images used below
previous/                                  the earlier proposal (sidebar, mobile menu)
```

> `cleanup.js` is assumed to live at `static/js/cleanup.js`. If it lives
> elsewhere, the change is the same: append the block from `patches/cleanup.js.diff`.

---

## Changes

All screenshots use the same saved pages with the default "warm" theme and
Christmas mode on, at 1400×850 (phones: 390×760; Work Tracker statistics:
1400×1000). Zoomed-in crops say so in their caption. The only difference between
the left/top and right/bottom images is `cleanup.css` and `cleanup.js`.

### 1. Tooltips on the snowflake and theme buttons

![Tooltips before and after](docs/screenshots/tooltips.png)

The other header icons show a tooltip on hover; these two didn't. They already
have a `data-tip`, but the tooltip rule only targets links
(`.top-nav li.nav-icon a[data-tip]::after`) and these two are `<button>`s. The
new rule gives them the same tooltip, aligned to the right edge so it stays on
screen. The snowflake's tooltip also says whether snow is on or off
(from `aria-pressed`). There's no tooltip while the theme menu is open, and
none on touch screens.

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   1. Tooltips on the snowflake and theme buttons
   The tooltip rule above only covers links (a[data-tip]). These two
   controls are <button>s, so they had data-tip but no visible tooltip.
   Same look as the other header tooltips, aligned to the right edge.
   -------------------------------------------------------------------------- */
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip],
html.pts-beta .top-nav li.theme-picker button[data-tip] {
  position: relative;
}
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip]::after,
html.pts-beta .top-nav li.theme-picker button[data-tip]::after {
  content: attr(data-tip);
  position: absolute;
  top: calc(100% + 0.45rem);
  right: 0;
  left: auto;
  transform: none;
  z-index: 200;
  white-space: nowrap;
  padding: 0.3rem 0.55rem;
  border-radius: 0.35rem;
  background: var(--ui-bg-card);
  color: var(--ui-text-strong);
  border: 1px solid var(--ui-line-strong);
  box-shadow: var(--ui-shadow);
  font-size: 0.75rem;
  font-weight: 600;
  font-family: inherit;
  font-style: normal;
  line-height: 1.2;
  letter-spacing: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.12s ease;
}
/* Say whether the snow is on or off */
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip][aria-pressed="true"]::after {
  content: attr(data-tip) ": on";
}
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip][aria-pressed="false"]::after {
  content: attr(data-tip) ": off";
}
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip]:hover::after,
html.pts-beta .top-nav li.pts-snow-toggle button[data-tip]:focus-visible::after,
html.pts-beta .top-nav li.theme-picker button[data-tip]:hover::after,
html.pts-beta .top-nav li.theme-picker button[data-tip]:focus-visible::after {
  opacity: 1;
}
/* No tooltip while the theme menu is open (it would cover the menu) */
html.pts-beta .top-nav li.theme-picker button[aria-expanded="true"][data-tip]::after {
  opacity: 0;
}
/* Touch screens: no hover, so no sticky tooltips after a tap */
@media (hover: none) {
  html.pts-beta .top-nav li.pts-snow-toggle button[data-tip]::after,
  html.pts-beta .top-nav li.theme-picker button[data-tip]::after {
    display: none;
  }
}
```

</details>

### 2. Back-to-top button

![Back-to-top before and after](docs/screenshots/back-to-top.png)

- Same look as the header icon buttons: 44px rounded square, theme surface,
  thin border, accent colour and a small lift on hover. It was a
  gold-outlined Bootstrap button.
- **Only shows once you scroll.** It fades in over the first part of the page
  and is hidden (and not clickable) at the top. This uses a scroll-driven
  animation, so no JavaScript is involved. Browsers without it (currently
  Firefox) show the button all the time, as now.
- On the form pages it moves up above the reCAPTCHA badge, which it used to
  overlap.

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   2. Back-to-top button
   Same shape as the header icon buttons (rounded square, theme surface,
   accent on hover) instead of a gold-outlined Bootstrap button. Where the
   browser supports scroll-driven animations it fades in once the page is
   scrolled and stays hidden at the top; elsewhere it is always shown, as now.
   -------------------------------------------------------------------------- */
html.pts-beta footer a.back-to-top.btn-dark,
html.pts-beta a.back-to-top {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  right: 1rem;
  bottom: 1rem;
  z-index: 1030;
  border-radius: 0.6rem;
  border: 1px solid var(--ui-line-strong);
  background: var(--ui-bg-raised);
  color: var(--ui-text-strong);
  box-shadow: var(--ui-shadow) !important;
  font-size: 1.05rem;
  line-height: 1;
  text-decoration: none;
  transition: background-color 0.15s ease, border-color 0.15s ease,
    color 0.15s ease, translate 0.15s ease;
}
html.pts-beta a.back-to-top i {
  font-size: 1.1rem;
  line-height: 1;
  padding: 0;
}
html.pts-beta footer a.back-to-top.btn-dark:hover,
html.pts-beta footer a.back-to-top.btn-dark:focus-visible,
html.pts-beta a.back-to-top:hover,
html.pts-beta a.back-to-top:focus-visible {
  background: var(--ui-bg-card);
  border-color: var(--ui-accent);
  color: var(--ui-accent);
  translate: 0 -2px;
}
html.pts-beta a.back-to-top:focus-visible {
  outline: 2px solid var(--ui-focus, var(--ui-accent));
  outline-offset: 2px;
}
html.pts-beta a.back-to-top:active {
  translate: 0 0;
  background: var(--ui-accent-dim);
}
/* Clear of the reCAPTCHA badge on the form pages */
html.pts-beta body:has(.grecaptcha-badge) a.back-to-top {
  bottom: calc(14px + 60px + 0.75rem);
}
@supports (animation-timeline: scroll()) {
  html.pts-beta a.back-to-top {
    opacity: 0;
    visibility: hidden;
    animation: pts-btt-reveal linear both;
    animation-timeline: scroll(root block);
    animation-range: 0 22rem;
  }
  @keyframes pts-btt-reveal {
    0%, 40% { opacity: 0; visibility: hidden; }
    100% { opacity: 1; visibility: visible; }
  }
}
@media (prefers-reduced-motion: reduce) {
  html.pts-beta a.back-to-top,
  html.pts-beta a.back-to-top:hover {
    transition: none;
    translate: none;
  }
}
```

</details>

### 3. Dropdowns

**`<select>` lists.** The closed field was already styled, but the open list was
the browser's own (white/blue on Windows, system grey elsewhere):

![Select list before and after](docs/screenshots/select.png)

The list now uses the site's menu style: the card surface, a thin border,
rounded corners, the accent colour on hover, and the selected option in
accent and bold. Group headings (ranks on the Recommendations/FEAT X forms) are
small uppercase labels in the theme's gold, so they stand out from the names
under them, and long headings wrap so the list stays as wide as the field.

This uses `appearance: base-select` (Chrome and Edge 135+). It's a
progressive enhancement: the forms and their values behave exactly as before,
and browsers without it (Firefox, Safari for now) keep their native list.

**Bootstrap dropdown menus** (homepage "Filter by", etc.) and the name-search
suggestions get the same surface:

![Dropdown menu before and after](docs/screenshots/dropdown-menu.png)

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   3. Dropdowns
   a) <select> lists. The closed field is already styled; the open list was
      the browser's own. With `appearance: base-select` (Chrome/Edge 135+)
      the list is styled like the site's menus. Browsers without it (Firefox,
      Safari for now) ignore this block and keep the native list.
   -------------------------------------------------------------------------- */
@supports (appearance: base-select) {
  html.pts-beta select:not([multiple]):not([size]),
  html.pts-beta select:not([multiple]):not([size])::picker(select) {
    appearance: base-select;
  }
  html.pts-beta select:not([multiple]):not([size]) {
    /* keep the existing chevron (background-image) and drop the default one */
    align-items: center;
    cursor: pointer;
  }
  html.pts-beta select:not([multiple]):not([size])::picker-icon {
    display: none;
  }
  html.pts-beta select:not([multiple]):not([size]):open {
    border-color: var(--ui-accent);
  }
  html.pts-beta select:not([multiple]):not([size])::picker(select) {
    /* as wide as the field (long group names wrap instead of widening it) */
    width: anchor-size(width);
    min-width: 12rem;
    margin-block: 0.3rem;
    padding: 0.3rem;
    max-height: min(22rem, 60vh);
    overflow-y: auto;
    border: 1px solid var(--ui-line-strong);
    border-radius: var(--ui-radius-sm, 0.5rem);
    background: var(--ui-bg-card);
    color: var(--ui-text);
    box-shadow: var(--ui-shadow);
    opacity: 0;
    translate: 0 -0.25rem;
    transition: opacity 0.14s ease, translate 0.14s ease,
      overlay 0.14s allow-discrete, display 0.14s allow-discrete;
  }
  html.pts-beta select:not([multiple]):not([size]):open::picker(select) {
    opacity: 1;
    translate: 0 0;
  }
  @starting-style {
    html.pts-beta select:not([multiple]):not([size]):open::picker(select) {
      opacity: 0;
      translate: 0 -0.25rem;
    }
  }
  html.pts-beta select:not([multiple]):not([size]) option {
    padding: 0.42rem 0.65rem;
    border-radius: 0.35rem;
    font-size: 0.92rem;
    font-weight: 400;
    letter-spacing: normal;
    text-transform: none; /* don't inherit the group heading style */
    color: var(--ui-text);
    background: transparent;
    cursor: pointer;
  }
  html.pts-beta select:not([multiple]):not([size]) option:hover,
  html.pts-beta select:not([multiple]):not([size]) option:focus-visible {
    background: var(--ui-accent-dim);
    color: var(--ui-text-strong);
    outline: none;
  }
  html.pts-beta select:not([multiple]):not([size]) option:checked {
    color: var(--ui-accent);
    font-weight: 600;
  }
  /* the selected option is shown in the accent colour instead of a tick,
     so the options line up with the text in the field */
  html.pts-beta select:not([multiple]):not([size]) option::checkmark {
    display: none;
  }
  html.pts-beta select:not([multiple]):not([size]) option:disabled {
    color: var(--ui-text-muted);
    opacity: 0.6;
    cursor: default;
  }
  /* Group titles in the theme's gold so they stand apart from the options */
  html.pts-beta select:not([multiple]):not([size]) optgroup {
    padding-top: 0.35rem;
    white-space: normal;
    color: var(--ui-gold);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  @media (prefers-reduced-motion: reduce) {
    html.pts-beta select:not([multiple]):not([size])::picker(select) {
      transition: none;
    }
  }
}

/* b) Bootstrap dropdown menus (homepage "Filter by", etc.) and the
      name-search suggestions (jQuery UI autocomplete): same surface. */
html.pts-beta .dropdown-menu,
html.pts-beta .ui-autocomplete.ui-menu {
  padding: 0.3rem;
  border: 1px solid var(--ui-line-strong);
  border-radius: var(--ui-radius-sm, 0.5rem);
  background: var(--ui-bg-card);
  color: var(--ui-text);
  box-shadow: var(--ui-shadow);
  font-size: 0.92rem;
}
html.pts-beta .ui-autocomplete.ui-menu {
  max-height: min(18rem, 50vh);
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 1060;
}
html.pts-beta .dropdown-menu .dropdown-item,
html.pts-beta .ui-autocomplete .ui-menu-item-wrapper {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.42rem 0.65rem;
  border: 0;
  border-radius: 0.35rem;
  color: var(--ui-text);
  background: transparent;
}
html.pts-beta .dropdown-menu .dropdown-item:hover,
html.pts-beta .dropdown-menu .dropdown-item:focus,
html.pts-beta .ui-autocomplete .ui-menu-item-wrapper:hover,
html.pts-beta .ui-autocomplete .ui-menu-item-wrapper.ui-state-active {
  margin: 0;
  border: 0;
  background: var(--ui-accent-dim);
  color: var(--ui-text-strong);
}
html.pts-beta .dropdown-menu .dropdown-item.active,
html.pts-beta .dropdown-menu .dropdown-item:active {
  background: var(--ui-accent-dim);
  color: var(--ui-accent);
}
html.pts-beta .dropdown-menu .dropdown-divider {
  height: 0;
  margin: 0.3rem 0.2rem;
  border: 0;
  border-top: 1px solid var(--ui-line-strong);
  background: none;
  opacity: 1;
}
```

</details>

### 4. Scrollbars

![Scrollbars before and after](docs/screenshots/scrollbars.png)

- **Page scrollbar:** a muted thumb on the page background instead of the
  light-grey system bar.
- **Scroll areas inside the page** (profile tables, menus, select lists, text
  areas): a thin version with a transparent track.
- Colours come from the theme (`--ui-text-muted`, `--ui-bg`), so every theme
  matches. The inner rule uses `:where()` (no specificity), so places that hide
  their scrollbar on purpose (`scrollbar-width: none`) keep doing so.
- Standard `scrollbar-color`/`scrollbar-width` for Chrome, Edge and Firefox;
  `::-webkit-scrollbar` rules only for Safari.

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   4. Scrollbars
   Page and inner scroll areas (tables, panels, menus, text areas) use a
   themed scrollbar (thin inside the page). Standard properties for Chrome/Edge/Firefox; the
   ::-webkit-scrollbar rules are for Safari, which doesn't support them yet.
   -------------------------------------------------------------------------- */
html.pts-beta {
  --pts-scroll-thumb: color-mix(in srgb, var(--ui-text-muted) 42%, transparent);
  --pts-scroll-thumb-hover: color-mix(in srgb, var(--ui-accent) 70%, transparent);
  --pts-scroll-track: var(--ui-bg);
  scrollbar-color: var(--pts-scroll-thumb) var(--pts-scroll-track);
}
/* :where() = no specificity, so any rule that hides a scrollbar on purpose
   (scrollbar-width: none) still wins. */
:where(html.pts-beta body *) {
  scrollbar-width: thin;
  scrollbar-color: var(--pts-scroll-thumb) transparent;
}
@supports not (scrollbar-color: auto) {
  html.pts-beta ::-webkit-scrollbar {
    width: 12px;
    height: 12px;
  }
  html.pts-beta body *::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  html.pts-beta ::-webkit-scrollbar-track {
    background: var(--pts-scroll-track);
  }
  html.pts-beta body *::-webkit-scrollbar-track {
    background: transparent;
  }
  html.pts-beta ::-webkit-scrollbar-thumb {
    background: var(--pts-scroll-thumb);
    border: 3px solid transparent;
    border-radius: 999px;
    background-clip: padding-box;
  }
  html.pts-beta body *::-webkit-scrollbar-thumb {
    border-width: 2px;
  }
  html.pts-beta ::-webkit-scrollbar-thumb:hover {
    background-color: var(--pts-scroll-thumb-hover);
  }
  html.pts-beta ::-webkit-scrollbar-corner {
    background: transparent;
  }
}
```

</details>

### 5. Action forms: "Your Username" and "The Offender"

![Action form fields before and after](docs/screenshots/action-form.png)

The placeholder in these fields is *"Enter at least 4 characters of the Habbo
name to search, you must select a name to register your response"*, far longer
than the field, so it was cut off mid-word. A small script now keeps the
first part as the placeholder and shows the second part as a hint under the
field. **The wording is unchanged; it's only split.** The hint is also linked
to the field (`aria-describedby`) so screen readers read it. This applies to
every name-search field whose placeholder has that ", you must…" part, so the
other action forms work too.

<details>
<summary>Code (cleanup.js)</summary>

```js
/* === pts-afhint1: action form name fields ===
   The name-search placeholder ("Enter at least 4 characters of the Habbo
   name to search, you must select a name to register your response") is
   much longer than the field, so it was cut off. Keep the first part as the
   placeholder and show the rest as a hint under the field. The wording is
   unchanged; it is only split. Styles: .pts-af-hint in cleanup.css. */
(function () {
  "use strict";

  function addHints() {
    var inputs = document.querySelectorAll("input.ui-autocomplete-input[placeholder]");
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      if (input.getAttribute("data-pts-afhint")) continue;
      var m = /^(.+?),\s*(you must .+)$/i.exec(input.getAttribute("placeholder") || "");
      if (!m) continue;
      input.setAttribute("data-pts-afhint", "1");
      input.setAttribute("placeholder", m[1]);

      var text = m[2].charAt(0).toUpperCase() + m[2].slice(1);
      if (!/[.!?]$/.test(text)) text += ".";
      var hint = document.createElement("div");
      hint.className = "form-text pts-af-hint";
      hint.id = (input.id || "pts-af-field-" + i) + "-hint";
      hint.innerHTML = '<i class="fa-solid fa-circle-info" aria-hidden="true"></i>';
      var span = document.createElement("span");
      span.textContent = text;
      hint.appendChild(span);

      var after = input.closest(".input-group") || input;
      after.parentNode.insertBefore(hint, after.nextSibling);
      var described = input.getAttribute("aria-describedby");
      input.setAttribute("aria-describedby", (described ? described + " " : "") + hint.id);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addHints);
  } else {
    addHints();
  }
})();
/* === end pts-afhint1 === */
```

</details>

<details>
<summary>Code (cleanup.css)</summary>

```css
/* --------------------------------------------------------------------------
   5. Action forms: name fields
   The name-search placeholder ("Enter at least 4 characters of the Habbo
   name to search, you must select a name to register your response") is
   far longer than the field. cleanup.js keeps the first part as the
   placeholder and shows the rest as a hint under the field (.pts-af-hint).
   -------------------------------------------------------------------------- */
html.pts-beta .pts-af-hint {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  margin-top: 0.35rem;
  color: var(--ui-text-muted);
  font-size: 0.8rem;
  line-height: 1.35;
}
html.pts-beta .pts-af-hint i {
  color: var(--ui-accent);
  font-size: 0.75rem;
}
html.pts-beta input.ui-autocomplete-input::placeholder {
  text-overflow: ellipsis;
}
@media (max-width: 575.98px) {
  html.pts-beta input.ui-autocomplete-input::placeholder {
    font-size: 0.85rem;
  }
}
```

</details>

### 6. Login and Register: a card like the other pages

![Login before and after](docs/screenshots/login.png)

![Register before and after](docs/screenshots/register.png)

The forms sat directly on the background. They're now on the same card as
other pages (card background, border, radius and shadow from the theme). The
card is matched by the forms themselves (`form.form-signin`,
`form[name="new_account"]`), so nothing else is affected.

While doing this: on the light "Dress Whites" theme the **"Admin"/"Register"
heading was white** (invisible on the light background), and **"Continue with
passkey" was dark text on a dark button**. Both now use theme colours:

![Login on the light theme, before and after](docs/screenshots/login-light.png)

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   6. Login and Register: put the form on a card like the other pages
   -------------------------------------------------------------------------- */
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form.form-signin),
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form[name="new_account"]) {
  max-width: 44rem;
  margin: 1.5rem auto 0.5rem;
  padding: 1.6rem 2rem 1.5rem;
  border: 1px solid var(--ui-line);
  border-radius: var(--ui-radius);
  background: var(--ui-bg-card);
  box-shadow: var(--ui-shadow);
}
/* The heading was fixed white, which disappears on the light theme's card */
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form.form-signin) > h1,
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form[name="new_account"]) > h1 {
  margin-bottom: 0.25rem;
  color: var(--ui-text-strong);
}
/* "Continue with passkey": a secondary button in the theme colours
   (btn-dark + text-light turned dark-on-dark on the light theme) */
html.pts-beta form.form-signin [data-passkey-login-button] {
  border: 1px solid var(--ui-line-strong);
  background: var(--ui-bg-raised);
  color: var(--ui-text-strong) !important;
}
html.pts-beta form.form-signin [data-passkey-login-button]:hover,
html.pts-beta form.form-signin [data-passkey-login-button]:focus-visible {
  border-color: var(--ui-accent);
  background: var(--ui-accent-dim);
  color: var(--ui-text-strong) !important;
}
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form.form-signin) .form-group:last-child,
html.pts-beta main.results .d-flex.justify-content-center > div:has(> form[name="new_account"]) > form > :last-child {
  margin-bottom: 0;
}
@media (max-width: 575.98px) {
  html.pts-beta main.results .d-flex.justify-content-center > div:has(> form.form-signin),
  html.pts-beta main.results .d-flex.justify-content-center > div:has(> form[name="new_account"]) {
    margin-top: 1rem;
    padding: 1.25rem 1rem;
  }
}
```

</details>

### 7. Footer

![Footer before and after](docs/screenshots/footer.png)

- A card like the rest of the page: rounded corners, border and shadow, on the
  same dark surface as the sidebar (`--ui-sidebar`, so it changes with the
  theme), instead of a flat dark strip.
- The disclaimer is plain muted text (it was small italic and justified) and a
  divider sits above the copyright line. The load time keeps its purple colour.
- The New look/Old PTS switch and the "Test" toggle sit on one row and look
  alike (the Test button had inline colours that ignored the theme). They are
  also the same height now:

![New look switch and Test toggle, zoomed in](docs/screenshots/footer-toggles.png)

- The Christmas sleigh keeps its place on the right.

The footer in every theme (they all take their colours from the theme
variables, so nothing is hard-coded per theme):

![The footer in all five themes](docs/screenshots/themes-footer.png)

**Phones:** the sleigh's space on the right (8.75rem) squeezed the footer text
into a narrow column, and the New look/Old PTS switch had its labels stacked
on top of each other. That was a small-screen rule from when the switch
lived in the top bar, still hiding its labels. Now the text uses the full
width, the sleigh sits under it, and the switch reads normally:

![Phones before and after: action form, login and footer](docs/screenshots/mobile.png)

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   7. Footer
   A card like the rest of the page: rounded and bordered, on the same dark
   surface as the sidebar (--ui-sidebar, so it follows the theme).
   Disclaimer in plain muted text, a divider above the copyright line, and
   the New look / Test toggles on one row. The load time keeps its own
   (purple) colour. The Christmas sleigh keeps its
   room on the right (its padding-right rules above still apply).
   -------------------------------------------------------------------------- */
html.pts-beta footer {
  margin: 1.5rem 0 2rem;
  padding-top: 1.25rem;
  padding-bottom: 1.1rem;
  padding-left: 1.5rem;
  border: 1px solid var(--ui-line);
  border-radius: var(--ui-radius);
  background: var(--ui-sidebar);
  box-shadow: var(--ui-shadow);
  color: var(--ui-text-muted);
}
html.pts-beta footer > .container-fluid {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 0.75rem;
  padding: 0;
}
html.pts-beta footer > .container-fluid > p:first-child {
  flex: 1 1 100%;
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.6;
  color: var(--ui-text-muted);
}
html.pts-beta footer > .container-fluid > p:first-child i {
  font-style: normal;
}
html.pts-beta footer > .container-fluid > span.d-flex {
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  margin-top: 0.35rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--ui-line);
  font-size: 0.8rem;
}
html.pts-beta footer > .container-fluid > span.d-flex p {
  margin: 0;
  color: var(--ui-text);
}
html.pts-beta footer a:not(.back-to-top) {
  color: var(--ui-accent);
  text-decoration: none;
}
html.pts-beta footer a:not(.back-to-top):hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}
/* The reCAPTCHA badge (Login, Register) has no z-index of its own, so the
   footer, which comes later in the page, was drawn over it. */
html.pts-beta .grecaptcha-badge {
  z-index: 1030 !important;
}
/* New look / Old PTS switch and the Test toggle side by side */
html.pts-beta footer .pts-beta-footer {
  margin: 0;
}
html.pts-beta footer > .container-fluid > div:has(> #pts-concept-test) {
  margin: 0 !important;
  text-align: left !important;
}
/* Same height as the New look / Old PTS switch next to it: same padding,
   font size and line height (0.12rem + 0.72rem x 1.2 + 1px border). */
html.pts-beta footer #pts-concept-test {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.6rem !important;
  border: 1px solid var(--ui-line-strong) !important;
  border-radius: 999px !important;
  background: transparent !important;
  color: var(--ui-text-muted) !important;
  font-family: inherit !important;
  font-size: 0.72rem !important;
  font-weight: 600 !important;
  line-height: 1.2 !important;
  transition: color 0.15s ease, border-color 0.15s ease;
}
html.pts-beta footer #pts-concept-test:hover,
html.pts-beta footer #pts-concept-test:focus-visible {
  border-color: var(--ui-accent) !important;
  color: var(--ui-accent) !important;
}
html.pts-beta footer #pts-concept-test[aria-pressed="true"] {
  border-color: var(--ui-accent) !important;
  background: var(--ui-accent-dim) !important;
  color: var(--ui-text-strong) !important;
}
@media (max-width: 575.98px) {
  html.pts-beta footer {
    margin: 1rem 0 1.25rem;
    padding: 1rem;
  }
  html.pts-beta footer > .container-fluid > span.d-flex {
    flex-direction: column;
  }
}
/* Phones/small tablets: the sleigh's room on the right squeezed the text
   into a narrow column. Give it room under the text instead. */
@media (max-width: 767.98px) {
  html.pts-beta.pts-beta[data-xmas="on"] footer {
    padding-right: 1rem;
    padding-bottom: 5.25rem;
  }
  html.pts-beta.pts-beta[data-xmas="on"] footer::after {
    right: auto;
    left: 1rem;
    bottom: 0.4rem;
    width: 4.5rem;
    height: 4.5rem;
  }
  /* The New look / Old PTS switch moved from the top bar to the footer, but
     the small-screen rule that hides its labels in the top bar still won on
     `position`, so the labels were stacked on top of each other. Show them
     normally in the footer. */
  html.pts-beta footer .pts-beta-toggle .pts-beta-text,
  html.pts-beta footer .pts-beta-toggle .pts-beta-alt-text,
  html.pts-beta footer .pts-beta-toggle .pts-beta-sep,
  html.pts-beta footer .pts-beta-toggle .pts-beta-alt i {
    position: static !important;
    width: auto;
    height: auto;
    margin: 0;
    overflow: visible;
    clip: auto;
  }
}
```

</details>

### 8. Footer at the bottom of short pages

On pages with little content (Login, Register, some forms) the footer sat
right under the form, with empty background below it. Now the page is at
least as tall as the window and the footer sits at the bottom:

![Login page before and after](docs/screenshots/sticky-footer.png)

The reCAPTCHA badge on Login and Register (bottom right) has no stacking
order of its own, so the footer, which now reaches that corner, was drawn over
it. The badge now stays on top (rule in item 7).

Long pages are unchanged: on all 24 saved pages that scroll, the footer is
at exactly the same position as without this rule (checked at 1400px and
390px). Technically: `html` and `body` become flex columns and `main` takes the
spare room. Because flex items don't merge their margins, the footer's top
margin moves to an empty `main::after` block so the gap above the footer stays
the same as before.

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   8. Footer stays at the bottom on short pages
   On pages with little content (Login, Register) the footer sat right under
   the form with empty space below it. The page now fills at least the
   window height and the main area takes up the spare room, so the footer
   ends up at the bottom. Long pages look the same. html is the flex
   container so the body's top margin (the header's height, which differs
   per screen size) is taken into account without hard-coding it.
   -------------------------------------------------------------------------- */
html.pts-beta {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}
html.pts-beta body#body-pd {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
}
html.pts-beta body#body-pd > main.results {
  flex: 1 0 auto;
}
/* In a flex column the last block's bottom margin and the footer's top
   margin no longer merge into one gap, which pushed the footer 16-24px
   lower on long pages. This empty block takes over the footer's top
   margin and merges with that last margin the way it did before, so the
   spacing above the footer stays exactly as it was. */
html.pts-beta body#body-pd > main.results::after {
  content: "";
  display: block;
  margin-top: 1.5rem;
}
html.pts-beta body#body-pd > footer {
  flex-shrink: 0;
  margin-top: 0;
}
@media (max-width: 575.98px) {
  html.pts-beta body#body-pd > main.results::after {
    margin-top: 1rem;
  }
}
```

</details>

### 9. OCS History: straight band on top of the cards

The coloured band at the top of the OCS History header card (and the year
dividers) was a thick top border on a rounded card, so its ends curved down
along the corners. It's now a stripe painted at the top of the card: it runs
into the rounded corners, and its lower edge is one straight line from end to
end. Same colour and thickness.

![OCS History header before and after](docs/screenshots/ocs-history.png)

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   9. OCS History: straight coloured band on top of the cards
   The band was a thick top border on a rounded card, so its ends curved
   down along the corners. It's now a 4px stripe painted at the top of the
   card: it runs into the rounded corners and its lower edge stays a
   straight line from end to end. Same colour (--ocs-band), same height.
   -------------------------------------------------------------------------- */
html.pts-beta .ocs-hero,
html.pts-beta .ocs-era {
  border-top-width: 1px;
  padding-top: calc(var(--pts-ocs-pad-top) + 3px);
  background:
    linear-gradient(var(--ocs-band), var(--ocs-band)) top / 100% 4px no-repeat border-box,
    var(--ocs-card);
}
html.pts-beta .ocs-hero { --pts-ocs-pad-top: 1.35rem; }
html.pts-beta .ocs-era { --pts-ocs-pad-top: 0.7rem; }
@media (max-width: 767.98px) {
  html.pts-beta .ocs-hero { --pts-ocs-pad-top: 1rem; }
}
```

</details>

### 10. Work Tracker

**Buttons stay solid on hover.** Hovering Points, Lookup or Insert Records made
the button see-through (an 8% white wash replaced its background). It now
keeps a solid background with a hint of the accent colour and an accent border:

![Work Tracker buttons, hovering Points, before and after](docs/screenshots/work-tracker-buttons.png)

**Eye buttons.** The "view records" eye in the standings, and the Logs buttons
in the statistics tables, were thick outlined Bootstrap buttons. They're now
small solid buttons in the site's style; hover shows the accent:

![Standings eye buttons before and after](docs/screenshots/work-tracker-eye.png)

**Office and Branch Statistics on a card.** The heading, office tabs, totals and
table were floating on the background. They now sit on one card like the
standings cards above them: the heading is the card's title, the tabs are one
segmented bar (the office's own colour stays on the active tab), the totals are
two small tiles, and the table uses the theme's colours inside a rounded frame.
Branch Statistics gets the same card.

![Office Statistics before and after](docs/screenshots/work-tracker-stats.png)

**Period picker.** "Current Period" was a large black Bootstrap button next to
the neutral Work Tracker buttons, and its menu was a two-column grid where the
running month's lightning icon pushed the label against the edge. The button now
matches the other Work Tracker buttons (same height, surface and hover, with a
calendar icon), and the menu is a plain list: one month per row, the selected
month highlighted, the running month's lightning icon on the right.

![Period picker before and after](docs/screenshots/work-tracker-period.png)

In every theme:

![Office Statistics in all five themes](docs/screenshots/themes-work-tracker.png)

<details>
<summary>Code</summary>

```css
/* --------------------------------------------------------------------------
   10. Work Tracker
   a) Current Standings / Points / Lookup / Insert Records: on hover the
      background turned see-through (a 8% white wash replaced the solid
      surface). It now stays solid and picks up a hint of the accent.
      Extra .pts-beta classes: the original rule is injected by
      cleanup.js after this file loads, so it needs a stronger selector.
   -------------------------------------------------------------------------- */
html.pts-beta.pts-beta.pts-beta .wt-nav.wt-modes > div > a.btn:not(.is-current):hover,
html.pts-beta.pts-beta.pts-beta .wt-nav.wt-modes > div > a.btn:not(.is-current):focus-visible {
  background: color-mix(in srgb, var(--ui-accent) 14%, var(--ui-bg-raised)) !important;
  border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--ui-bg-raised)) !important;
  color: var(--ui-text-strong) !important;
}

/* b) The eye ("view records") buttons in the standings, and the Logs
      buttons in the statistics tables: a small solid icon button in the
      site's style instead of the thick outlined Bootstrap button. */
html.pts-beta .wt-std-person a.wt-std-eye.btn,
html.pts-beta :is(#officeData, #branchData) td a.btn.bil {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  height: 2.1rem;
  border: 1px solid var(--ui-line-strong);
  border-radius: var(--ui-radius-sm, 0.5rem);
  background: var(--ui-bg-card);
  color: var(--ui-text-muted);
  box-shadow: none;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: normal;
  line-height: 1;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
html.pts-beta .wt-std-person a.wt-std-eye.btn {
  align-self: center;
  justify-self: end;
  width: 2.1rem;
  padding: 0 !important;
  font-size: 0.9rem !important;
}
html.pts-beta :is(#officeData, #branchData) td a.btn.bil {
  margin: 0 0 0 0.5rem;
  padding: 0 0.75rem !important;
  white-space: nowrap;
}
html.pts-beta :is(#officeData, #branchData) td a.btn.bil i {
  font-size: 0.85rem;
}
html.pts-beta .wt-std-person a.wt-std-eye.btn:hover,
html.pts-beta .wt-std-person a.wt-std-eye.btn:focus-visible,
html.pts-beta :is(#officeData, #branchData) td a.btn.bil:hover,
html.pts-beta :is(#officeData, #branchData) td a.btn.bil:focus-visible {
  border-color: var(--ui-accent);
  background: color-mix(in srgb, var(--ui-accent) 16%, var(--ui-bg-card));
  color: var(--ui-accent);
}
@media (prefers-reduced-motion: reduce) {
  html.pts-beta .wt-std-person a.wt-std-eye.btn,
  html.pts-beta :is(#officeData, #branchData) td a.btn.bil {
    transition: none;
  }
}

/* c) Office Statistics and Branch Statistics on a card, like the
      standings cards above them: the heading becomes the card's header and
      the tabs, totals and table sit inside it. */
html.pts-beta main.results h2.title-bar:has(+ .standings-table) {
  display: flex;
  justify-content: flex-start;
  margin: 1.5rem 0 0 !important;
  padding: 0.95rem 1.1rem 0.6rem;
  border: 1px solid var(--ui-line);
  border-bottom: 0;
  border-radius: var(--ui-radius) var(--ui-radius) 0 0;
  background: var(--ui-bg-raised);
  color: var(--ui-text-strong);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: normal;
  text-align: left;
}
html.pts-beta h2.title-bar + .standings-table {
  margin-bottom: 1.5rem !important;
  padding: 0.4rem 1.1rem 1.1rem;
  border: 1px solid var(--ui-line);
  border-top: 0;
  border-radius: 0 0 var(--ui-radius) var(--ui-radius);
  background: var(--ui-bg-raised);
}
/* Tabs: one segmented bar */
html.pts-beta .standings-table > ul.nav-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start !important;
  gap: 0.25rem;
  width: fit-content;
  max-width: 100%;
  margin: 0 0 1rem !important;
  padding: 0.25rem;
  border: 1px solid var(--ui-line);
  border-radius: var(--ui-radius-sm, 0.5rem);
  background: var(--ui-bg);
}
html.pts-beta .standings-table > ul.nav-pills > .nav-item {
  margin: 0 !important;
}
html.pts-beta .standings-table > ul.nav-pills .nav-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.85rem;
  border-radius: 0.4rem;
  font-size: 0.875rem;
  font-weight: 600;
  box-shadow: none;
}
html.pts-beta .standings-table > ul.nav-pills .nav-link:not(.active) {
  color: var(--ui-text-muted);
}
html.pts-beta .standings-table > ul.nav-pills .nav-link:not(.active):hover,
html.pts-beta .standings-table > ul.nav-pills .nav-link:not(.active):focus-visible {
  background: var(--ui-bg-card);
  color: var(--ui-text-strong);
}
html.pts-beta .standings-table > ul.nav-pills .nav-link.active {
  box-shadow: none;
}
/* Totals: two small stat tiles */
html.pts-beta .standings-table .section-stats {
  flex-wrap: wrap;
  justify-content: flex-start !important;
  gap: 0.6rem;
  margin: 0 0 1rem;
}
html.pts-beta .standings-table .section-stats span {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  padding: 0.65rem 1rem;
  border: 1px solid var(--ui-line);
  border-radius: var(--ui-radius-sm, 0.5rem);
  background: var(--ui-bg-card);
  color: var(--ui-text);
  font-size: 0.95rem;
  font-weight: 500;
}
/* Table: theme colours, inside a rounded frame */
html.pts-beta .standings-table :is(#officeData, #branchData) .table-responsive {
  border: 1px solid var(--ui-line);
  border-radius: var(--ui-radius-sm, 0.5rem);
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table {
  margin: 0;
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table > :not(caption) > * > * {
  border-color: var(--ui-line);
  background-color: var(--ui-bg-card) !important;
  box-shadow: none;
  vertical-align: middle;
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table > thead > tr > th {
  background-color: var(--ui-sidebar) !important;
  color: var(--ui-text-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table > tbody > tr:last-child > * {
  border-bottom: 0;
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table > tbody > tr > td.total-points {
  background-color: color-mix(in srgb, var(--ui-accent) 9%, var(--ui-bg-card)) !important;
  color: var(--ui-text-strong);
  font-weight: 600;
}
html.pts-beta .standings-table :is(#officeData, #branchData) .table > tbody > tr:hover > * {
  background-color: color-mix(in srgb, var(--ui-text) 5%, var(--ui-bg-card)) !important;
}
@media (max-width: 575.98px) {
  html.pts-beta h2.title-bar + .standings-table {
    padding: 0.4rem 0.75rem 0.75rem;
  }
  html.pts-beta .standings-table .section-stats span {
    flex: 1 1 100%;
  }
}

/* d) Period picker ("Current Period"). It was a large black Bootstrap
      button next to the neutral Work Tracker buttons, and its menu was a
      two-column grid where the lightning icon of the running month pushed
      the label against the edge. Now the button matches the other Work
      Tracker buttons (with a calendar icon) and the menu is a plain list:
      one month per row, the running month's lightning icon on the right. */
html.pts-beta .period-select .dropdown-toggle.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  height: 2.5rem;
  padding: 0 0.95rem;
  border: 1px solid var(--ui-line);
  border-radius: 8px;
  background: var(--ui-bg-raised);
  color: var(--ui-text);
  box-shadow: none;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: normal;
  line-height: 1;
}
html.pts-beta .period-select .dropdown-toggle.btn::before {
  content: "\f073";
  font-family: "Font Awesome 6 Free";
  font-weight: 400;
  font-size: 0.875rem;
  color: var(--ui-text-muted);
}
html.pts-beta .period-select .dropdown-toggle.btn::after {
  margin-left: 0.15rem;
  border-top-color: var(--ui-text-muted);
  vertical-align: middle;
}
html.pts-beta .period-select .dropdown-toggle.btn:hover,
html.pts-beta .period-select .dropdown-toggle.btn:focus-visible,
html.pts-beta .period-select .dropdown-toggle.btn.show {
  border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--ui-bg-raised));
  background: color-mix(in srgb, var(--ui-accent) 14%, var(--ui-bg-raised));
  color: var(--ui-text-strong);
}
html.pts-beta .period-select .dropdown-toggle.btn:focus-visible {
  outline: 2px solid var(--ui-focus, var(--ui-accent));
  outline-offset: 2px;
}
html.pts-beta .period-select .dropdown-menu {
  min-width: max(100%, 11rem);
  margin-top: 0.35rem !important;
}
html.pts-beta .period-select .dropdown-menu .section {
  display: flex !important;
  flex-direction: column;
  gap: 2px;
}
html.pts-beta .period-select .dropdown-menu .section > li {
  width: 100%;
  font-size: 0.875rem !important;
}
html.pts-beta .period-select .dropdown-menu .dropdown-item {
  justify-content: flex-start !important;
  gap: 0.5rem;
  padding: 0.5rem 0.7rem;
  font-weight: 500;
  letter-spacing: 0.02em;
}
html.pts-beta .period-select .dropdown-menu .dropdown-item:not(.active):hover,
html.pts-beta .period-select .dropdown-menu .dropdown-item:not(.active):focus-visible {
  background: color-mix(in srgb, var(--ui-text) 8%, var(--ui-bg-card));
  color: var(--ui-text-strong);
}
html.pts-beta .period-select .dropdown-menu .dropdown-item.active {
  font-weight: 600;
}
html.pts-beta .period-select .dropdown-menu .dropdown-item i {
  order: 2;
  margin-left: auto;
  color: var(--ui-gold);
  font-size: 0.8rem;
}
```

</details>

---

## Not in this change: calendar picker and modals

Neither is styled by `cleanup.css` yet, so both still show their default look:

- **Calendar picker** (date fields on Recommendations and Reinstate). The pages
  load `datepicker3.css` for it, but that file didn't come along when the pages
  were saved, so it may be missing on the live site too (worth checking: if it
  404s there, the calendar is unstyled for everyone). The calendar itself is
  vanillajs-datepicker (`datepicker-full.min.js`).
- **Modals** (Bootstrap): on the profile pages (Full Biography, Reach Out /
  Command Availabilities, Service Time Logs)
  and the Work Tracker "Show overall standings" windows.

Both are plain markup that `cleanup.css` can style the same way as the rest;
that can be a follow-up change.

---

## Checked

- All 24 saved pages at 1400px and 390px: no script errors, and no page newly
  scrolls sideways.
- All five themes (four dark, plus the light "Dress Whites"); Christmas mode on.
- Footer position: on every page that scrolls, the footer is exactly where it
  was; on short pages it now reaches the bottom of the window.
- `prefers-reduced-motion: reduce` turns off the new transitions (tooltips,
  back-to-top, the dropdown list).

**Noticed, not changed:** on phones (390px), five pages already scroll sideways
before this change: Discharges, an Action form (ARF), Offices, Position
records and a profile. Worth a separate look.
