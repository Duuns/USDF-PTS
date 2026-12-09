# USDF PTS: sidebar refinement, full-screen mobile menu and small fixes

A proposed change to the PTS beta UI (`html.pts-beta`). It touches one file,
`static/css/cleanup.css`, and only **adds** rules at the end of it. Nothing
existing is edited or removed, so it is easy to review and easy to roll back.
No HTML, JavaScript or PHP changes are needed.

---

## Files

```
static/css/cleanup.css                     drop-in replacement (current live file + additions)
patches/cleanup.css.diff                   the same change as a unified diff (pure append)
patches/cleanup.unscoped-additions.css     the additions without the html.pts-beta scope,
                                           for tools/cleanup.unscoped.css
docs/screenshots/                          before/after images used below
```

---

## Changes

All screenshots are taken from the same saved home page with the default
"warm" theme and Christmas mode on. The only difference between the left and
right side is `cleanup.css`.

### 1. Sidebar layout

![Sidebar before and after](docs/screenshots/sidebar.png)

- Buttons are inset from the rail edge with rounded corners, a bit smaller
  (36px rows, 0.92rem text), and have tighter vertical spacing.
- The active item keeps its highlight and left marker. The marker is now
  centred on the button.
- Dropdown chevrons are pushed to the right edge of each button.
- The footer links (Boards, Statistics, Register) are separated from the
  main list by a short divider and use the muted text colour.
- More room between the logo and the first button.

Colours all come from the existing theme variables (`--ui-accent`,
`--ui-line-strong`, `--ui-text-muted`, …), so every theme works without
extra rules.

### 2. Dropdowns

![Dropdown before and after](docs/screenshots/dropdown.png)

- Sub-items sit in an indented group with a thin guide line on the left,
  and a solid divider closes the open group.
- Sub-items are smaller and muted. Hover and the active page use the
  accent colour.

![Dropdown animation before and after](docs/screenshots/dropdown.gif)

*(all transitions slowed down 8x)*

- **Same timing as the sidebar:** on desktop the slide uses `--nav-dur` /
  `--nav-ease` (0.28s) instead of Bootstrap's default 0.35s. `height` is
  listed in the same `transition` as the new margin/padding transitions.
  Without it, those transitions would replace Bootstrap's height slide and
  dropdowns would snap.
- **No jump at the end:** the open list keeps its own box
  (`display: flow-root`) and the gap above the first sub-item lives inside
  the list. With the current CSS, the list's contents move when Bootstrap
  finishes the animation (`.collapsing` becomes `.collapse.show`), and
  margins stop being clipped and merge with neighbouring margins. That shows
  as a visible jump at the end of the slide. With this change the list
  ends exactly where the animation left it, on open and on close.

### 3. Collapsed rail

![Collapsed rail before and after](docs/screenshots/collapsed.png)

![Rail animation before and after](docs/screenshots/rail.gif)

*(all transitions slowed down 8x)*

- Icons keep their left position in both states and the padding animates, so
  icons glide into the centre instead of jumping. Labels fade out/in.
- The rail width, page padding, header padding and logo all use the same
  timing (`--nav-dur` / `--nav-ease`).
- Sub-menu icons are centred in the rail too.
- `prefers-reduced-motion: reduce` sets `--nav-dur: 0s`, which turns all of
  this motion off.

### 4. Request tiles: solid background

![Tiles and frame, zoomed](docs/screenshots/top-zoom.png)

![Top of the home page before and after](docs/screenshots/top.png)

The tiles' colour gradient starts at 16% opacity, so the left side of each
tile was see-through and showed the page background. The tiles now get
`background-color: var(--ui-bg-raised)` under the same gradient, so the
coloured highlight looks the same but is solid.

### 5. Christmas mode: empty frame around the top section

The Christmas rule that gives cards a stronger edge
(`[data-xmas="on"] .hero, .card, .cta-block … { box-shadow: … }`) also applies
to `.hero`. That element is only a transparent wrapper around the tiles and the
leaderboard, so it drew a faint outline and shadow around an empty
area (visible on the left in the zoomed image above). The fix sets
`box-shadow: none` on `.hero` in Christmas mode only. Cards, tiles and the
leaderboard panel keep their edges.

### 6. Mobile: full-screen menu (below 768px)

*All at iPhone 13 size (390×664).*

**Menu open:**

![Mobile menu before and after](docs/screenshots/mobile-menu.png)

**Training dropdown open:**

![Mobile menu with Training open, before and after](docs/screenshots/mobile-dropdown.png)

**Training open, menu scrolled as far as it goes:** before, the drawer can't
scroll, so the footer links are out of reach. After, the menu scrolls down
to Boards / Statistics / Register.

![Mobile menu scrolled to the bottom, before and after](docs/screenshots/mobile-bottom.png)

On phones the menu was a drawer about 80% wide (`min(18.5rem, 86vw)`) with
`overflow: hidden`. The new section at the end of the file
(`@media (max-width: 767.98px)`) turns it into a full-screen menu:

- **Full screen under the header:** the menu covers the screen below the
  60px header, so the Menu/Close button stays where it is. It fades and
  slides in (0.2s), with no motion when `prefers-reduced-motion` is on.
- **It scrolls:** the old drawer clipped everything past the screen height,
  so on a phone Boards/Statistics/Register (and the lower items once a
  dropdown was open) could not be reached. The menu now scrolls, and the
  page behind it doesn't scroll while the menu is open.
- **Bigger touch targets:** 48px rows (44px for sub-items), slightly larger
  text and icons. Content is limited to 32rem wide so it stays readable on
  large phones and small tablets.
- **No dimming layer:** `#nav-scrim` is hidden while the menu is open,
  because nothing behind the menu is visible. Closing still works with the
  header's Close button.
- **Wrapped overlap:** the "PTS Wrapped" pill hangs just below the header and
  belongs to it. Because the header is layered above the menu, the pill sat
  on top of the menu's logo row. It is now hidden while the menu is open
  (`body.show-nav .pts-wrapped-item`) and shows as before when it's closed.

Everything in this section is inside the mobile media query.
