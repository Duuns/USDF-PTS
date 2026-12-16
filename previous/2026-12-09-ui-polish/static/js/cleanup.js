(function () {
  try {
    var params = new URLSearchParams(location.search);
    var keys = [];
    params.forEach(function (_value, key) { keys.push(key); });
    var removed = false;
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].substring(0, 4).toLowerCase() === 'utm_') {
        params.delete(keys[i]);
        removed = true;
      }
    }
    if (!removed) return;
    var qs = params.toString();
    history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  } catch (e) {}
})();
/* USDF PTS — cleanup helper (BETA is the default look).
   The whole cleanup only applies when <html> has the class "pts-beta".
   An "Old PTS" / "New PTS" toggle in the top bar lets visitors opt out/in;
   the choice is stored in localStorage "usdf-pts-beta" ("on" / "off").
   Default for everyone: the new (beta) look. Only an explicit "off" keeps classic.
   Missing key (never chose) is treated as beta; "off" is remembered classic.
   1) Habbo heads on personnel cards (public imager, size=l, uncropped in a circular badge).
   2) Navigation a11y: aria-labels, visible tooltips, keyboard support, mobile drawer scrim.
   3) Theme picker in the top nav (data-theme + localStorage; default warm).
   No dependencies. Safe to omit; the CSS overlay still works alone (without faces or extra labels). */
(function () {
  "use strict";

  var IMAGER = "https://www.habbo.com/habbo-imaging/avatarimage";

  function cleanName(text) {
    return String(text || "")
      .replace(/\s*\([^)]*\)\s*/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function originsName(card) {
    var el = card.querySelector(".user-name-motto .small, .card-header .small");
    if (!el) return "";
    var m = String(el.textContent || "").match(/Origins:\s*(.+)/i);
    return m ? m[1].trim() : "";
  }

  function imagerUrl(name) {
    return (
      IMAGER +
      "?user=" + encodeURIComponent(name) +
      "&headonly=1&direction=2&head_direction=3&size=l"
    );
  }

  function addAvatar(link) {
    var card = link.closest(".card");
    if (!card || card.querySelector(".habbo-avatar-wrap")) return;
    var header = link.closest(".card-header");
    if (!header) return;

    var primary = cleanName(link.textContent);
    if (!primary) return;
    var fallback = originsName(card);

    var wrap = document.createElement("span");
    wrap.className = "habbo-avatar-wrap";
    wrap.setAttribute("aria-hidden", "true");

    var img = document.createElement("img");
    img.className = "habbo-avatar";
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    /* size=l is size=m pixel-doubled: shown at exactly 54x62 CSS px it maps
       2:1 on normal screens and 1:1 on retina, so no pixels are dropped. */
    img.width = 54;
    img.height = 62;
    img.src = imagerUrl(primary);

    img.addEventListener("error", function onErr() {
      if (fallback && fallback.toLowerCase() !== primary.toLowerCase()) {
        var next = fallback;
        fallback = "";
        img.src = imagerUrl(next);
        return;
      }
      img.removeEventListener("error", onErr);
      wrap.classList.add("is-missing");
      if (img.parentNode) img.parentNode.removeChild(img);
    });

    wrap.appendChild(img);
    header.insertBefore(wrap, header.firstChild);
  }

  function init() {
    var links = document.querySelectorAll(".profile-block .card-title a");
    for (var i = 0; i < links.length; i++) addAvatar(links[i]);
  }

  // Beta-only feature: registered here, started by the Beta controller below.
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();

/* Nav accessibility: labels, aria, keyboard, mobile scrim.
   Safe to run alongside the avatar helper above. */
(function () {
  "use strict";

  var ICON_LABELS = [
    { selector: ".top-nav li.nav-icon.stats a", label: "Statistics" },
    { selector: ".top-nav li.nav-icon.boards a", label: "Message boards", extra: "opens in a new tab" },
    { selector: ".top-nav li.nav-icon.wtt a", label: "Work Tracker" },
    { selector: ".top-nav li.nav-icon.search a", label: "Search personnel" }
  ];

  function tipFor(item) {
    return item.extra ? item.label + " (" + item.extra + ")" : item.label;
  }

  function isOpen() {
    return document.body.classList.contains("show-nav");
  }

  function setOpen(open) {
    document.body.classList.toggle("show-nav", !!open);
    syncToggle();
  }

  function syncToggle() {
    var toggle = document.getElementById("header-toggle");
    var label = document.querySelector(".header .nav-toggle-label");
    var lock = document.getElementById("header_lock");
    var open = isOpen();
    if (toggle) {
      /* Screen-reader name only — no title, data-tip, or CSS tooltip. */
      toggle.removeAttribute("title");
      toggle.removeAttribute("data-tip");
      var desktopBeta = document.documentElement.classList.contains("pts-beta") &&
        window.matchMedia("(min-width: 768px)").matches;
      if (desktopBeta) {
        var collapsed = document.documentElement.getAttribute("data-nav") === "collapsed";
        toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
        toggle.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
      } else {
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      }
    }
    if (label) label.textContent = open ? "Close" : "Menu";
    if (lock) {
      var locked = !!(lock.querySelector("i.fa-lock"));
      // fa-lock = pinned to expanded; fa-angles-left = unpinned
      lock.setAttribute(
        "aria-label",
        locked ? "Unpin sidebar (collapse after use)" : "Pin sidebar open"
      );
      lock.setAttribute(
        "data-tip",
        locked ? "Unpin sidebar" : "Pin sidebar open"
      );
    }
  }

  function enhanceIcons() {
    for (var i = 0; i < ICON_LABELS.length; i++) {
      var item = ICON_LABELS[i];
      var el = document.querySelector(item.selector);
      if (!el) continue;
      el.setAttribute("aria-label", item.extra ? item.label + ", " + item.extra : item.label);
      el.setAttribute("data-tip", tipFor(item));
      // Prefer the accessible name over a stale title
      if (el.getAttribute("title") && !el.getAttribute("data-kept-title")) {
        el.removeAttribute("title");
      }
    }
  }

  function enhanceToggle() {
    var toggle = document.getElementById("header-toggle");
    if (!toggle) return;
    toggle.setAttribute("role", "button");
    toggle.setAttribute("tabindex", "0");
    toggle.setAttribute("aria-controls", "nav-bar");
    toggle.removeAttribute("title");
    toggle.removeAttribute("data-tip");
    var wrap = toggle.closest(".header_toggle") || toggle.parentNode;
    if (wrap && !wrap.querySelector(".nav-toggle-label")) {
      var span = document.createElement("span");
      span.className = "nav-toggle-label";
      span.setAttribute("aria-hidden", "true");
      // Place after the icon, before the USDF wordmark if present
      if (toggle.nextSibling) wrap.insertBefore(span, toggle.nextSibling);
      else wrap.appendChild(span);
    }
    toggle.addEventListener("keydown", function (e) {
      var key = e.key || e.code;
      if (key === "Enter" || key === " " || key === "Spacebar") {
        e.preventDefault();
        toggle.click();
      }
    });
    toggle.addEventListener("click", function () {
      // usdf-min.js already toggles show-nav; sync on next tick
      setTimeout(syncToggle, 0);
    });
  }

  function enhanceLock() {
    var lock = document.getElementById("header_lock");
    if (!lock) return;
    lock.setAttribute("type", lock.tagName === "BUTTON" ? "button" : lock.getAttribute("type") || "button");
    lock.addEventListener("click", function () {
      setTimeout(syncToggle, 0);
    });
  }

  function enhanceSidebar() {
    var brand = document.querySelector(".main_nav .nav_logo > a > span");
    if (brand && /^\s*USDF\s*$/i.test(brand.textContent || "")) {
      brand.textContent = "USDF PTS";
    }
    var links = document.querySelectorAll(".sidebar-navbar .nav_link > a, .sidebar-navbar .nav_link > button");
    for (var i = 0; i < links.length; i++) {
      var el = links[i];
      if (el.getAttribute("aria-label")) continue;
      var span = el.querySelector("span");
      var text = "";
      if (span) {
        var clone = span.cloneNode(true);
        var icons = clone.querySelectorAll("i");
        for (var j = 0; j < icons.length; j++) icons[j].parentNode.removeChild(icons[j]);
        text = (clone.textContent || "").replace(/\s+/g, " ").trim();
      }
      if (!text) text = (el.getAttribute("title") || "").trim();
      if (text) {
        var isBtn = el.tagName === "BUTTON" || el.getAttribute("data-bs-toggle") === "collapse";
        el.setAttribute("aria-label", isBtn ? text : text);
        // Collapsed rail: keep title as a native hint when CSS tooltips aren't used
        if (!el.getAttribute("title")) el.setAttribute("title", text);
      }
    }
  }

  function addScrim() {
    if (document.getElementById("nav-scrim")) return;
    var scrim = document.createElement("button");
    scrim.id = "nav-scrim";
    scrim.type = "button";
    scrim.setAttribute("aria-label", "Close menu");
    scrim.addEventListener("click", function () {
      setOpen(false);
    });
    document.body.appendChild(scrim);
  }

  var THEME_KEY = "usdf-pts-theme";
  var THEMES = [
    { id: "warm", name: "Warm Teal & Gold" },
    { id: "dress-blues", name: "Dress Blues" },
    { id: "slate-emerald", name: "Slate & Emerald" },
    { id: "plum", name: "Plum & Amber" },
    { id: "dress-whites", name: "Dress Whites" }
  ];

  /* Opt-in Christmas background layer. Independent of color theme. */
  var XMAS_KEY = "usdf-pts-xmas";
  var XMAS_SNOW_KEY = "usdf-pts-xmas-snow";
  var XMAS_ASSET = "static/img/xmas/";

  /* Christmas defaults ON for beta. Only a stored "off" turns it off. */
  function isXmasOn() {
    try { return localStorage.getItem(XMAS_KEY) !== "off"; } catch (e) { return true; }
  }

  /* Snow defaults ON. Only a stored "off" turns it off. */
  function isSnowOn() {
    try { return localStorage.getItem(XMAS_SNOW_KEY) !== "off"; } catch (e) { return true; }
  }

  function applyXmas(on) {
    var d = document.documentElement;
    if (on) d.setAttribute("data-xmas", "on");
    else d.removeAttribute("data-xmas");
    try { localStorage.setItem(XMAS_KEY, on ? "on" : "off"); } catch (e) {}
    applySnow(isSnowOn(), false);
    swapXmasLogos(on);
    ensureXmasLayer(on);
    ensureXmasRibbons(on);
    syncXmasToggle(on);
  }

  function applySnow(on, persist) {
    var d = document.documentElement;
    if (on) d.setAttribute("data-xmas-snow", "on");
    else d.removeAttribute("data-xmas-snow");
    if (persist) {
      try { localStorage.setItem(XMAS_SNOW_KEY, on ? "on" : "off"); } catch (e) {}
    }
    syncSnowToggle(on);
  }

  function syncXmasToggle(on) {
    var btn = document.getElementById("pts-xmas-toggle");
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function syncSnowToggle(on) {
    var btn = document.getElementById("pts-snow-toggle");
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function swapXmasLogos(on) {
    var logos = document.querySelectorAll("img.usdf-logo, .nav_logo img");
    for (var i = 0; i < logos.length; i++) {
      var el = logos[i];
      if (!el.getAttribute("data-pts-orig-src") && el.getAttribute("src")) {
        el.setAttribute("data-pts-orig-src", el.getAttribute("src"));
      }
      var orig = el.getAttribute("data-pts-orig-src");
      el.setAttribute("src", on ? (XMAS_ASSET + "usdf-seal-xmas-snow-128.png") : orig);
    }
  }

  function ensureXmasLayer(on) {
    var layer = document.getElementById("pts-xmas-layer");
    if (!on) {
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
      return;
    }
    if (layer) return;
    layer = document.createElement("div");
    layer.id = "pts-xmas-layer";
    layer.className = "pts-xmas-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML =
      '<div class="pts-xmas-watermark"></div>' +
      '<div class="pts-xmas-flake-static"></div>' +
      '<div class="pts-xmas-snow"></div>';
    var snow = layer.querySelector(".pts-xmas-snow");
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (!reduce) {
      for (var i = 0; i < 28; i++) {
        var flake = document.createElement("span");
        var drift = ((i % 2 === 0) ? 1 : -1) * (8 + (i % 6) * 4);
        flake.style.left = (2 + (i * 3.4) + (i % 4) * 0.7) + "%";
        flake.style.animationDuration = (16 + (i % 8) * 2.2) + "s";
        flake.style.animationDelay = (-(i * 1.15)) + "s";
        flake.style.setProperty("--drift", drift + "px");
        if (i % 4 === 0) flake.className = "pts-xmas-flake-icon";
        snow.appendChild(flake);
      }
    }
    document.body.appendChild(layer);
  }



  var xmasRibbonTries = 0;

  function preferredXmasHost() {
    return document.querySelector(".donations.has-lb") ||
           document.querySelector(".pf-hero.pf-card");
  }

  function fallbackXmasHost() {
    var root = document.querySelector("#container, #body-pd, main") || document.body;
    var list = root.querySelectorAll(".pf-card, .card");
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (el.closest && el.closest(".sidebar-navbar, header.header, footer, .hero, .stats-block")) continue;
      if (el.classList.contains("hero")) continue;
      if (el.offsetParent === null) continue;
      if (el.offsetWidth < 280 || el.offsetHeight < 100) continue;
      return el;
    }
    return null;
  }

  function ensureXmasRibbons(on) {
    var existing = document.querySelectorAll(".pts-xmas-ribbon");
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
    }
    var tagged = document.querySelectorAll(".pts-xmas-host");
    for (var t = 0; t < tagged.length; t++) tagged[t].classList.remove("pts-xmas-host");
    if (!on) {
      xmasRibbonTries = 0;
      return;
    }
    var preferred = preferredXmasHost();
    var host = preferred || fallbackXmasHost();
    if (!preferred && xmasRibbonTries < 12) {
      xmasRibbonTries += 1;
      setTimeout(function () { ensureXmasRibbons(true); }, 100);
    } else {
      xmasRibbonTries = 0;
    }
    if (!host) return;
    if (!preferred) host.classList.add("pts-xmas-host");
    function addRibbon(side) {
      var s = document.createElement("span");
      s.className = "pts-xmas-ribbon pts-xmas-ribbon-" + side;
      s.setAttribute("aria-hidden", "true");
      host.appendChild(s);
    }
    addRibbon("l");
    addRibbon("r");
  }

  function addXmasToggle(menu) {
    if (!menu || menu.querySelector("#pts-xmas-toggle")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pts-xmas-toggle";
    btn.className = "theme-picker-xmas";
    btn.setAttribute("aria-pressed", isXmasOn() ? "true" : "false");
    btn.innerHTML =
      '<span class="theme-picker-xmas-label">' +
        "<strong>Christmas background</strong>" +
        "<span>On by default</span>" +
      "</span>" +
      '<span class="theme-picker-xmas-switch" aria-hidden="true"></span>';
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      applyXmas(!isXmasOn());
    });
    menu.appendChild(btn);
  }

  function addSnowToggle(list) {
    if (!list) return;
    if (list.querySelector("#pts-snow-toggle")) {
      syncSnowToggle(isSnowOn());
      return;
    }
    var li = document.createElement("li");
    li.className = "nav-icon pts-snow-toggle";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pts-snow-toggle";
    btn.className = "pts-snow-toggle-btn";
    btn.setAttribute("aria-label", "Falling snowflakes");
    btn.setAttribute("aria-pressed", isSnowOn() ? "true" : "false");
    btn.setAttribute("data-tip", "Falling snowflakes");
    btn.innerHTML =
      '<svg class="pts-snow-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
        '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
          '<path d="M12 2.8v18.4M4.7 7.4l14.6 9.2M4.7 16.6l14.6-9.2"/>' +
          '<path d="M12 2.8l1.9 2.1M12 2.8L10.1 4.9M12 21.2l1.9-2.1M12 21.2l-1.9-2.1"/>' +
          '<path d="M4.7 7.4l2.7.15M4.7 7.4l.7 2.6M19.3 16.6l-2.7-.15M19.3 16.6l-.7-2.6"/>' +
          '<path d="M4.7 16.6l2.7-.15M4.7 16.6l.7-2.6M19.3 7.4l-2.7.15M19.3 7.4l-.7 2.6"/>' +
        "</g>" +
      "</svg>";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      applySnow(!isSnowOn(), true);
    });
    li.appendChild(btn);
    var theme = list.querySelector("li.theme-picker");
    if (theme && theme.parentNode === list) list.insertBefore(li, theme);
    else list.appendChild(li);
  }

  function validTheme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return id;
    return "warm";
  }

  function currentTheme() {
    var attr = document.documentElement.getAttribute("data-theme");
    if (attr) return validTheme(attr);
    try {
      return validTheme(localStorage.getItem(THEME_KEY));
    } catch (e) {
      return "warm";
    }
  }

  function applyTheme(id) {
    id = validTheme(id);
    document.documentElement.setAttribute("data-theme", id);
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch (e) {}
    syncPicker(id);
  }

  function isPickerOpen() {
    var menu = document.getElementById("theme-picker-menu");
    return !!(menu && menu.classList.contains("is-open"));
  }

  function syncPicker(id) {
    id = id || currentTheme();
    var toggle = document.querySelector(".theme-picker-toggle");
    var menu = document.getElementById("theme-picker-menu");
    if (!menu) return;
    var open = menu.classList.contains("is-open");
    if (toggle) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    var opts = menu.querySelectorAll(".theme-picker-option");
    for (var i = 0; i < opts.length; i++) {
      var selected = opts[i].getAttribute("data-theme-value") === id;
      opts[i].setAttribute("aria-selected", selected ? "true" : "false");
      opts[i].tabIndex = selected ? 0 : -1;
    }
  }

  function setPickerOpen(open) {
    var menu = document.getElementById("theme-picker-menu");
    var toggle = document.querySelector(".theme-picker-toggle");
    if (!menu) return;
    menu.classList.toggle("is-open", !!open);
    if (open) menu.removeAttribute("hidden");
    else menu.setAttribute("hidden", "");
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var selected = menu.querySelector('.theme-picker-option[aria-selected="true"]') ||
        menu.querySelector(".theme-picker-option");
      if (selected) selected.focus();
    } else if (toggle) {
      toggle.focus();
    }
  }

  function addThemePicker() {
    var list = document.querySelector(".top-nav ul");
    if (!list) return;
    if (list.querySelector(".theme-picker")) { addSnowToggle(list); applyXmas(isXmasOn()); return; }

    var li = document.createElement("li");
    li.className = "nav-icon theme-picker";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-picker-toggle";
    btn.setAttribute("aria-label", "Color theme");
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "theme-picker-menu");
    btn.setAttribute("data-tip", "Color theme");
    btn.innerHTML =
      '<svg class="theme-picker-icon" viewBox="0 0 512 512" width="18" height="18" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M512 256c0 .9 0 1.8 0 2.7c-.4 36.5-33.6 61.3-70.1 61.3H344c-26.5 0-48 21.5-48 48c0 3.4 .4 6.7 1 9.9c2.1 10.2 6.5 20 10.8 29.9c6.1 13.8 12.1 27.5 12.1 42c0 31.8-21.6 60.7-53.4 62.3c-3.5 .2-7 .3-10.5 .3C114.6 512 0 397.4 0 256S114.6 0 256 0S512 114.6 512 256z"/>' +
        '<circle cx="256" cy="96" r="32" fill="#F5C542"/>' +
        '<circle cx="384" cy="160" r="32" fill="#E23C3C"/>' +
        '<circle cx="128" cy="160" r="32" fill="#3B82F6"/>' +
        '<circle cx="96" cy="288" r="32" fill="#22A85B"/>' +
      "</svg>";

    var menu = document.createElement("div");
    menu.id = "theme-picker-menu";
    menu.className = "theme-picker-menu";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", "Color theme");
    menu.setAttribute("hidden", "");

    var heading = document.createElement("div");
    heading.className = "theme-picker-heading";
    heading.id = "theme-picker-heading";
    heading.textContent = "Color theme";
    menu.setAttribute("aria-labelledby", "theme-picker-heading");
    menu.appendChild(heading);

    var active = currentTheme();
    for (var i = 0; i < THEMES.length; i++) {
      var t = THEMES[i];
      var opt = document.createElement("button");
      opt.type = "button";
      opt.className = "theme-picker-option";
      opt.setAttribute("role", "option");
      opt.setAttribute("data-theme-value", t.id);
      opt.setAttribute("aria-selected", t.id === active ? "true" : "false");
      opt.tabIndex = t.id === active ? 0 : -1;
      opt.innerHTML =
        '<span class="theme-swatches" aria-hidden="true">' +
        "<span></span><span></span><span></span></span>" +
        '<span class="theme-option-name">' + t.name + "</span>";
      opt.addEventListener("click", function (ev) {
        ev.preventDefault();
        applyTheme(this.getAttribute("data-theme-value"));
        setPickerOpen(false);
      });
      menu.appendChild(opt);
    }
    addXmasToggle(menu);

    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      setPickerOpen(!isPickerOpen());
    });

    menu.addEventListener("keydown", function (e) {
      var opts = [].slice.call(menu.querySelectorAll(".theme-picker-option"));
      var i = opts.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        opts[(i + 1 + opts.length) % opts.length].focus();
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        opts[(i - 1 + opts.length) % opts.length].focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        opts[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        opts[opts.length - 1].focus();
      } else if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        if (i >= 0) {
          applyTheme(opts[i].getAttribute("data-theme-value"));
          setPickerOpen(false);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setPickerOpen(false);
      } else if (e.key === "Tab") {
        setPickerOpen(false);
      }
    });

    document.addEventListener("click", function (e) {
      if (!isPickerOpen()) return;
      if (li.contains(e.target)) return;
      setPickerOpen(false);
    });

    li.appendChild(btn);
    li.appendChild(menu);
    list.appendChild(li);
    addSnowToggle(list);
    applyTheme(active);
    applyXmas(isXmasOn());
  }

  function onKeydown(e) {
    if (e.key === "Escape" && isPickerOpen()) {
      setPickerOpen(false);
      return;
    }
    if (e.key === "Escape" && isOpen()) {
      // On mobile the drawer should close; on desktop leave pinned state alone
      // unless the viewport is the off-canvas breakpoint.
      if (window.matchMedia("(max-width: 767.98px)").matches) {
        setOpen(false);
        var toggle = document.getElementById("header-toggle");
        if (toggle) toggle.focus();
      }
    }
  }


  function addMissingSidebarLinks() {
    var nav = document.querySelector(".sidebar-navbar nav, .sidebar-navbar");
    var footer = document.querySelector(".sidebar-navbar .nav_footer");
    if (!nav || !footer) return;
    var extras = [
      { href: "index.php?page=stats", icon: "fa-solid fa-chart-column", label: "Statistics" },
      { href: "https://boards.habbousdf.com", icon: "fa-solid fa-message", label: "Boards", ext: true }
    ];
    for (var i = 0; i < extras.length; i++) {
      var item = extras[i];
      if (nav.querySelector('a[href="' + item.href + '"]')) continue;
      var li = document.createElement("li");
      li.className = "nav_link";
      var a = document.createElement("a");
      a.href = item.href;
      a.setAttribute("title", item.label);
      if (item.ext) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", item.label + ", opens in a new tab");
      } else {
        a.setAttribute("aria-label", item.label);
      }
      a.innerHTML = '<i class="' + item.icon + '" aria-hidden="true"></i> <span>' + item.label + "</span>";
      li.appendChild(a);
      footer.insertBefore(li, footer.firstChild);
    }
  }

  function currentPage() {
    var m = /(?:^|[?&])page=([^&]*)/.exec(window.location.search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1]).toLowerCase(); }
    catch (err) { return String(m[1] || "").toLowerCase(); }
  }

  function hrefPage(href) {
    if (!href) return "";
    var m = /(?:^|[?&])page=([^&]*)/.exec(href);
    if (!m) return "";
    try { return decodeURIComponent(m[1]).toLowerCase(); }
    catch (err) { return String(m[1] || "").toLowerCase(); }
  }

  function restructureCommandNav() {
    var nav = document.querySelector(".sidebar-navbar");
    if (!nav || nav.getAttribute("data-pts-cmd-flat") === "1") return;

    var cmdBtn = nav.querySelector('button[data-bs-toggle="collapse"][href="#nc-o"], button[title="Expand Command"]');
    if (!cmdBtn) return;
    var cmdLi = cmdBtn.closest("li.nav_link");
    if (!cmdLi) return;

    var submenu = cmdLi.querySelector("#nc-o") || cmdLi.querySelector("ul.collapse, ul.list-unstyled");
    var posA = submenu ? submenu.querySelector('a[href*="page=position-records"]') : null;
    var star = cmdBtn.querySelector("i:not(.fa-arrow-down)");
    var bookmark = posA && posA.querySelector("i");

    var cmdA = document.createElement("a");
    cmdA.href = "index.php?page=osd";
    cmdA.setAttribute("title", "Command");
    cmdA.setAttribute("aria-label", "Command");
    var cmdIcon = document.createElement("i");
    cmdIcon.className = star && star.className ? star.className : "fa-regular fa-star";
    cmdIcon.setAttribute("aria-hidden", "true");
    var cmdSpan = document.createElement("span");
    cmdSpan.textContent = "Command";
    cmdA.appendChild(cmdIcon);
    cmdA.appendChild(document.createTextNode(" "));
    cmdA.appendChild(cmdSpan);
    cmdBtn.parentNode.insertBefore(cmdA, cmdBtn);
    cmdBtn.parentNode.removeChild(cmdBtn);
    if (submenu && submenu.parentNode) submenu.parentNode.removeChild(submenu);

    var posLi = document.createElement("li");
    posLi.className = "nav_link";
    var posLink = document.createElement("a");
    posLink.href = posA && posA.getAttribute("href") ? posA.getAttribute("href") : "index.php?page=position-records";
    posLink.setAttribute("title", "Position Records");
    posLink.setAttribute("aria-label", "Position Records");
    var posIcon = document.createElement("i");
    posIcon.className = bookmark && bookmark.className ? bookmark.className : "fa-solid fa-bookmark";
    posIcon.setAttribute("aria-hidden", "true");
    var posSpan = document.createElement("span");
    posSpan.textContent = "Position Records";
    posLink.appendChild(posIcon);
    posLink.appendChild(document.createTextNode(" "));
    posLink.appendChild(posSpan);
    posLi.appendChild(posLink);
    if (cmdLi.nextSibling) cmdLi.parentNode.insertBefore(posLi, cmdLi.nextSibling);
    else cmdLi.parentNode.appendChild(posLi);

    nav.setAttribute("data-pts-cmd-flat", "1");
    markCommandNavActive();
  }

  function markCommandNavActive() {
    var nav = document.querySelector(".sidebar-navbar");
    if (!nav) return;
    var page = currentPage();
    var links = nav.querySelectorAll("a[href]");
    var cmdA = null;
    var posA = null;
    for (var i = 0; i < links.length; i++) {
      var pg = hrefPage(links[i].getAttribute("href") || links[i].href || "");
      if (pg === "osd" && !cmdA) cmdA = links[i];
      if (pg === "position-records" && !posA) posA = links[i];
    }
    function setActive(anchor, on) {
      if (!anchor) return;
      var li = anchor.closest("li.nav_link");
      if (!li) return;
      if (on) li.classList.add("active");
      else li.classList.remove("active");
    }
    setActive(cmdA, page === "osd");
    setActive(posA, page === "position-records");
  }

  function promoteWorkTrackerNav() {
    var nav = document.querySelector(".sidebar-navbar");
    if (!nav || nav.getAttribute("data-pts-wt-top") === "1") return;

    var awardsBtn = nav.querySelector('button[data-bs-toggle="collapse"][href="#nc-a"], button[title="Expand Awards"]');
    if (!awardsBtn) return;
    var awardsLi = awardsBtn.closest("li.nav_link");
    if (!awardsLi) return;

    var submenu = awardsLi.querySelector("#nc-a") || awardsLi.querySelector("ul.collapse, ul.list-unstyled");
    var childA = submenu ? submenu.querySelector('a[href*="page=work-tracker"]') : null;

    var existingTop = null;
    var links = nav.querySelectorAll('a[href*="page=work-tracker"]');
    for (var i = 0; i < links.length; i++) {
      var li = links[i].closest("li.nav_link");
      if (!li || li.classList.contains("child") || li === awardsLi) continue;
      existingTop = links[i];
      break;
    }

    if (existingTop) {
      if (childA) {
        var leftover = childA.closest("li.nav_link");
        if (leftover && leftover.parentNode) leftover.parentNode.removeChild(leftover);
      }
      nav.setAttribute("data-pts-wt-top", "1");
      markWorkTrackerNavActive();
      return;
    }

    if (!childA) return;

    var childLi = childA.closest("li.nav_link");
    var clip = childA.querySelector("i");
    var href = childA.getAttribute("href") || "index.php?page=work-tracker";

    var wtLi = document.createElement("li");
    wtLi.className = "nav_link";
    var wtLink = document.createElement("a");
    wtLink.href = href;
    wtLink.setAttribute("title", "Work Tracker");
    wtLink.setAttribute("aria-label", "Work Tracker");
    var wtIcon = document.createElement("i");
    wtIcon.className = clip && clip.className ? clip.className : "fa-solid fa-clipboard-list";
    wtIcon.setAttribute("aria-hidden", "true");
    var wtSpan = document.createElement("span");
    wtSpan.textContent = "Work Tracker";
    wtLink.appendChild(wtIcon);
    wtLink.appendChild(document.createTextNode(" "));
    wtLink.appendChild(wtSpan);
    wtLi.appendChild(wtLink);
    if (awardsLi.nextSibling) awardsLi.parentNode.insertBefore(wtLi, awardsLi.nextSibling);
    else awardsLi.parentNode.appendChild(wtLi);
    if (childLi && childLi.parentNode) childLi.parentNode.removeChild(childLi);

    nav.setAttribute("data-pts-wt-top", "1");
    markWorkTrackerNavActive();
  }

  function markWorkTrackerNavActive() {
    var nav = document.querySelector(".sidebar-navbar");
    if (!nav) return;
    var on = currentPage() === "work-tracker";
    var links = nav.querySelectorAll('a[href*="page=work-tracker"]');
    for (var i = 0; i < links.length; i++) {
      var li = links[i].closest("li.nav_link");
      if (!li) continue;
      if (on) li.classList.add("active");
      else li.classList.remove("active");
    }
  }

  function init() {
    restructureCommandNav();
    promoteWorkTrackerNav();
    enhanceToggle();
    enhanceLock();
    enhanceIcons();
    enhanceSidebar();
    addMissingSidebarLinks();
    addScrim();
    addThemePicker();
    syncToggle();
    document.addEventListener("keydown", onKeydown);
    if (window.MutationObserver) {
      var obs = new MutationObserver(syncToggle);
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
  }

  // Beta-only feature: registered here, started by the Beta controller below.
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();

/* ---------------------------------------------------------------------------
   Shared office seals — one acronym-to-file map for profile Office cells,
   homepage Top Offices, and Work Tracker "Top Office" tiles.
   Files live at images/seals/{key}.png. No match = caller keeps its icon.
   --------------------------------------------------------------------------- */
(function (w) {
  "use strict";
  if (w.__ptsOfficeSeals) return;

  var SEAL_FILE = {
    JDT: 1, JSD: 1, NSC: 1, OSD: 1, OCJCS: 1, OGSA: 1, OJAG: 1, OJFD: 1, OJSIG: 1,
    OME: 1, OMP: 1, OPA: 1, OSPC: 1, SOCOM: 1, Titans: 1
  };
  var SEAL_ALIAS = {
    OISA: "OGSA",
    JSC: "JSD",
    "OOT&E": "OME",
    OOTE: "OME",
    USSOCOM: "SOCOM",
    "OSP&C": "OSPC",
    OSPC: "OSPC",
    TITANS: "Titans"
  };

  function fileKey(code) {
    var raw = String(code || "").replace(/&amp;/g, "&").trim();
    if (!raw) return "";
    var alias = SEAL_ALIAS[raw] || SEAL_ALIAS[raw.toUpperCase()];
    if (alias) return alias;
    if (SEAL_FILE[raw]) return raw;
    var up = raw.toUpperCase();
    for (var k in SEAL_FILE) {
      if (k.toUpperCase() === up) return k;
    }
    return "";
  }

  function sealSrc(code) {
    var key = fileKey(code);
    if (!key) return "";
    return "images/seals/" + key + ".png";
  }

  function ensureStyles() {
    if (document.getElementById("pts-office-seals")) return;
    var el = document.createElement("style");
    el.id = "pts-office-seals";
    el.textContent = [
      "html.pts-beta .lb-office .pts-office-seal {",
      "  display: block;",
      "  width: 100%;",
      "  height: 100%;",
      "  object-fit: contain;",
      "  padding: 0.22rem;",
      "  box-sizing: border-box;",
      "  background: none;",
      "  border: 0;",
      "}",
      "html.pts-beta .lb-office.has-seal > i { display: none; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(el);
  }

  /* Put a seal image in an existing .lb-office tile. On 404 the current
     icon (already in the tile) stays visible. */
  function fillTile(tile, code) {
    var src = sealSrc(code);
    if (!src || !tile || tile.querySelector(".pts-office-seal")) return false;
    ensureStyles();
    var img = document.createElement("img");
    img.className = "pts-office-seal";
    img.src = src;
    img.alt = "";
    img.decoding = "async";
    img.loading = "lazy";
    img.addEventListener("error", function () {
      tile.classList.remove("has-seal");
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    tile.classList.add("has-seal");
    tile.appendChild(img);
    return true;
  }

  w.__ptsOfficeSeals = {
    fileKey: fileKey,
    sealSrc: sealSrc,
    fillTile: fillTile,
    ensureStyles: ensureStyles
  };
})(window);

/* ---------------------------------------------------------------------------
   Beta: homepage leaderboards (Top Performers, High Achievers, Top Offices).
   Data comes from the public Standard of Work page (same origin), parsed in
   the browser, so the numbers always match the Work Tracker exactly. The
   server-rendered leaderboard stays in the page as the instant first paint and
   as the fallback if the fetch fails. Cached per tab for 10 minutes.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var SOW_URL = "index.php?page=work-tracker&mode=sow";
  var CACHE_KEY = "usdf-pts-lb-v1";
  var TTL = 10 * 60 * 1000;
  var IMAGER = "https://www.habbo.com/habbo-imaging/avatarimage";
  var uid = 0;

  var BOARDS = [
    { id: "tp", title: "Top Performers", tab: "Performers", icon: "fa-solid fa-chart-line", unit: "pts", more: "View all top performers" },
    { id: "ha", title: "High Achievers", tab: "Achievers", icon: "fa-solid fa-star", unit: "AP", more: "View all high achievers" },
    { id: "to", title: "Top Offices", tab: "Offices", icon: "fa-solid fa-building-shield", unit: "avg", more: "View all office standings" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function txt(n) { return String((n && n.textContent) || "").replace(/\s+/g, " ").trim(); }
  function num(s) { var m = String(s || "").match(/-?\d+(?:\.\d+)?/); return m ? m[0] : ""; }
  function ord(i) { return ["1st", "2nd", "3rd"][i] || (i + 1) + "th"; }
  function sourceUrl() { return window.PTS_LB_URL || SOW_URL; }

  /* ---------- parsing the SoW page ---------- */
  function findTitle(doc, label) {
    var hs = doc.querySelectorAll("h3.leaderboard-title, .leaderboard-title");
    for (var i = 0; i < hs.length; i++) {
      if (txt(hs[i]).toLowerCase().indexOf(label.toLowerCase()) !== -1) return hs[i];
    }
    return null;
  }
  function nextMatching(el, test) {
    var n = el && el.nextElementSibling;
    while (n) { if (test(n)) return n; n = n.nextElementSibling; }
    return null;
  }
  function parsePeople(doc, label) {
    var h = findTitle(doc, label);
    if (!h) return null;
    var box = nextMatching(h, function (n) { return n.tagName === "TABLE" || !!n.querySelector("table"); });
    var table = box && (box.tagName === "TABLE" ? box : box.querySelector("table"));
    if (!table) return null;
    var out = [];
    var rows = table.querySelectorAll("tr");
    for (var i = 0; i < rows.length && out.length < 3; i++) {
      var a = rows[i].querySelector('a[href*="page=sailor"]');
      var tds = rows[i].querySelectorAll("td");
      if (!a || tds.length < 3) continue;
      out.push({ name: txt(a), href: a.getAttribute("href"), value: num(txt(tds[2])) });
    }
    return out.length ? out : null;
  }
  function parseOffices(doc) {
    var h = findTitle(doc, "Top Office");
    var box = h && nextMatching(h, function (n) { return n.classList.contains("to-table"); });
    if (!box) return null;
    var out = [];
    var rows = box.children;
    for (var i = 0; i < rows.length && out.length < 3; i++) {
      var nameEl = rows[i].querySelector("h1, .fs-4");
      var strongs = rows[i].querySelectorAll("strong");
      if (!nameEl || strongs.length < 1) continue;
      var officeName = txt(nameEl);
      if (/^(OSEAC|OSAJCS)$/i.test(officeName) || /Senior Enlisted Advisor/i.test(officeName)) continue;
      out.push({ name: officeName, value: num(txt(strongs[0])), total: strongs[1] ? num(txt(strongs[1])) : "" });
    }
    return out.length ? out : null;
  }
  function parse(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var period = doc.querySelector('a.dropdown-item.active[href*="current_period"]');
    var data = {
      period: period ? txt(period) : "",
      tp: parsePeople(doc, "Top Performers"),
      ha: parsePeople(doc, "High Achievers"),
      to: parseOffices(doc)
    };
    return (data.tp || data.ha || data.to) ? data : null;
  }

  function load(cb) {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && c.t && Date.now() - c.t < TTL && c.d) return cb(c.d);
    } catch (e) {}
    var xhr = new XMLHttpRequest();
    xhr.open("GET", sourceUrl(), true);
    xhr.timeout = 10000;
    xhr.onload = function () {
      if ((xhr.status >= 200 && xhr.status < 300) || (xhr.status === 0 && xhr.responseText)) {
        var d = null;
        try { d = parse(xhr.responseText); } catch (e) {}
        if (d) { try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }
        cb(d);
      } else cb(null);
    };
    xhr.onerror = xhr.ontimeout = function () { cb(null); };
    try { xhr.send(); } catch (e) { cb(null); }
  }

  /* ---------- rendering ---------- */
  function face(name) {
    var wrap = document.createElement("span");
    wrap.className = "lb-face";
    wrap.setAttribute("aria-hidden", "true");
    wrap.setAttribute("data-initial", (name || "?").charAt(0).toUpperCase());
    var img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 54;
    img.height = 62;
    img.src = IMAGER + "?user=" + encodeURIComponent(name) + "&headonly=1&direction=2&head_direction=3&size=l"; /* same file as the roster heads; drawn at exactly 54x62 */
    img.addEventListener("error", function () {
      wrap.classList.add("is-missing");
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    wrap.appendChild(img);
    return wrap;
  }

  function rowsHtmlSkeleton() {
    var h = "";
    for (var i = 0; i < 3; i++) {
      h += '<li class="lb-row is-loading"><span class="lb-medal lb-medal-' + (i + 1) + '">' + (i + 1) + "</span>" +
        '<span class="lb-face"></span><span class="lb-skel"></span><span class="lb-skel lb-skel-sm"></span></li>';
    }
    return h;
  }

  function fillBoard(board, def, items) {
    var list = board.querySelector(".lb-list");
    list.removeAttribute("aria-busy");
    list.innerHTML = "";
    if (!items || !items.length) {
      list.innerHTML = '<li class="lb-empty">Standings are unavailable right now. <a href="' + SOW_URL + '">Open the Work Tracker</a>.</li>';
      return;
    }
    items.forEach(function (it, i) {
      var li = document.createElement("li");
      li.className = "lb-row";
      var medal = '<span class="lb-medal lb-medal-' + (i + 1) + '"><span aria-hidden="true">' + (i + 1) + '</span><span class="pts-beta-sr">' + ord(i) + "</span></span>";
      if (def.id === "to") {
        li.innerHTML = medal +
          '<span class="lb-office" aria-hidden="true"><i class="fa-solid fa-building-shield"></i></span>' +
          '<span class="lb-name"><span class="lb-name-main">' + esc(it.name) + "</span>" +
          (it.total ? '<span class="lb-sub">' + esc(it.total) + " total pts</span>" : "") + "</span>" +
          '<span class="lb-val">' + esc(it.value) + '<small> avg</small></span>';
        var Seals = window.__ptsOfficeSeals;
        if (Seals) Seals.fillTile(li.querySelector(".lb-office"), it.name);
      } else {
        li.innerHTML = medal +
          '<a class="lb-name" href="' + esc(it.href || "#") + '"><span class="lb-name-main">' + esc(it.name) + "</span></a>" +
          '<span class="lb-val">' + esc(it.value) + "<small> " + def.unit + "</small></span>";
        li.insertBefore(face(it.name), li.children[1]);
      }
      list.appendChild(li);
    });
  }

  function setupTabs(panel) {
    var tablist = panel.querySelector(".lb-tabs");
    var tabs = [].slice.call(tablist.querySelectorAll(".lb-tab"));
    var boards = [].slice.call(panel.querySelectorAll(".lb-board"));
    var mq = window.matchMedia("(max-width: 767.98px)");
    var active = 0;

    function select(i, focus) {
      active = i;
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (mq.matches) boards[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    function apply() {
      if (mq.matches) {
        tablist.hidden = false;
        tablist.setAttribute("role", "tablist");
        boards.forEach(function (b, j) {
          b.setAttribute("role", "tabpanel");
          b.setAttribute("aria-labelledby", tabs[j].id);
          b.tabIndex = 0;
        });
        tabs.forEach(function (t) { t.setAttribute("role", "tab"); });
        select(active, false);
      } else {
        tablist.hidden = true;
        boards.forEach(function (b, j) {
          b.removeAttribute("role");
          b.removeAttribute("tabindex");
          b.setAttribute("aria-labelledby", b.getAttribute("data-heading"));
          b.hidden = false;
        });
      }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var k = e.key;
        if (k === "ArrowRight" || k === "ArrowLeft" || k === "Home" || k === "End") {
          e.preventDefault();
          var n = k === "Home" ? 0 : k === "End" ? tabs.length - 1 :
            (i + (k === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          select(n, true);
        }
      });
    });
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else if (mq.addListener) mq.addListener(apply);
    apply();
  }

  function init() {
    var don = document.querySelector(".hero .donations");
    if (!don || don.querySelector(".lb-panel")) return;

    // Instant first paint for Top Performers from the server-rendered list
    var initial = [];
    [].slice.call(don.querySelectorAll("a.donation")).slice(0, 3).forEach(function (a) {
      initial.push({ name: txt(a.querySelector(".donation-name")), href: a.getAttribute("href"), value: num(txt(a.querySelector(".donation-amount"))) });
    });

    var p = ++uid;
    var panel = document.createElement("section");
    panel.className = "lb-panel";
    panel.setAttribute("aria-labelledby", "lb-title-" + p);
    var tabsHtml = "", boardsHtml = "";
    BOARDS.forEach(function (b, i) {
      var tid = "lb-tab-" + b.id + "-" + p, hid = "lb-h-" + b.id + "-" + p, bid = "lb-board-" + b.id + "-" + p;
      tabsHtml += '<button type="button" class="lb-tab" id="' + tid + '" aria-controls="' + bid + '" aria-selected="' + (i === 0) + '">' +
        '<i class="' + b.icon + '" aria-hidden="true"></i> ' + b.tab + "</button>";
      boardsHtml += '<section class="lb-board lb-board-' + b.id + '" id="' + bid + '" aria-labelledby="' + hid + '" data-heading="' + hid + '">' +
        '<div class="lb-board-head"><span class="lb-ico" aria-hidden="true"><i class="' + b.icon + '"></i></span>' +
        '<h3 class="lb-board-title" id="' + hid + '">' + b.title + "</h3></div>" +
        '<ol class="lb-list" aria-busy="true">' + rowsHtmlSkeleton() + "</ol>" +
        '<a class="lb-more" href="' + SOW_URL + '">View all<span class="pts-beta-sr"> ' + b.title.toLowerCase() + "</span>" +
        ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></section>';
    });
    panel.innerHTML =
      '<header class="lb-head"><div class="lb-head-text"><span class="lb-kicker">Standard of Work<span class="lb-period"></span></span>' +
      '<h2 class="lb-title" id="lb-title-' + p + '">Leaderboards</h2></div>' +
      '<a class="lb-open" href="' + SOW_URL + '">Open Work Tracker <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></header>' +
      '<div class="lb-tabs" aria-label="Leaderboards" hidden>' + tabsHtml + "</div>" +
      '<div class="lb-boards">' + boardsHtml + "</div>";

    don.classList.add("has-lb");
    don.insertBefore(panel, don.firstChild);
    setupTabs(panel);

    var boards = panel.querySelectorAll(".lb-board");
    if (initial.length) fillBoard(boards[0], BOARDS[0], initial);

    load(function (d) {
      if (!d) {
        if (!initial.length) fillBoard(boards[0], BOARDS[0], null);
        fillBoard(boards[1], BOARDS[1], null);
        fillBoard(boards[2], BOARDS[2], null);
        return;
      }
      if (d.period) panel.querySelector(".lb-period").textContent = " · " + d.period;
      fillBoard(boards[0], BOARDS[0], d.tp || initial);
      fillBoard(boards[1], BOARDS[1], d.ha);
      fillBoard(boards[2], BOARDS[2], d.to);
    });
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();

/* ---------------------------------------------------------------------------
   Shared branch icons — official USDF Habbo badges (album1584):
     US076 Army, US077 Air Force, US078 Navy, US079 Marines.
   Used on council index + detail, Work Tracker, profile pills, homepage
   branch filters, and Command (OSD) cards. Display names are not changed.
   Civilian / Coast Guard have no icon. Idempotent: decorate() will not
   insert a second badge.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";
  var BADGE_BASE = "https://cdn.habboassets.com/images.habbo.com/c_images/album1584/";
  var ICONS = {
    navy: BADGE_BASE + "US078.gif",
    marines: BADGE_BASE + "US079.gif",
    army: BADGE_BASE + "US076.gif",
    airforce: BADGE_BASE + "US077.gif"
  };
  var CODE = { "0": "navy", "1": "marines", "2": "army", "3": "airforce" };

  function keyFrom(text, cls) {
    var s = (String(cls || "") + " " + String(text || "")).toLowerCase().replace(/[_-]+/g, " ");
    if (/\bair\s*force\b|\bairforce\b|\busaf\b/.test(s)) return "airforce";
    if (/\bmarines?\b|\busmc\b|marine corps/.test(s)) return "marines";
    if (/\barmy\b/.test(s)) return "army";
    if (/\bnavy\b/.test(s)) return "navy";
    return "";
  }

  function ensureStyles() {
    if (document.getElementById("pts-branch-icons")) return;
    var s = document.createElement("style");
    s.id = "pts-branch-icons";
    s.textContent = [
      "html.pts-beta .pts-bicon {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  width: 1.5rem;",
      "  height: 1.5rem;",
      "  border-radius: 0;",
      "  background: transparent;",
      "  flex: 0 0 auto;",
      "  line-height: 0;",
      "  vertical-align: middle;",
      "}",
      "html.pts-beta img.pts-bicon-img {",
      "  display: block;",
      "  width: 100%;",
      "  height: 100%;",
      "  object-fit: contain;",
      "  image-rendering: pixelated !important;",
      "}",
      "html.pts-beta .pts-bicon--lg { width: 2.5rem; height: 2.5rem; }",
      "html.pts-beta .pts-bicon--sm { width: 1.25rem; height: 1.25rem; }",
      "html.pts-beta .page-branch-council h1.pts-bicon-title {",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  gap: 0.7rem;",
      "}",
      "html.pts-beta .pd-chip-row .pd-chip.pts-bicon-chip {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.4rem;",
      "}",
      "html.pts-beta .pf-branch.pts-bicon-pill {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.32rem;",
      "}",
      "html.pts-beta .pf-branch.pts-bicon-pill .pts-bicon { width: 1.125rem; height: 1.125rem; }",
      "html.pts-beta #pills-Branch .nav-link.pts-bicon-tab {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.4rem;",
      "}",
      "html.pts-beta #filters .dropdown-item.pts-bicon-item,",
      "html.pts-beta .filters-viewing span.pts-bicon-view {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.45rem;",
      "}",
      "html.pts-beta .pd-grid--councils .pd-card-icon .pts-bicon,",
      "html.pts-beta .pd-hub .pd-grid--councils .pd-card-icon .pts-bicon {",
      "  width: 2.5rem;",
      "  height: 2.5rem;",
      "}",
      "html.pts-beta .lb-office .pts-bicon { width: 32px; height: 32px; }",
      "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev .pts-bicon { width: 1.25rem; height: 1.25rem; }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(s);
  }

  function iconEl(key, size) {
    if (!ICONS[key]) return null;
    var wrap = document.createElement("span");
    wrap.className = "pts-bicon pts-bicon--" + key + (size ? " pts-bicon--" + size : "");
    wrap.setAttribute("aria-hidden", "true");
    var img = document.createElement("img");
    img.className = "pts-bicon-img";
    img.src = ICONS[key];
    img.alt = "";
    img.width = 40;
    img.height = 40;
    img.decoding = "async";
    img.draggable = false;
    img.style.imageRendering = "pixelated";
    wrap.appendChild(img);
    return wrap;
  }

  function iconHtml(key, size) {
    if (!ICONS[key]) return "";
    var sz = size ? " pts-bicon--" + size : "";
    return '<span class="pts-bicon pts-bicon--' + key + sz + '" aria-hidden="true">' +
      '<img class="pts-bicon-img" src="' + ICONS[key] + '" alt="" width="40" height="40" decoding="async" draggable="false" style="image-rendering:pixelated">' +
      "</span>";
  }

  function decorate(el, key, size) {
    if (!el || !ICONS[key]) return null;
    var kids = el.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].classList && kids[i].classList.contains("pts-bicon")) return null;
    }
    var ic = iconEl(key, size);
    if (!ic) return null;
    ensureStyles();
    el.insertBefore(ic, el.firstChild);
    return ic;
  }

  window.__ptsBranchIcons = {
    ICONS: ICONS,
    CODE: CODE,
    keyFrom: keyFrom,
    ensureStyles: ensureStyles,
    iconEl: iconEl,
    iconHtml: iconHtml,
    decorate: decorate
  };
})();

/* ---------------------------------------------------------------------------
   Beta: condensed sailor profile (index.php?page=sailor&s_id=N).
   Rebuilds the server-rendered profile into an ID-card header, a key-facts
   strip, a visible service-record timeline (positions + promotions) and tabbed
   FEAT / history records. It only re-arranges what the page already has; the
   timeline reads the same public sailor_data_loader.php responses the
   "Positional Records" / "Personnel" tabs already load. Original markup stays
   in the page (hidden) so classic and the opt-out reload are untouched.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var LOADER = "sailor_data_loader.php";
  var IMAGER = "https://www.habbo.com/habbo-imaging/avatarimage";
  var SHOW_FIRST = 5;

  /* Timeline tag colour. Promotion = gold (up). Honorable / honourable
     discharge and Retired / Retirement = success green (good). Any other
     discharge (Dishonorable, Executive, generic/General, etc.), demotion,
     revoke, or strip = coral (down). "Dishonorable" contains "honorable",
     so check it first. */
  function promoKind(type) {
    var t = String(type || "");
    /* Labels come from sailor_data_loader (log.type) / log_type_to_string:
       p=Promotion, d=Demotion, a=Adjustment, x=Retired,
       q=Honorable Discharge, m=Discharge, f=Dishonorable Discharge,
       e=Executive Discharge, w=AWOL, n=NEVER REHIRE. */
    if (/\bawol\b/i.test(t)) return "awol";
    if (/never\s*rehire/i.test(t)) return "never";
    if (/dishonou?rable/i.test(t)) return "dd";
    if (/executive/i.test(t) && /discharg/i.test(t)) return "exec";
    if (/honou?rable/i.test(t) && /discharg/i.test(t)) return "good";
    if (/\bretir(?:ed|ement)\b/i.test(t)) return "retire";
    if (/\badjust/i.test(t)) return "adjust";
    if (/demot/i.test(t)) return "demote";
    if (/promot/i.test(t)) return "up";
    if (/discharg|revok|strip/i.test(t)) return "down";
    return "other";
  }
  function promoIcon(kind) {
    return {
      up: "fa-solid fa-angles-up",
      demote: "fa-solid fa-angles-down",
      adjust: "fa-solid fa-arrow-right-arrow-left",
      retire: "fa-solid fa-star",
      good: "fa-solid fa-circle-check",
      down: "fa-solid fa-right-from-bracket",
      dd: "fa-solid fa-ban",
      exec: "fa-solid fa-gavel",
      awol: "fa-solid fa-user-clock",
      never: "fa-solid fa-ban"
    }[kind] || "";
  }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var BRANCHES = { navy: "Navy", marines: "Marine Corps", army: "Army", airforce: "Air Force", coastguard: "Coast Guard", civilian: "Civilian" };
  var uid = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function txt(n) { return String((n && n.textContent) || "").replace(/\s+/g, " ").trim(); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function nid(p) { uid += 1; return "pf-" + p + "-" + uid; }

  /* "28th March 2015" -> Date */
  function parseDate(s) {
    var m = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/.exec(String(s || ""));
    if (!m) return null;
    var mi = MONTHS.indexOf(m[2].slice(0, 3));
    if (mi < 0) return null;
    return new Date(+m[3], mi, +m[1]);
  }
  function fmtDate(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() : ""; }
  function fmtMonth(d) { return d ? MONTHS[d.getMonth()] + " " + d.getFullYear() : ""; }
  function iso(d) {
    if (!d) return "";
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function duration(a, b) {
    if (!a || !b) return "";
    var days = Math.round((b - a) / 86400000);
    if (days < 0) return "";
    if (days < 31) return days + (days === 1 ? " day" : " days");
    var months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0);
    if (months < 1) months = 1;
    var y = Math.floor(months / 12), mo = months % 12;
    var out = [];
    if (y) out.push(y + (y === 1 ? " yr" : " yrs"));
    if (mo) out.push(mo + (mo === 1 ? " mo" : " mos"));
    return out.join(" ");
  }

  /* ---------- reading the server-rendered profile ---------- */
  function cardMap(root) {
    var map = {};
    var cards = root.querySelectorAll(".profile-info .card");
    for (var i = 0; i < cards.length; i++) {
      var t = txt(cards[i].querySelector(".card-title"));
      var body = cards[i].querySelector(".card-body");
      if (t && body) map[t.toLowerCase()] = { title: t, body: body, card: cards[i] };
    }
    return map;
  }
  /* visible text of a card body, ignoring modals/buttons */
  function bodyText(body) {
    if (!body) return "";
    var c = body.cloneNode(true);
    var junk = c.querySelectorAll(".modal, a, button, .rst-data, [data-bs-toggle='tooltip']");
    for (var i = 0; i < junk.length; i++) junk[i].parentNode && junk[i].parentNode.removeChild(junk[i]);
    return txt(c);
  }
  function userId(root) {
    var b = root.querySelector("[onclick*=\"loadData('get_logs'\"], [onclick*=\"loadData('get_feats'\"]");
    var m = b && /,'(\d+)'\)/.exec(b.getAttribute("onclick"));
    if (m) return m[1];
    m = /[?&]s_id=(\d+)/.exec(location.search);
    return m ? m[1] : "";
  }
  function loaderUrl(query, param, id) {
    if (window.PTS_LOADER_LOCAL) return window.PTS_LOADER_LOCAL + id + "_" + param + ".html"; /* preview only */
    return LOADER + "?query=" + encodeURIComponent(query) + "&param=" + encodeURIComponent(param) + "&user_id=" + encodeURIComponent(id);
  }
  function get(url, cb) {
    try {
      var x = new XMLHttpRequest();
      x.open("GET", url, true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) return;
        if ((x.status === 200 || (x.status === 0 && x.responseText)) && x.responseText) cb(null, x.responseText);
        else cb(new Error("HTTP " + x.status));
      };
      x.send();
    } catch (e) { cb(e); }
  }
  function rowsOf(html) {
    var doc = new DOMParser().parseFromString("<div>" + html + "</div>", "text/html");
    return [].slice.call(doc.querySelectorAll("tbody tr"));
  }
  function parsePositions(html) {
    var out = [];
    rowsOf(html).forEach(function (tr) {
      var td = tr.querySelectorAll("td");
      if (td.length < 4) return;
      var endTxt = txt(td[3]);
      var present = /present/i.test(endTxt);
      out.push({
        abbr: tr.getAttribute("title") || tr.getAttribute("data-bs-original-title") || "",
        name: txt(td[1]),
        start: parseDate(txt(td[2])), startTxt: txt(td[2]),
        end: present ? null : parseDate(endTxt), endTxt: endTxt,
        present: present
      });
    });
    out.sort(function (a, b) {
      if (a.present !== b.present) return a.present ? -1 : 1;
      return (b.start || 0) - (a.start || 0);
    });
    return out;
  }
  function parsePersonnel(html) {
    var out = [];
    rowsOf(html).forEach(function (tr) {
      var td = tr.querySelectorAll("td");
      if (td.length < 6) return;
      var a = td[4].querySelector("a");
      out.push({
        type: txt(td[1]), from: txt(td[2]), to: txt(td[3]),
        officer: txt(td[4]), officerHref: a ? a.getAttribute("href") : "",
        date: parseDate(txt(td[5])), dateTxt: txt(td[5]),
        reason: String(tr.getAttribute("title") || "").replace(/^[\s"“”']+|[\s"“”']+$/g, "")
      });
    });
    return out;
  }

  /* ---------- small builders ---------- */
  function wireNoteToggles(root) {
    if (!root) return;
    [].forEach.call(root.querySelectorAll(".pf-tl-note"), function (p) {
      if (p.dataset.wired) return;
      var item = p.closest(".pf-tl-item");
      if (item && item.hidden) return;
      /* only offer More when the 2-line clamp actually truncates */
      if (p.scrollHeight <= p.clientHeight + 1) return;
      p.dataset.wired = "1";
      if (!p.id) p.id = nid("note");
      var btn = el("button", "pf-note-more", "More");
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", p.id);
      btn.addEventListener("click", function () {
        var open = !p.classList.contains("is-open");
        p.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.textContent = open ? "Less" : "More";
      });
      p.parentNode.insertBefore(btn, p.nextSibling);
    });
  }

  function tablist(label, tabs, panelId, onSelect, extraCls) {
    /* tabs: [{id,label,icon}] ; one shared panel, ARIA tab pattern, roving tabindex */
    var list = el("div", "pf-tabs" + (extraCls ? " " + extraCls : ""));
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-label", label);
    var btns = tabs.map(function (t, i) {
      var b = el("button", "pf-tab", (t.icon ? '<i class="' + t.icon + '" aria-hidden="true"></i>' : "") + "<span>" + esc(t.label) + "</span>" + (t.count != null ? '<span class="pf-tab-count">' + esc(t.count) + "</span>" : ""));
      b.type = "button";
      b.id = nid("tab");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", panelId);
      b.setAttribute("aria-selected", "false");
      b.tabIndex = -1;
      b.addEventListener("click", function () { select(i, true); });
      list.appendChild(b);
      return b;
    });
    function select(i, user) {
      btns.forEach(function (b, j) {
        b.setAttribute("aria-selected", j === i ? "true" : "false");
        b.tabIndex = j === i ? 0 : -1;
      });
      var panel = document.getElementById(panelId);
      if (panel) panel.setAttribute("aria-labelledby", btns[i].id);
      onSelect(tabs[i], i, user);
    }
    list.addEventListener("keydown", function (e) {
      var cur = btns.indexOf(document.activeElement);
      if (cur < 0) return;
      var n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (cur + 1) % btns.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (cur - 1 + btns.length) % btns.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = btns.length - 1;
      if (n === null) return;
      e.preventDefault();
      btns[n].focus();
      select(n, true);
    });
    return { el: list, select: select, buttons: btns };
  }

  function fact(label, valueHtml, subHtml, extra) {
    var d = el("div", "pf-fact" + (extra ? " " + extra : ""));
    d.innerHTML = '<dt>' + esc(label) + '</dt><dd><span class="pf-fact-val">' + valueHtml + "</span>" + (subHtml ? '<span class="pf-fact-sub">' + subHtml + "</span>" : "") + "</dd>";
    return d;
  }

  /* ---------- build ---------- */
  function build(section) {
    if (section.querySelector(".pf")) return;
    var title = section.querySelector(".user-title");
    var info = section.querySelector(".profile-info");
    if (!title || !info) return;
    var cards = cardMap(section);
    var id = userId(section);
    var used = {};
    function take(k) { used[k] = 1; return cards[k]; }

    /* identity
       Some profiles decorate the <h1> (extra spans, images) or wrap the Habbo
       <img> in a custom-styled div. The imager user= must be the Habbo name
       only (commas, leading hyphens, etc. are fine if encoded). Prefer the
       user= from the existing imager URL; fall back to the first text node
       after the rank kicker. */
    var h1 = title.querySelector("h1");
    var kicker = txt(h1 && h1.querySelector(".normal"));
    var avatarImg = title.querySelector(".user-img img[src*='habbo-imaging'], .user-img img.media-object, img.media-object");
    var habboName = "";
    if (avatarImg && avatarImg.getAttribute("src")) {
      var um = /[?&]user=([^&]+)/i.exec(avatarImg.getAttribute("src"));
      if (um) {
        try { habboName = decodeURIComponent(um[1].replace(/\+/g, " ")); } catch (e) { habboName = um[1]; }
      }
    }
    var displayName = "";
    var nameExtras = [];
    var customBg = "";
    if (h1) {
      var nameNode = h1.cloneNode(true);
      var k0 = nameNode.querySelector(".normal");
      if (k0) k0.parentNode.removeChild(k0);
      var child = nameNode.firstChild;
      while (child) {
        var next = child.nextSibling;
        if (child.nodeType === 3) {
          var piece = String(child.textContent || "").replace(/\s+/g, " ").trim();
          if (piece && !displayName) displayName = piece;
        } else if (child.nodeType === 1) {
          nameExtras.push(child);
        }
        child = next;
      }
      if (!displayName) displayName = txt(nameNode);
    }
    var name = habboName || displayName;
    var wrap = title.querySelector(".user-img div[style]");
    if (wrap) {
      var st = wrap.getAttribute("style") || "";
      var bg = /background(?:-image)?\s*:\s*url\((['"]?)(.*?)\1\)/i.exec(st);
      if (bg && bg[2]) customBg = bg[2].replace(/&amp;/g, "&");
    }
    var tags = title.querySelector(".user-tags");
    var branchKey = "";
    if (tags) Object.keys(BRANCHES).forEach(function (b) { if (tags.classList.contains(b)) branchKey = b; });

    var rankC = take("rank");
    var rankTxt = rankC ? bodyText(rankC.body) : "";
    var rm = /^([A-Z]{1,4}\d{0,2})\s*-\s*(.+)$/.exec(rankTxt);
    var grade = rm ? rm[1] : "";
    var rankName = rm ? rm[2] : rankTxt;
    var mottoC = take("motto");
    var mottoHtml = mottoC ? mottoC.body.innerHTML.trim() : "";

    var root = el("div", "pf");
    root.id = "pts-profile";

    /* move modals out of the soon-hidden cards so their buttons still work */
    var modals = info.querySelectorAll(".modal");
    for (var mi = 0; mi < modals.length; mi++) root.appendChild(modals[mi]);

    /* ---- hero ---- */
    var hero = el("section", "pf-hero pf-card");
    hero.setAttribute("aria-labelledby", "pf-name");
    var av = el("div", "pf-avatar");
    if (customBg) {
      av.classList.add("pf-avatar--custom");
      av.style.backgroundImage = 'url("' + customBg.replace(/"/g, '\"') + '")';
    }
    av.innerHTML = '<img src="' + IMAGER + "?user=" + encodeURIComponent(name) + '&direction=2&head_direction=3&size=l" alt="" width="128" height="220" loading="eager">';
    var img = av.querySelector("img");
    img.addEventListener("error", function () { av.classList.add("pf-avatar--none"); av.innerHTML = '<span aria-hidden="true">' + esc((name || "?").charAt(0)) + "</span>"; });
    hero.appendChild(av);

    var kickerShow = kicker;
    var kickerKey = String(kicker || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (kickerKey === "secdef") {
      kickerShow = "Secretary of Defense";
    } else if (kickerKey === "depsecdef") {
      kickerShow = "Deputy Secretary of Defense";
    }
    var idb = el("div", "pf-id");
    idb.innerHTML =
      (kickerShow && String(kicker).toLowerCase() !== String(rankName).toLowerCase() ? '<p class="pf-kicker">' + esc(kickerShow) + "</p>" : "") +
      '<h1 id="pf-name" class="pf-name">' + esc(displayName || name) + "</h1>" +
      '<div class="pf-rankline">' +
        (grade ? '<span class="pf-grade" title="Pay grade">' + esc(grade) + "</span>" : "") +
        '<span class="pf-rank">' + esc(rankName) + "</span>" +
        (branchKey ? (function (k) {
          var BI = window.__ptsBranchIcons;
          var ic = BI && BI.ICONS[k];
          if (ic) BI.ensureStyles();
          return '<span class="pf-branch pf-branch--' + k + (ic ? " pts-bicon-pill" : "") + '">' +
            (ic && BI.iconHtml ? BI.iconHtml(k) : "") +
            esc(BRANCHES[k]) + "</span>";
        })(branchKey) : "") +
      "</div>" +
      (mottoHtml ? '<p class="pf-motto"><span class="pf-sr">Motto: </span>' + mottoHtml + "</p>" : "");
    if (nameExtras.length) {
      var nameEl = idb.querySelector("#pf-name");
      if (nameEl) {
        nameEl.appendChild(document.createTextNode(" "));
        nameExtras.forEach(function (n) { nameEl.appendChild(n); });
      }
    }
    if (tags && tags.children.length) {
      var tw = el("div", "pf-tags");
      tw.setAttribute("aria-label", "Badges");
      tw.appendChild(tags);
      idb.appendChild(tw);
    }
    hero.appendChild(idb);

    /* actions */
    var acts = el("div", "pf-actions");
    var posC = take("position");
    var reach = posC && posC.body.querySelector("[data-bs-target='#COFModal'], [data-bs-target]");
    if (reach) {
      var rb = el("button", "pf-btn pf-btn--primary", '<i class="fa-solid fa-envelope" aria-hidden="true"></i><span>Reach out</span>');
      rb.type = "button";
      rb.setAttribute("data-bs-toggle", "modal");
      rb.setAttribute("data-bs-target", reach.getAttribute("data-bs-target"));
      acts.appendChild(rb);
    }
    var offC = take("office");
    var offLink = offC && offC.body.querySelector("a[href]");
    if (offLink) {
      var ob = el("a", "pf-btn", '<i class="fa-solid fa-building-shield" aria-hidden="true"></i><span>View office</span>');
      ob.href = offLink.getAttribute("href");
      acts.appendChild(ob);
    }
    var wtC = take("work tracker");
    var wtView = wtC && wtC.body.querySelector("a[href*='user_records']");
    var wtAdd = wtC && wtC.body.querySelector("a[href*='add_records']");
    if (acts.children.length) hero.appendChild(acts);

    /* facts strip */
    var facts = el("dl", "pf-facts");
    if (posC) facts.appendChild(fact("Position", esc(bodyText(posC.body)) || "—"));
    if (offC) {
      var ot = bodyText(offC.body);
      var om = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(ot);
      facts.appendChild(fact("Office", om ? esc(om[1]) : esc(ot), om ? esc(om[2]) : ""));
    }
    var medC = take("uniform medal");
    if (medC) {
      var mImg = medC.body.querySelector("img");
      var mName = txt(medC.body.querySelector(".medal-name")) || bodyText(medC.body);
      var mm = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(mName);
      facts.appendChild(fact("Uniform medal",
        (mImg ? '<img class="pf-fact-medal" src="' + esc(mImg.getAttribute("src")) + '" alt="">' : "") + esc(mm ? mm[2] : mName),
        mm ? esc(mm[1]) : "", "pf-fact--medal"));
    }
    var joinC = take("join date");
    if (joinC) {
      var jd = parseDate(bodyText(joinC.body));
      facts.appendChild(fact("Joined", jd ? '<time datetime="' + iso(jd) + '">' + esc(fmtDate(jd)) + "</time>" : esc(bodyText(joinC.body))));
    }
    var stC = take("service time");
    if (stC) {
      var st = bodyText(stC.body);
      var dm = /([\d,]+)\s*days/.exec(st), ym = /([\d.]+)\s*years/.exec(st);
      var days = dm ? +dm[1].replace(/,/g, "") : null;
      /* Completed years from the day count (365-day years, floor).
         Do not use toFixed/round: 1,083 days is 2 yrs, not 3.0. */
      var yrs = days != null ? Math.floor(Math.abs(days) / 365) : (ym ? Math.floor(Math.abs(parseFloat(ym[1]))) : null);
      if (days != null && days < 0 && yrs) yrs = -yrs;
      var mos = days != null ? Math.min(11, Math.floor((Math.abs(days) % 365) / 30)) : 0;
      var val;
      if (yrs != null && Math.abs(yrs) >= 1) {
        val = yrs + (Math.abs(yrs) === 1 ? " yr" : " yrs");
        if (mos) val += " " + mos + (Math.abs(mos) === 1 ? " mo" : " mos");
      } else if (days != null) {
        val = days + " days";
      } else {
        val = esc(st);
      }
      var sub = days != null && yrs != null && Math.abs(yrs) >= 1 ? days.toLocaleString("en-US") + " days" : "";
      var rst = stC.body.querySelector(".rst-data");
      var f = fact("Service time", val, sub + (rst ? (sub ? " · " : "") + '<span class="pf-ok">' + esc(txt(rst)) + "</span>" : ""));
      var logBtn = stC.body.querySelector("[data-bs-target='#stLogModal']");
      if (logBtn) {
        var lb = el("button", "pf-icon-btn", '<i class="fa-solid fa-circle-info" aria-hidden="true"></i><span class="pf-sr">Service time logs</span>');
        lb.type = "button";
        lb.title = "Service time logs";
        lb.setAttribute("data-bs-toggle", "modal");
        lb.setAttribute("data-bs-target", "#stLogModal");
        f.querySelector("dd").appendChild(lb);
      }
      facts.appendChild(f);
    }
    if (wtC) {
      var wt = bodyText(wtC.body);
      var pm = /([\d.]+)\s*points/.exec(wt), per = /\(([^)]+)\)/.exec(wt);
      var wv = pm ? pm[1] + ' <small>pts</small>' : esc(wt);
      var wsub = per ? esc(per[1]) : "";
      var wf = fact("Work Tracker", wv, wsub);
      var wdd = wf.querySelector("dd");
      function wtIcon(href, icon, label) {
        var a = el("a", "pf-icon-btn", '<i class="fa-solid ' + icon + '" aria-hidden="true"></i><span class="pf-sr">' + esc(label) + "</span>");
        a.setAttribute("href", href);
        a.title = label;
        return a;
      }
      if (wtAdd && wtView) wdd.style.paddingRight = "2.9rem";
      if (wtAdd) {
        /* Use the server href as-is. Mode, soldier, and view are chosen
           in _sailor_info_blocks.php from the same submit checks as
           work-tracker.php; do not rewrite them here. */
        var addHref = wtAdd.getAttribute("href") || "";
        var addBtn = wtIcon(addHref, "fa-plus-circle", "Add record");
        if (wtView) addBtn.style.right = "1.5rem";
        wdd.appendChild(addBtn);
      }
      if (wtView) wdd.appendChild(wtIcon(wtView.getAttribute("href") || "", "fa-eye", "View records"));
      facts.appendChild(wf);
    }
    /* any card we don't know about yet still shows up */
    Object.keys(cards).forEach(function (k) {
      if (used[k]) return;
      facts.appendChild(fact(cards[k].title, esc(bodyText(cards[k].body)) || "—"));
    });
    hero.appendChild(facts);
    root.appendChild(hero);

    /* ---- grid: service record + side ---- */
    var grid = el("div", "pf-grid");
    var rec = el("section", "pf-card pf-record");
    var recH = nid("h");
    rec.setAttribute("aria-labelledby", recH);
    var recPanel = nid("panel");
    rec.innerHTML = '<div class="pf-card-head"><h2 id="' + recH + '" class="pf-h2"><i class="fa-solid fa-route" aria-hidden="true"></i> Service record</h2><p class="pf-summary" aria-live="polite"></p></div>';
    var panel = el("div", "pf-panel");
    panel.id = recPanel;
    panel.setAttribute("role", "tabpanel");
    panel.tabIndex = 0;
    panel.innerHTML = skeleton();
    var data = { positions: null, personnel: null };
    var recTabs = tablist("Service record", [
      { id: "positions", label: "Positions", icon: "fa-solid fa-sitemap" },
      { id: "personnel", label: "Promotions", icon: "fa-solid fa-angles-up" }
    ], recPanel, function (t) { renderRecord(t.id); });
    rec.querySelector(".pf-card-head").appendChild(recTabs.el);
    rec.appendChild(panel);
    grid.appendChild(rec);

    function renderRecord(which) {
      var summary = rec.querySelector(".pf-summary");
      var d = data[which];
      if (d === null) { panel.innerHTML = skeleton(); summary.textContent = ""; return; }
      if (d === false) {
        panel.innerHTML = '<p class="pf-empty">Couldn’t load this record right now. It’s also under <b>Historical Data</b> below.</p>';
        summary.textContent = "";
        return;
      }
      if (!d.length) {
        panel.innerHTML = '<p class="pf-empty">' + (which === "positions" ? "No command positions on record yet." : "No promotions on record yet.") + "</p>";
        summary.textContent = "";
        return;
      }
      var now = new Date();
      var items = d.map(function (r) {
        if (which === "positions") {
          var dur = duration(r.start, r.present ? now : r.end);
          return '<li class="pf-tl-item' + (r.present ? " is-current" : "") + '">' +
            '<span class="pf-tl-dot" aria-hidden="true"></span>' +
            '<div class="pf-tl-main"><p class="pf-tl-title">' + esc(r.name) +
            (r.abbr ? ' <span class="pf-abbr">' + esc(r.abbr) + "</span>" : "") +
            (r.present ? ' <span class="pf-now">Current</span>' : "") + "</p>" +
            '<p class="pf-tl-meta"><time datetime="' + iso(r.start) + '">' + esc(fmtMonth(r.start) || r.startTxt) + "</time> – " +
            (r.present ? "Present" : '<time datetime="' + iso(r.end) + '">' + esc(fmtMonth(r.end) || r.endTxt) + "</time>") +
            "</p></div>" +
            '<span class="pf-tl-dur">' + esc(dur) + "</span></li>";
        }
        var kind = promoKind(r.type);
        var ic = promoIcon(kind);
        return '<li class="pf-tl-item pf-tl--' + kind + '">' +
          '<span class="pf-tl-dot" aria-hidden="true"></span>' +
          '<div class="pf-tl-main"><p class="pf-tl-title">' + esc(r.to) +
          ' <span class="pf-type pf-type--' + kind + '">' +
          (ic ? '<i class="' + ic + '" aria-hidden="true"></i> ' : "") +
          esc(r.type) + "</span></p>" +
          '<p class="pf-tl-meta">' + (r.from && r.from !== r.to ? "from " + esc(r.from) + " · " : "") +
          (r.officer ? "by " + (r.officerHref ? '<a href="' + esc(r.officerHref) + '">' + esc(r.officer) + "</a>" : esc(r.officer)) : "") + "</p>" +
          (r.reason ? '<p class="pf-tl-note" title="' + esc(r.reason) + '">“' + esc(r.reason) + "”</p>" : "") +
          "</div>" +
          '<span class="pf-tl-dur"><time datetime="' + iso(r.date) + '">' + esc(fmtDate(r.date) || r.dateTxt) + "</time></span></li>";
      });
      var listId = nid("tl");
      var html = '<ol class="pf-tl" id="' + listId + '">' + items.map(function (h, i) {
        return i >= SHOW_FIRST ? h.replace('class="pf-tl-item', 'hidden class="pf-tl-item pf-more') : h;
      }).join("") + "</ol>";
      if (d.length > SHOW_FIRST) {
        html += '<button type="button" class="pf-showmore" aria-expanded="false" aria-controls="' + listId + '"><span>Show all ' + d.length + " " + (which === "positions" ? "positions" : "entries") + '</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>';
      }
      panel.innerHTML = html;
      var more = panel.querySelector(".pf-showmore");
      if (more) more.addEventListener("click", function () {
        var open = more.getAttribute("aria-expanded") !== "true";
        more.setAttribute("aria-expanded", open ? "true" : "false");
        [].forEach.call(panel.querySelectorAll(".pf-more"), function (li) { li.hidden = !open; });
        more.querySelector("span").textContent = open ? "Show fewer" : "Show all " + d.length + " " + (which === "positions" ? "positions" : "entries");
        if (open) wireNoteToggles(panel);
      });
      wireNoteToggles(panel);
      if (which === "positions") {
        var cur = d.filter(function (r) { return r.present; }).length;
        var first = d.reduce(function (m, r) { return r.start && (!m || r.start < m) ? r.start : m; }, null);
        summary.textContent = d.length + (d.length === 1 ? " position" : " positions") + (cur ? " · " + cur + " current" : "") + (first ? " · since " + fmtMonth(first) : "");
      } else {
        var ups = d.filter(function (r) { return /promot/i.test(r.type); }).length;
        summary.textContent = d.length + (d.length === 1 ? " entry" : " entries") + (ups ? " · " + ups + " promotion" + (ups === 1 ? "" : "s") : "");
      }
    }
    function skeleton() {
      return '<ol class="pf-tl pf-tl--loading" aria-hidden="true">' + "<li></li><li></li><li></li>" + '</ol><span class="pf-sr">Loading…</span>';
    }

    if (id) {
      var touched = false;
      recTabs.el.addEventListener("click", function () { touched = true; });
      recTabs.el.addEventListener("keydown", function () { touched = true; });
      /* 3 or fewer command positions (and at least one promotion): open on Promotions */
      var maybeSwitch = function () {
        if (touched || !data.positions || data.positions === false) return;
        if (!data.personnel || data.personnel === false || !data.personnel.length) return;
        if (data.positions.length <= 3) recTabs.select(1, false);
      };
      get(loaderUrl("get_logs", "positions", id), function (err, html) {
        data.positions = err ? false : parsePositions(html);
        if (recTabs.buttons[0].getAttribute("aria-selected") === "true") renderRecord("positions");
        maybeSwitch();
      });
      get(loaderUrl("get_logs", "personnel", id), function (err, html) {
        data.personnel = err ? false : parsePersonnel(html);
        if (recTabs.buttons[1].getAttribute("aria-selected") === "true") renderRecord("personnel");
        maybeSwitch();
      });
    } else {
      data.positions = false; data.personnel = false;
    }
    recTabs.select(0, false);

    /* side column */
    var side = el("div", "pf-side");
    var prog = section.querySelector(".usdf-progression");
    if (prog) {
      var pills = [].map.call(prog.querySelectorAll(".list-pill"), function (p) {
        var ok = !!p.querySelector(".bg-success");
        return { name: txt(p.querySelector(".name")) || txt(p), ok: ok };
      });
      var ms = el("section", "pf-card pf-miles");
      var msH = nid("h");
      ms.setAttribute("aria-labelledby", msH);
      ms.innerHTML = '<div class="pf-card-head"><h2 id="' + msH + '" class="pf-h2"><i class="fa-solid fa-flag-checkered" aria-hidden="true"></i> Milestones</h2><p class="pf-summary">' +
        pills.filter(function (p) { return p.ok; }).length + " completed</p></div>" +
        '<ul class="pf-chips">' + pills.map(function (p) {
          var label = p.name.replace(/^(Completed|Passed)\s+/i, "");
          var verb = (/^Passed/i.test(p.name) ? "Passed" : "Completed");
          return '<li class="pf-chip' + (p.ok ? " is-done" : "") + '" title="' + esc(p.name) + '"><i class="fa-solid ' + (p.ok ? "fa-check" : "fa-hourglass-half") + '" aria-hidden="true"></i><span class="pf-sr">' + esc(p.ok ? verb : "Not yet") + " </span>" + esc(label) + "</li>";
        }).join("") + "</ul>";
      side.appendChild(ms);

      /* Longest-serving factoid (one lightweight request, only on a profile with a Milestones card) */
      if (id) get("index.php?page=position-records&longest_for=" + encodeURIComponent(id), function (err, html) {
        if (err) return;
        var m = /<!--PTS-LONGEST (\[[\s\S]*?\]) -->/.exec(html);
        var list = [];
        try { list = m ? JSON.parse(m[1]) : []; } catch (e) { list = []; }
        list = list.filter(function (r) { return r && r.a && r.d > 0; });
        if (!list.length || !ms.parentNode) return;
        if (!document.getElementById("pts-longest-style")) {
          var st = document.createElement("style");
          st.id = "pts-longest-style";
          st.textContent = [
            "html.pts-beta .pf-trophies { list-style: none; margin: -0.35rem 0 0; padding: 0 1.1rem 1rem; display: flex; flex-direction: column; gap: 0.4rem; }",
            "html.pts-beta .pf-trophy { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem 0.75rem 0.5rem 0.5rem; border-radius: var(--ui-radius-sm); border: 1px solid var(--ui-line-strong); background: var(--ui-gold-dim); color: var(--ui-text-strong); font-size: 0.82rem; line-height: 1.35; }",
            "html.pts-beta .pf-trophy i { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 1.7rem; height: 1.7rem; border-radius: 50%; font-size: 0.78rem; background: var(--ui-gold); color: var(--ui-btn-text); }",
            "html.pts-beta .pf-trophy strong { font-weight: 700; }",
            "html.pts-beta .pf-trophy .pf-trophy-ico { flex: 0 0 auto; width: 40px; height: 40px; image-rendering: pixelated !important; margin: -0.3rem 0; }",
            "@media (max-width: 767.98px) { html.pts-beta .pf-trophies { padding-left: 0.9rem; padding-right: 0.9rem; } }"
          ].join("\n");
          document.head.appendChild(st);
        }
        var rows = list.map(function (r) {
          var days = Number(r.d).toLocaleString("en-US") + (r.d === 1 ? " day" : " days");
          var tip = (r.t > 1 ? "Total across " + r.t + " terms" : "Single term") + (r.n > 1 ? " · tied with " + (r.n - 1) + " other" + (r.n > 2 ? "s" : "") : "");
          return '<li class="pf-trophy" title="' + esc(tip) + '"><img class="pf-trophy-ico" src="https://cdn.habboassets.com/images.habbo.com/c_images/album1584/UK252.gif" width="40" height="40" alt="" aria-hidden="true"><span>Longest serving <strong>' + esc(r.a) + "</strong> in USDF History" + (r.n > 1 ? " (tied)" : "") + " at <strong>" + days + "</strong></span></li>";
        }).join("");
        var ul = ms.querySelector("ul.pf-trophies");
        if (!ul) {
          ul = el("ul", "pf-trophies");
          var chips = ms.querySelector(".pf-chips");
          if (chips && chips.nextSibling) ms.insertBefore(ul, chips.nextSibling); else ms.appendChild(ul);
        }
        ul.insertAdjacentHTML("beforeend", rows);
      });
    }
    var medals = section.querySelector(".user-medals");
    var mc = medals && medals.querySelector(".medal-container");
    if (mc) {
      var count = mc.querySelectorAll(".medal").length;
      var md = el("section", "pf-card pf-medals");
      var mdH = nid("h");
      md.setAttribute("aria-labelledby", mdH);
      md.innerHTML = '<div class="pf-card-head"><h2 id="' + mdH + '" class="pf-h2"><i class="fa-solid fa-medal" aria-hidden="true"></i> Medals</h2><p class="pf-summary">' + count + (count === 1 ? " award" : " awards") + ' · hover or tap a ribbon for details</p></div>';
      md.appendChild(mc);
      side.appendChild(md);
    }
    var bio = section.querySelector(".user-bio");
    var bc = bio && bio.querySelector(".bio-container");
    if (bc) {
      var bioModal = bc.querySelector(".modal");
      var bioText = (function () { var c = bc.cloneNode(true); [].forEach.call(c.querySelectorAll(".modal, a"), function (n) { n.parentNode.removeChild(n); }); return txt(c); })();
      var full = bioModal ? txt(bioModal.querySelector(".modal-body")) : "";
      if (bioModal) root.appendChild(bioModal);
      if (bioText || full) {
        var bs = el("section", "pf-card pf-bio");
        var bH = nid("h");
        bs.setAttribute("aria-labelledby", bH);
        bs.innerHTML = '<div class="pf-card-head"><h2 id="' + bH + '" class="pf-h2"><i class="fa-solid fa-feather" aria-hidden="true"></i> Biography</h2></div><p class="pf-bio-text">' + esc(bioText || full) + "</p>" +
          (bioModal ? '<button type="button" class="pf-link" data-bs-toggle="modal" data-bs-target="#BioModal">Read full biography</button>' : "");
        side.appendChild(bs);
      }
    }
    grid.appendChild(side);
    root.appendChild(grid);

    /* ---- records: FEATs + historical data (same loaders, same containers) ---- */
    var recs = el("div", "pf-records");
    var later = [];
    [
      { box: ".user-feats", out: "#featData", title: "FEATs & trainings", icon: "fa-solid fa-graduation-cap", auto: 0 },
      { box: ".user-admin-logs", out: "#logData", title: "Historical data", icon: "fa-solid fa-clock-rotate-left", auto: 0, lazy: true,
        /* Personnel + Positional Records are already the Service record timeline above */
        skip: /'(personnel|positions)'/ }
    ].forEach(function (cfg) {
      var box = section.querySelector(cfg.box);
      var out = box && box.querySelector(cfg.out);
      var orig = box ? [].slice.call(box.querySelectorAll(".nav-pills button.nav-link[onclick]")) : [];
      if (cfg.skip) orig = orig.filter(function (b) { return !cfg.skip.test(b.getAttribute("onclick")); });
      if (!out || !orig.length) return;
      var card = el("section", "pf-card pf-rec");
      var hId = nid("h");
      card.setAttribute("aria-labelledby", hId);
      var legend = box.querySelector(".legend");
      card.innerHTML = '<div class="pf-card-head"><h2 id="' + hId + '" class="pf-h2"><i class="' + cfg.icon + '" aria-hidden="true"></i> ' + esc(cfg.title) + "</h2></div>";
      if (legend) { legend.classList.add("pf-legend"); card.querySelector(".pf-card-head").appendChild(legend); }
      out.id = out.id; /* keep id: the site's loadData() writes into it */
      out.classList.add("pf-panel", "pf-panel--table");
      out.setAttribute("role", "tabpanel");
      out.tabIndex = 0;
      var tabs = tablist(cfg.title, orig.map(function (b) {
        var t = txt(b);
        return { label: t.charAt(0).toUpperCase() + t.slice(1), btn: b };
      }), out.id, function (t, i, user) {
        t.btn.click(); /* runs the page's own loadData(...) */
      }, "pf-tabs--pills");
      card.querySelector(".pf-card-head").appendChild(tabs.el);
      card.appendChild(out);
      recs.appendChild(card);
      if (cfg.auto != null) later.push(function () {
        if (!cfg.lazy || !("IntersectionObserver" in window)) { tabs.select(cfg.auto, false); return; }
        /* big logs (Administration can be ~0.5 MB): only load once the card is on screen */
        var io = new IntersectionObserver(function (en) {
          if (!en.some(function (x) { return x.isIntersecting; })) return;
          io.disconnect();
          if (!tabs.buttons.some(function (b) { return b.getAttribute("aria-selected") === "true"; })) tabs.select(cfg.auto, false);
        }, { rootMargin: "200px 0px" });
        io.observe(card);
        /* until then: first tab is the tab stop, nothing selected or loaded */
        tabs.buttons[cfg.auto].tabIndex = 0;
        out.innerHTML = '<p class="pf-empty">Loading…</p>';
      });
    });
    root.appendChild(recs);

    section.classList.add("pf-ready");
    section.insertBefore(root, title);
    later.forEach(function (f) { f(); });
  }

  function init() {
    var s = document.querySelector("section.page-sailor");
    if (!s) return;
    try { build(s); } catch (e) { if (window.console) console.warn("[pts-beta] profile", e); }
  }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();



/* ---------------------------------------------------------------------------
   Always on (classic and Beta): hide the OSAJCS / OSEAC office everywhere,
   and hide ICSD (Interactive Combat Simulation Division) the same way,
   except on Work Tracker admin.php?module=18 where ICSD stays visible.
   OSAJCS display name/abbrev is OSEAC.
   People who hold its positions stay visible on the roster and their profiles;
   only the office listing, office page, office field, and office tabs go away.
   A PHP redirect (header.php) should also send the office URL to the homepage.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var CODES = { OSAJCS: true, OSEAC: true, ICSD: true };
  var NAME_RE = /Office of the Senior Enlisted Advisor to the Chairman|\bOSEAC\b|\bOSAJCS\b|Interactive Combat Simulation Division|\bICSD\b/i;
  var OSEAC_CODES = { OSAJCS: true, OSEAC: true };
  var OSEAC_NAME_RE = /Office of the Senior Enlisted Advisor to the Chairman|\bOSEAC\b|\bOSAJCS\b/i;

  function isWtModule18() {
    var params = new URLSearchParams(location.search || "");
    return /(?:^|\/)admin\.php$/i.test(location.pathname)
      && params.get("module") === "18";
  }
  /* ICSD is hidden everywhere OSEAC/OSAJCS are, except Work Tracker
     admin.php?module=18, where ICSD was never part of the existing hide
     pattern and must stay visible. */
  function activeCodes() { return isWtModule18() ? OSEAC_CODES : CODES; }
  function activeNameRe() { return isWtModule18() ? OSEAC_NAME_RE : NAME_RE; }

  function codeOf(v) { return String(v || "").trim().toUpperCase(); }
  function isHiddenCode(v) { return activeCodes()[codeOf(v)] === true; }
  function isHiddenText(v) { return activeNameRe().test(String(v || "")); }
  function hide(el) {
    if (!el || el.nodeType !== 1) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("display", "none", "important");
  }
  function officeFromHref(href) {
    var m = /[?&]office=([^&#]+)/i.exec(String(href || ""));
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function redirectOfficePage() {
    var q = location.search || "";
    var isOfficePage = /(?:^|[?&])page=office(?:&|$)/i.test(q);
    var off = /[?&]office=([^&#]*)/i.exec(q);
    var code = off ? officeFromHref("?office=" + off[1]) : "";
    if (isOfficePage && isHiddenCode(code)) {
      location.replace("/index.php");
      return true;
    }
    var page = document.querySelector(".page-office");
    var h1 = page && page.querySelector("h1");
    if (page && h1 && isHiddenText(h1.textContent)) {
      location.replace("/index.php");
      return true;
    }
    return false;
  }

  function hideOptions(root) {
    var opts = (root || document).querySelectorAll("select option");
    for (var i = 0; i < opts.length; i++) {
      var o = opts[i];
      if (isHiddenCode(o.value) || isHiddenText(o.textContent)) o.remove();
    }
  }

  function hideWorkTracker(root) {
    var doc = root || document;
    var tab = doc.querySelector("#v-pills-OSEAC-tab, button.tab-OSEAC, [data-bs-target='#v-pills-OSEAC']");
    if (tab) {
      var li = tab.closest("li");
      if (li) li.remove();
      else tab.remove();
    }
    var pane = doc.querySelector("#v-pills-OSEAC");
    if (pane) pane.remove();
    var btns = doc.querySelectorAll("[onclick]");
    for (var i = 0; i < btns.length; i++) {
      var oc = btns[i].getAttribute("onclick") || "";
      if (/get_office/i.test(oc) && /OSAJCS|OSEAC/i.test(oc)) {
        var wrap = btns[i].closest("li") || btns[i];
        wrap.remove();
      }
    }
  }

  function hideOfficeTables(root) {
    var doc = root || document;
    var params = new URLSearchParams(location.search);
    var isPendingWorkTracker = /(?:^|\/)admin\.php$/i.test(location.pathname)
      && params.get("module") === "18"
      && !params.has("sub");
    /* Whole office-overview blocks (member table + "while in OSEAC" footer).
       Member rows often do not repeat the office name, so hiding the block
       is safer than matching on each name. */
    var blocks = doc.querySelectorAll("#officeData, [id='officeData']");
    for (var b = 0; b < blocks.length; b++) {
      var html = blocks[b].innerHTML || "";
      var text = blocks[b].textContent || "";
      if (isHiddenText(text) || /office=OSAJCS|office=OSEAC|color-OSEAC/i.test(html)
        || (!isWtModule18() && /office=ICSD|color-ICSD/i.test(html))) hide(blocks[b]);
    }
    /* Any table row/section whose cells name the office (e.g. point-breakdown
       category headings and duty rows). Leave other rows alone. */
    var rows = doc.querySelectorAll("table tr");
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      // Keep the OSEAC heading above its visible pending submissions.
      if (isPendingWorkTracker && tr.cells.length === 1
        && tr.cells[0].colSpan === 7
        && tr.cells[0].querySelector("strong.color-OSEAC, strong.color-OSAJCS")) continue;
      if (tr.closest(".user-table") || tr.querySelector('a[href*="tracker=user_records"][href*="view=id"][href*="wid="]')) continue;
      if (tr.querySelector(".color-OSEAC, .color-OSAJCS")
        || (!isWtModule18() && tr.querySelector(".color-ICSD"))) { hide(tr); continue; }
      var cells = tr.querySelectorAll("td, th");
      var hit = false;
      for (var j = 0; j < cells.length; j++) {
        var ct = String(cells[j].textContent || "").replace(/\s+/g, " ").trim();
        if (!ct) continue;
        if (isHiddenCode(ct) || isHiddenText(ct) || /^(OSEAC|OSAJCS)$/i.test(ct)) { hit = true; break; }
        var hrefs = cells[j].querySelectorAll("a[href]");
        for (var k = 0; k < hrefs.length; k++) {
          var href = hrefs[k].getAttribute("href") || "";
          if (isHiddenCode(officeFromHref(href)) || /[?&]office=OSAJCS\b|[?&]office=OSEAC\b/i.test(href)
            || (!isWtModule18() && /[?&]office=ICSD\b/i.test(href))) { hit = true; break; }
        }
        if (hit) break;
      }
      if (hit) hide(tr);
    }
  }

  function hideProfileOffice(root) {
    var doc = root || document;
    var cards = doc.querySelectorAll(".profile-info .card");
    for (var i = 0; i < cards.length; i++) {
      var title = cards[i].querySelector(".card-title");
      if (!title || !/^\s*Office\s*$/i.test(title.textContent || "")) continue;
      var body = cards[i].querySelector(".card-body");
      var href = body && body.querySelector("a[href]") ? body.querySelector("a[href]").getAttribute("href") : "";
      if (body && (isHiddenText(body.textContent) || isHiddenCode(officeFromHref(href)))) {
        hide(cards[i].closest(".col") || cards[i]);
      }
    }
    /* Beta profile: facts strip + View office button */
    var facts = doc.querySelectorAll(".pf-fact");
    for (var j = 0; j < facts.length; j++) {
      if (isHiddenText(facts[j].textContent)) hide(facts[j]);
    }
    var btns = doc.querySelectorAll("a.pf-btn, .pf-actions a");
    for (var k = 0; k < btns.length; k++) {
      if (isHiddenCode(officeFromHref(btns[k].getAttribute("href")))) hide(btns[k]);
    }
  }

  function hideOfficeLinks(root) {
    var as = (root || document).querySelectorAll('a[href*="office="]');
    for (var i = 0; i < as.length; i++) {
      if (isHiddenCode(officeFromHref(as[i].getAttribute("href")))) hide(as[i]);
    }
  }

  function hideLeaderboardRows(root) {
    var rows = (root || document).querySelectorAll(".lb-row, .to-table > div");
    for (var i = 0; i < rows.length; i++) {
      if (isHiddenText(rows[i].textContent)) hide(rows[i]);
    }
  }

  function apply(root) {
    hideOptions(root);
    hideWorkTracker(root);
    hideOfficeTables(root);
    hideProfileOffice(root);
    hideOfficeLinks(root);
    hideLeaderboardRows(root);
  }

  function init() {
    if (redirectOfficePage()) return;
    apply(document);
    var t;
    var obs = new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { apply(document); }, 40);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();




/* ---------------------------------------------------------------------------
   Beta: desktop sidebar defaults to expanded (labels next to icons) and can
   be collapsed to an icon rail. The header hamburger is the only toggle on
   desktop; .show-nav remains the mobile off-canvas drawer. State is stored
   in localStorage "usdf-pts-nav" = expanded|collapsed and applied as
   html[data-nav] (the head.php Beta IIFE sets this before first paint).
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var KEY = "usdf-pts-nav";
  var MQ = "(min-width: 768px)";

  function isDesktop() {
    return window.matchMedia(MQ).matches;
  }
  function current() {
    return document.documentElement.getAttribute("data-nav") === "collapsed"
      ? "collapsed"
      : "expanded";
  }
  function applyNav(state) {
    state = state === "collapsed" ? "collapsed" : "expanded";
    document.documentElement.setAttribute("data-nav", state);
    try { localStorage.setItem(KEY, state); } catch (e) {}
    if (isDesktop()) document.body.classList.remove("show-nav");
    syncHeaderToggle();
  }
  function toggleNav() {
    applyNav(current() === "collapsed" ? "expanded" : "collapsed");
  }
  function syncHeaderToggle() {
    var toggle = document.getElementById("header-toggle");
    if (!toggle) return;
    toggle.removeAttribute("title");
    toggle.removeAttribute("data-tip");
    if (!isDesktop()) return;
    var collapsed = current() === "collapsed";
    toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    toggle.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
  }
  function wireHeaderToggle() {
    var toggle = document.getElementById("header-toggle");
    if (!toggle || toggle.getAttribute("data-pts-nav-wired")) return;
    toggle.setAttribute("data-pts-nav-wired", "1");
    toggle.addEventListener("click", function () {
      if (!isDesktop()) return;
      // usdf-min.js still toggles .show-nav; undo that on desktop and
      // drive width from data-nav instead, so the mobile drawer is unused.
      setTimeout(function () {
        toggleNav();
      }, 0);
    }, true);
  }
  function init() {
    var stored = null;
    try { stored = localStorage.getItem(KEY); } catch (e) {}
    applyNav(stored === "collapsed" ? "collapsed" : "expanded");
    wireHeaderToggle();
    // In case a previous Beta build injected a chevron, take it out.
    var leftover = document.querySelector(".pts-nav-toggle");
    if (leftover && leftover.parentNode) leftover.parentNode.removeChild(leftover);
    if (window.matchMedia) {
      window.matchMedia(MQ).addEventListener("change", function () {
        syncHeaderToggle();
        if (isDesktop()) document.body.classList.remove("show-nav");
      });
    }
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();


/* ---------------------------------------------------------------------------
   Beta: Action Forms (page=complaint). Replaces the single dropdown with a
   keyboard-accessible card grid. Each card is a link that opens that form
   immediately (same GET URL as the original picker). The submit button is
   hidden. Classic look is untouched. Form pages get a compact type switcher.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var META = {
    ARF: { icon: "fa-solid fa-flag", group: "Reports", blurb: "Report a USDF member for an offense. Includes an HPARF option for OJSIG or Senior Command." },
    GRF: { icon: "fa-solid fa-id-card", group: "Reports", blurb: "Report an incident as a guest. A Discord ID is required." },
    FCF: { icon: "fa-solid fa-globe", group: "Reports", blurb: "For foreign organizations to report a USDF member or a USDF member to report a member of a foreign organization." },
    PAF: { icon: "fa-solid fa-scale-balanced", group: "Appeals", blurb: "Appeal a punishment or discharge. Appeals must be filed within 7 days." },
    DRF: { icon: "fa-solid fa-file-lines", group: "Reports", blurb: "An additional form visible only to O1+ members who are logged in." }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function meta(code, label) {
    var m = META[code] || {};
    return {
      icon: m.icon || "fa-solid fa-file-lines",
      group: m.group || "Other",
      blurb: m.blurb || ("Open the " + (label || code) + "."),
      label: label || code,
      code: code
    };
  }
  function titleParts(label, code) {
    var re = new RegExp("\\s*\\(" + code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\)\\s*$");
    var name = String(label || "").replace(re, "").trim() || label || code;
    return { name: name, code: code };
  }
  function currentCode() {
    var m = /(?:^|[?&])complaint=([^&]+)/.exec(location.search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1]).toUpperCase(); } catch (e) { return m[1].toUpperCase(); }
  }

  function enhancePicker(form) {
    var sel = form.querySelector("select#complaint");
    if (!sel || form.querySelector(".af-picker")) return;
    var types = [];
    for (var i = 0; i < sel.options.length; i++) {
      var o = sel.options[i];
      if (!o.value || o.disabled) continue;
      types.push(meta(o.value, (o.textContent || "").replace(/\s+/g, " ").trim()));
    }
    if (!types.length) return;

    form.classList.add("af-ready");
    var picker = document.createElement("div");
    picker.className = "af-picker";
    var legend = document.createElement("p");
    legend.className = "af-legend";
    legend.id = "af-legend";
    legend.textContent = "Choose a form";
    picker.appendChild(legend);

    function formUrl(code) {
      return "index.php?page=complaint&complaint=" + encodeURIComponent(code);
    }

    var grid = document.createElement("div");
    grid.className = "af-grid";
    grid.setAttribute("role", "list");
    grid.setAttribute("aria-labelledby", "af-legend");
    types.forEach(function (t) {
      var parts = titleParts(t.label, t.code);
      var a = document.createElement("a");
      a.className = "af-card";
      a.href = formUrl(t.code);
      a.setAttribute("data-af-code", t.code);
      a.setAttribute("role", "listitem");
      a.innerHTML =
        '<span class="af-card-icon" aria-hidden="true"><i class="' + t.icon + '"></i></span>' +
        '<span class="af-card-text"><span class="af-card-title">' + esc(parts.name) + "</span>" +
        '<p class="af-card-blurb">' + esc(t.blurb) + "</p></span>";
      grid.appendChild(a);
    });
    picker.appendChild(grid);

    form.insertBefore(picker, form.firstChild);

    var view = form.querySelector('button[type="submit"], .btn.btn-primary');
    if (view) {
      var wrap = view.closest(".form-group") || view.parentNode;
      if (wrap && wrap.classList) wrap.classList.add("af-view");
      view.setAttribute("hidden", "hidden");
      view.disabled = true;
    }
  }

  function enhanceFormPage() {
    var form = document.querySelector("form#arf, form#grf, form#fcf, form#paf, form#drf");
    if (!form || document.querySelector(".af-switcher")) return;
    var codes = ["ARF", "GRF", "FCF", "PAF"];
    var cur = (form.getAttribute("name") || form.id || currentCode() || "").toUpperCase();
    var host = form.closest(".container-fluid") || form.parentNode;
    var bar = document.createElement("div");
    bar.className = "af-switcher";
    bar.innerHTML = '<p class="af-switcher-label">Action form</p>';
    codes.forEach(function (code) {
      var info = meta(code, code);
      var a = document.createElement("a");
      a.className = "af-chip" + (code === cur ? " is-current" : "");
      a.href = "index.php?page=complaint&complaint=" + encodeURIComponent(code);
      if (code === cur) a.setAttribute("aria-current", "page");
      a.innerHTML = '<i class="' + info.icon + '" aria-hidden="true"></i><span>' + esc(code) + "</span>";
      bar.appendChild(a);
    });
    var all = document.createElement("a");
    all.className = "af-chip af-chip-all";
    all.href = "index.php?page=complaint";
    all.textContent = "All forms";
    bar.appendChild(all);
    var back = host.querySelector('a.btn[href*="page=complaint"]');
    if (back && back.parentNode) host.insertBefore(bar, back.nextSibling);
    else host.insertBefore(bar, form);
  }

  function init() {
    var form = document.querySelector("form#getform select#complaint");
    if (form) enhancePicker(form.form || document.querySelector("form#getform"));
    enhanceFormPage();
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();


/* ---------------------------------------------------------------------------
   Stats page v1
   Beta redesign of index.php?page=stats.
   Re-renders the existing public get_stats.php feeds (grade bars, 30-day
   activity, branch pies) as KPI tiles and lightweight SVG charts. A
   A "More stats" block can also show a 12-month trend from the same
   public feed (history=365) plus extra stats from a read-only
   endpoint (previewed from preview-data/proposed.json in the mock).
   Clearly separated so it can be merged with concurrent complaint / OSEAC work.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var LOCAL = window.PTS_STATS_LOCAL || "";
  var FILES = {
    "soldiers_by_grade": "soldiers_by_grade.json",
    "soldiers_by_branch": "soldiers_by_branch.json",
    "soldiers_by_branch_jnco": "soldiers_by_branch_jnco.json",
    "basic_trainings&history=30": "basic_trainings_history_30.json",
    "basic_trainings&history=365": "basic_trainings_history_365.json",
    "proposed": "proposed.json"
  };

  /* Theme-driven series colours (CSS variables on .pts-stats).
     --ch-wo / --ch-irdt follow --ui-accent and --ch-promo follows --ui-gold,
     so the charts track the Beta theme picker. */
  var COL_ENLISTED = "var(--ch-enlisted)";
  var COL_JNCO = "var(--ch-jnco)";
  var COL_SNCO = "var(--ch-snco)";
  var COL_WO = "var(--ch-wo)";
  var COL_OFFICER = "var(--ch-officer)";
  var COL_CIVS = "var(--ch-civ)";
  var COL_NAVY = "var(--ch-navy)";
  var COL_MARINES = "var(--ch-marines)";
  var COL_ARMY = "var(--ch-army)";
  var COL_AF = "var(--ch-af)";
  var COL_IRDT = "var(--ch-irdt)";
  var COL_AWOL = "var(--ch-awol)";
  var COL_PROMO = "var(--ch-promo)";
  var COL_GOLD = "var(--ui-gold)";

  var GROUP_COLORS = {
    Enlisted: COL_ENLISTED,
    JNCO: COL_JNCO,
    SNCO: COL_SNCO,
    WO: COL_WO,
    Officer: COL_OFFICER,
    Civs: COL_CIVS,
    Civilian: COL_CIVS
  };
  var BRANCH_COLORS = {
    Navy: COL_NAVY,
    Marines: COL_MARINES,
    Army: COL_ARMY,
    "Air Force": COL_AF
  };
  var SERIES_COLORS = {
    "Basic Trainings": COL_IRDT,
    AWOL: COL_AWOL,
    Promotions: COL_PROMO
  };

  function isStatsPage() {
    var h = document.querySelector(".container-fluid h1");
    return !!(
      document.querySelector(".stats-block") &&
      document.getElementById("bar_grade_chart") &&
      h && /statistics/i.test(h.textContent || "")
    );
  }

  function statsUrl(query) {
    if (LOCAL) return LOCAL + (FILES[query] || query + ".json");
    if (query === "proposed") return "stats_extra.php";
    return "get_stats.php?query=" + query;
  }

  function getJson(url, cb) {
    var x = new XMLHttpRequest();
    x.open("GET", url, true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if ((x.status === 200 || (x.status === 0 && x.responseText)) && x.responseText) {
        try { cb(null, JSON.parse(x.responseText)); }
        catch (e) { cb(e); }
      } else {
        cb(new Error("HTTP " + x.status));
      }
    };
    x.send();
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function text(tag, cls, t) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (t != null) n.textContent = t;
    return n;
  }

  function NS(name, attrs, txt) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", name);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] != null) e.setAttribute(k, attrs[k]);
      });
    }
    if (txt != null) e.textContent = txt;
    return e;
  }

  function gTable(data) {
    var cols = (data && data.cols) || [];
    var labels = cols.map(function (c) { return c.label || c.role || ""; });
    var rows = ((data && data.rows) || []).map(function (r) {
      return (r.c || []).map(function (c) { return c && "v" in c ? c.v : null; });
    });
    return { labels: labels, rows: rows };
  }

  function parseGDate(v) {
    if (v && typeof v === "object" && v instanceof Date) return v;
    var m = String(v || "").match(/Date\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)\)/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]), Number(m[3]));
  }

  function fmtDay(d) {
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return months[d.getMonth()] + " " + d.getDate();
  }

  function fmtMonth(d) {
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return months[d.getMonth()] + " " + String(d.getFullYear()).slice(2);
  }

  function ymLabel(ym, partial) {
    var p = String(ym).split("-");
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    var s = months[Number(p[1]) - 1] + " " + p[0].slice(2);
    return partial ? s + "*" : s;
  }

  function maxOf(arr) {
    var m = 0;
    arr.forEach(function (n) { if (n > m) m = n; });
    return m;
  }

  function niceMax(n) {
    if (n <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log(n) / Math.LN10));
    var m = n / p;
    var t = m <= 1 ? 1 : m <= 1.5 ? 1.5 : m <= 2 ? 2 : m <= 3 ? 3 : m <= 5 ? 5 : 8;
    return t * p;
  }

  function readKpis() {
    var items = document.querySelectorAll(".stats-block .stats-item");
    var out = [];
    items.forEach(function (it) {
      var icon = it.querySelector("span.icon i");
      var spans = it.querySelectorAll(":scope > span > span");
      var value = spans[0] ? spans[0].textContent.trim() : "";
      var label = spans[1] ? spans[1].textContent.trim() : "";
      var cls = (spans[1] && spans[1].className) || "";
      out.push({
        value: value,
        num: parseInt(value, 10) || 0,
        label: label,
        icon: icon ? icon.className : "fa-solid fa-chart-column",
        tone: cls
      });
    });
    return out;
  }

  function kpiAccent(label) {
    var map = {
      Enlisted: COL_ENLISTED,
      JNCO: COL_JNCO,
      SNCO: COL_SNCO,
      WO: COL_WO,
      Officer: COL_OFFICER,
      "E4+": COL_CIVS,
      Overall: COL_GOLD
    };
    return map[label] || COL_WO;
  }

  function legend(items) {
    var ul = el("ul", "pts-stats-legend");
    items.forEach(function (it) {
      var li = el("li");
      var sw = el("span", "pts-stats-swatch");
      sw.style.color = it.color;
      sw.style.background = it.color;
      li.appendChild(sw);
      li.appendChild(document.createTextNode(it.label + (it.value != null ? " · " + it.value : "")));
      ul.appendChild(li);
    });
    return ul;
  }

  function badge(kind, label) {
    return el("span", "pts-stats-badge " + kind, label);
  }

  function card(title, note, badgeEl) {
    var art = el("article", "pts-stats-card");
    var head = el("div", "card-head");
    var left = el("div");
    var titleRow = el("div", "card-title-row");
    titleRow.appendChild(text("h2", "", title));
    if (badgeEl) titleRow.appendChild(badgeEl);
    left.appendChild(titleRow);
    if (note) left.appendChild(text("p", "card-note", note));
    head.appendChild(left);
    art.appendChild(head);
    return art;
  }

  function scrollWrap(node) {
    var d = el("div", "pts-stats-chart-scroll");
    d.appendChild(node);
    return d;
  }


  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtNum(n) {
    if (typeof n === "number" && isFinite(n) && Math.round(n) === n) {
      return n.toLocaleString("en-US");
    }
    return String(n);
  }

  function fmtPct(n, total) {
    if (!total) return "";
    var p = 100 * n / total;
    if (p > 0 && p < 1) return "<1%";
    return Math.round(p) + "%";
  }

  /* Shared hover/tap tooltip for every Beta stats chart. Appended to
     document.body so overflow on .pts-stats-chart-scroll cannot clip it. */
  var tipEl = null, tipOwner = null, tipPinned = false, tipHot = null, tipOff = null;

  function ensureTip() {
    if (tipEl && tipEl.isConnected) return tipEl;
    tipEl = document.createElement("div");
    tipEl.className = "pts-stats-tip";
    tipEl.setAttribute("role", "tooltip");
    tipEl.hidden = true;
    document.body.appendChild(tipEl);
    if (!ensureTip._bound) {
      ensureTip._bound = true;
      document.addEventListener("pointerdown", function (e) {
        if (!tipEl || tipEl.hidden) return;
        var t = e.target;
        if (t && t.closest && t.closest(".ch-seg, .pts-stats-tip")) return;
        unpinTip();
      }, true);
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") unpinTip();
      });
      window.addEventListener("scroll", function () {
        if (!tipPinned) hideTip();
      }, true);
    }
    return tipEl;
  }

  function tipHTML(opts) {
    var rows = opts.rows;
    if (!rows) {
      rows = [{ color: opts.color, series: opts.series, value: opts.value, pct: opts.pct }];
    }
    var h = "";
    if (opts.head) h += "<div class='tip-head'>" + esc(opts.head) + "</div>";
    rows.forEach(function (r) {
      if (r == null) return;
      h += "<div class='tip-row'>";
      if (r.color) h += "<span class='pts-stats-swatch' style='background:" + esc(r.color) + "'></span>";
      if (r.series) h += "<span class='tip-series'>" + esc(r.series) + (r.value != null && r.value !== "" ? ":" : "") + "</span>";
      if (r.value != null && r.value !== "") h += "<span class='tip-val'>" + esc(r.value) + "</span>";
      if (r.pct) h += "<span class='tip-pct'>(" + esc(r.pct) + ")</span>";
      h += "</div>";
    });
    if (opts.foot) h += "<div class='tip-foot'>" + esc(opts.foot) + "</div>";
    return h;
  }

  function setHot(el, on) {
    if (tipHot && tipHot !== el) {
      tipHot.classList.remove("is-hot");
      tipHot = null;
    }
    if (el) {
      if (on) { el.classList.add("is-hot"); tipHot = el; }
      else { el.classList.remove("is-hot"); if (tipHot === el) tipHot = null; }
    }
  }

  function clearTipOff() {
    if (tipOff) {
      try { tipOff(); } catch (err) {}
      tipOff = null;
    }
  }

  function positionTip(ev, owner) {
    var tip = ensureTip();
    var x, y;
    if (ev && ev.clientX != null && (ev.clientX !== 0 || ev.clientY !== 0)) {
      x = ev.clientX;
      y = ev.clientY;
    } else if (owner && owner.getBoundingClientRect) {
      var box = owner.getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top;
    } else {
      return;
    }
    tip.style.left = "0px";
    tip.style.top = "0px";
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = x + 14, top = y + 18, pad = 8;
    if (left + tw + pad > window.innerWidth) left = x - tw - 12;
    if (top + th + pad > window.innerHeight) top = y - th - 12;
    if (left < pad) left = pad;
    if (top < pad) top = pad;
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
  }

  function showTip(owner, ev, html, hooks) {
    if (tipOwner !== owner) clearTipOff();
    var tip = ensureTip();
    tip.innerHTML = html;
    tip.hidden = false;
    tipOwner = owner;
    setHot(owner, true);
    if (hooks && hooks.on) hooks.on();
    tipOff = hooks && hooks.off ? hooks.off : null;
    positionTip(ev, owner);
  }

  function hideTip() {
    clearTipOff();
    if (tipEl) tipEl.hidden = true;
    tipOwner = null;
    setHot(null, false);
  }

  function unpinTip() {
    tipPinned = false;
    hideTip();
  }

  function bindTip(el, htmlOrFn, hooks) {
    if (!el) return;
    el.classList.add("ch-seg");
    function html() { return typeof htmlOrFn === "function" ? htmlOrFn() : htmlOrFn; }
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      tipPinned = false;
      showTip(el, e, html(), hooks);
    });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      if (tipOwner === el && tipEl && !tipEl.hidden) positionTip(e, el);
    });
    el.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch") return;
      if (!tipPinned && tipOwner === el) hideTip();
    });
    el.addEventListener("pointerup", function (e) {
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      e.stopPropagation();
      if (tipPinned && tipOwner === el) { unpinTip(); return; }
      tipPinned = true;
      showTip(el, e, html(), hooks);
    });
  }

  /* ---------- SVG charts ---------- */

  function stackedBars(branches, groups) {
    var W = 760, H = 38 + branches.length * 44 + 28;
    var left = 88, right = 24, top = 8, bottom = 28;
    var iw = W - left - right, ih = H - top - bottom;
    var rowH = ih / branches.length;
    var totals = branches.map(function (b) {
      return groups.reduce(function (s, g) { return s + (b[g] || 0); }, 0);
    });
    var mx = niceMax(maxOf(totals));
    var s = NS("svg", {
      class: "pts-stats-chart",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": "Personnel by branch, stacked by rank group"
    });
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
      var x = left + iw * t;
      s.appendChild(NS("line", { class: "ch-grid", x1: x, x2: x, y1: top, y2: top + ih }));
      s.appendChild(NS("text", { x: x, y: H - 8, "text-anchor": "middle" }, String(Math.round(mx * t))));
    });
    branches.forEach(function (b, i) {
      var y = top + i * rowH + 8;
      var bh = 22;
      s.appendChild(NS("text", { class: "ch-label", x: left - 10, y: y + 16, "text-anchor": "end" }, b.name));
      var x = left;
      groups.forEach(function (g) {
        var v = b[g] || 0;
        if (!v) return;
        var w = (v / mx) * iw;
        var color = GROUP_COLORS[g] || COL_WO;
        var r = NS("rect", {
          class: "ch-seg",
          x: x.toFixed(1), y: y, width: Math.max(w, 0).toFixed(1), height: bh,
          fill: color, rx: 2
        });
        var tipFn = (function (branch, group, value, total, col) {
          return function () {
            return tipHTML({
              head: branch,
              series: group,
              value: fmtNum(value),
              pct: total ? fmtPct(value, total) + " of branch" : "",
              color: col
            });
          };
        })(b.name, g, v, totals[i], color);
        var target = r;
        if (w < 8) {
          var hit = NS("rect", {
            class: "ch-hit",
            x: x.toFixed(1), y: y - 2,
            width: "8", height: String(bh + 4),
            fill: "transparent"
          });
          bindTip(hit, tipFn, {
            on: function () { r.classList.add("is-hot"); },
            off: function () { r.classList.remove("is-hot"); }
          });
          s.appendChild(r);
          s.appendChild(hit);
        } else {
          bindTip(r, tipFn);
          s.appendChild(r);
        }
        r.setAttribute("aria-label", b.name + ", " + g + ": " + v + (totals[i] ? " (" + fmtPct(v, totals[i]) + " of branch)" : ""));
        x += w;
      });
      s.appendChild(NS("text", {
        class: "ch-value", x: (left + (totals[i] / mx) * iw + 6).toFixed(1),
        y: y + 16
      }, String(totals[i])));
    });
    return s;
  }

  /* USD-41: compact numbers table under "Personnel by branch". Same data as the
     chart (gradeBranches: columns read by label), so it follows whatever
     get_stats.php returns. */
  function branchTable(grade) {
    if (!document.getElementById("pts-stats-branch-table-css")) {
      var st = document.createElement("style");
      st.id = "pts-stats-branch-table-css";
      st.textContent = [
        "html.pts-beta .pts-stats-btable-wrap {",
        "  margin: 0.9rem 0 0;",
        "  overflow-x: auto;",
        "  -webkit-overflow-scrolling: touch;",
        "  border: 1px solid var(--ui-line);",
        "  border-radius: var(--ui-radius-sm);",
        "  background: var(--ui-bg-raised);",
        "}",
        "html.pts-beta .pts-stats-btable {",
        "  width: 100%;",
        "  min-width: 30rem;",
        "  margin: 0;",
        "  border-collapse: collapse;",
        "  font-size: 0.86rem;",
        "  font-variant-numeric: tabular-nums;",
        "  color: var(--ui-text);",
        "}",
        "html.pts-beta .pts-stats-btable th,",
        "html.pts-beta .pts-stats-btable td {",
        "  padding: 0.55rem 0.8rem;",
        "  text-align: right;",
        "  white-space: nowrap;",
        "  border: 0;",
        "  border-bottom: 1px solid var(--ui-line);",
        "  background: transparent;",
        "  color: inherit;",
        "}",
        "html.pts-beta .pts-stats-btable thead th {",
        "  font-size: 0.72rem;",
        "  font-weight: 650;",
        "  letter-spacing: 0.06em;",
        "  text-transform: uppercase;",
        "  color: var(--ui-text-muted);",
        "  border-bottom: 1px solid var(--ui-line-strong);",
        "}",
        "html.pts-beta .pts-stats-btable th:first-child,",
        "html.pts-beta .pts-stats-btable td:first-child {",
        "  position: sticky;",
        "  left: 0;",
        "  text-align: left;",
        "  background: var(--ui-bg-raised);",
        "}",
        "html.pts-beta .pts-stats-btable tbody th {",
        "  font-weight: 650;",
        "  color: var(--ui-text-strong);",
        "}",
        "html.pts-beta .pts-stats-btable .bt-sw {",
        "  display: inline-block;",
        "  width: 0.55rem;",
        "  height: 0.55rem;",
        "  margin-right: 0.35rem;",
        "  border-radius: 2px;",
        "  vertical-align: 0.02em;",
        "}",
        "html.pts-beta .pts-stats-btable .bt-total { font-weight: 700; color: var(--ui-text-strong); }",
        "html.pts-beta .pts-stats-btable tbody tr:last-child th,",
        "html.pts-beta .pts-stats-btable tbody tr:last-child td { border-bottom: 0; }",
        "html.pts-beta .pts-stats-btable tfoot th,",
        "html.pts-beta .pts-stats-btable tfoot td {",
        "  font-weight: 700;",
        "  color: var(--ui-text-strong);",
        "  border-top: 1px solid var(--ui-line-strong);",
        "  border-bottom: 0;",
        "}",
        "html.pts-beta .pts-stats-btable tbody tr:hover td,",
        "html.pts-beta .pts-stats-btable tbody tr:hover th { background: var(--ui-accent-dim); }",
        "@media (max-width: 575.98px) {",
        "  html.pts-beta .pts-stats-btable { min-width: 0; font-size: 0.78rem; }",
        "  html.pts-beta .pts-stats-btable th, html.pts-beta .pts-stats-btable td { padding: 0.5rem 0.2rem; }",
        "  html.pts-beta .pts-stats-btable th:first-child, html.pts-beta .pts-stats-btable td:first-child { padding-left: 0.55rem; padding-right: 0.35rem; }",
        "  html.pts-beta .pts-stats-btable thead th { font-size: 0.54rem; letter-spacing: 0; }",
        "  html.pts-beta .pts-stats-btable .bt-sw { display: block; margin: 0 0 0.2rem auto; width: 0.5rem; height: 0.5rem; }",
        "}"
      ].join("\n");
      document.head.appendChild(st);
    }
    var wrap = document.createElement("div");
    wrap.className = "pts-stats-btable-wrap";
    var t = document.createElement("table");
    t.className = "pts-stats-btable";
    t.setAttribute("aria-label", "Personnel by branch, counts by rank group");
    var thead = document.createElement("thead");
    var hr = document.createElement("tr");
    function cell(tag, txt, cls, scope) {
      var c = document.createElement(tag);
      if (cls) c.className = cls;
      if (scope) c.setAttribute("scope", scope);
      c.textContent = txt;
      return c;
    }
    hr.appendChild(cell("th", "Branch", "", "col"));
    grade.groups.forEach(function (g) {
      var th = cell("th", "", "", "col");
      var sw = document.createElement("span");
      sw.className = "bt-sw";
      sw.setAttribute("aria-hidden", "true");
      sw.style.background = GROUP_COLORS[g] || COL_WO;
      th.appendChild(sw);
      th.appendChild(document.createTextNode(g));
      hr.appendChild(th);
    });
    hr.appendChild(cell("th", "Total", "", "col"));
    thead.appendChild(hr);
    t.appendChild(thead);
    var tbody = document.createElement("tbody");
    var sums = grade.groups.map(function () { return 0; });
    var grand = 0;
    grade.branches.forEach(function (b) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("th", b.name, "", "row"));
      var tot = 0;
      grade.groups.forEach(function (g, i) {
        var v = b[g] || 0;
        tot += v; sums[i] += v;
        tr.appendChild(cell("td", fmtNum(v)));
      });
      grand += tot;
      tr.appendChild(cell("td", fmtNum(tot), "bt-total"));
      tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    if (grade.branches.length > 1) {
      var tf = document.createElement("tfoot");
      var fr = document.createElement("tr");
      fr.appendChild(cell("th", "Total", "", "row"));
      sums.forEach(function (v) { fr.appendChild(cell("td", fmtNum(v))); });
      fr.appendChild(cell("td", fmtNum(grand)));
      tf.appendChild(fr);
      t.appendChild(tf);
    }
    wrap.appendChild(t);
    return wrap;
  }

  function lineChart(series, width) {
    var W = width || 640, H = 280;
    var left = 36, right = 16, top = 14, bottom = 32;
    var iw = W - left - right, ih = H - top - bottom;
    var n = series[0] && series[0].points ? series[0].points.length : 0;
    if (!n) return NS("svg", { class: "pts-stats-chart", viewBox: "0 0 " + W + " " + H });
    var ymax = 0;
    series.forEach(function (s) {
      s.points.forEach(function (p) { if (p.y > ymax) ymax = p.y; });
    });
    ymax = niceMax(ymax);
    var s = NS("svg", {
      class: "pts-stats-chart",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": "Activity over the last 30 days"
    });
    function X(i) { return left + (n === 1 ? iw / 2 : (i / (n - 1)) * iw); }
    function Y(v) { return top + ih - (v / ymax) * ih; }
    [0, 0.5, 1].forEach(function (t) {
      var y = Y(ymax * t);
      s.appendChild(NS("line", { class: "ch-grid", x1: left, x2: left + iw, y1: y, y2: y }));
      s.appendChild(NS("text", { x: left - 6, y: y + 4, "text-anchor": "end" }, String(Math.round(ymax * t))));
    });
    var tickEvery = n > 20 ? 7 : n > 10 ? 5 : 2;
    series[0].points.forEach(function (p, i) {
      if (i % tickEvery !== 0 && i !== n - 1) return;
      s.appendChild(NS("text", { x: X(i), y: H - 8, "text-anchor": "middle" }, fmtDay(p.x)));
    });
    series.forEach(function (ser) {
      var d = ser.points.map(function (p, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1); }).join(" ");
      var area = d + " L" + X(n - 1).toFixed(1) + " " + Y(0).toFixed(1) + " L" + X(0).toFixed(1) + " " + Y(0).toFixed(1) + " Z";
      s.appendChild(NS("path", { d: area, fill: ser.color, "fill-opacity": "0.14", stroke: "none" }));
      s.appendChild(NS("path", { d: d, fill: "none", stroke: ser.color, "stroke-width": "2.2", "stroke-linejoin": "round", "stroke-linecap": "round" }));
    });
    var rule = NS("line", {
      class: "ch-hover-rule",
      x1: left, x2: left, y1: top, y2: top + ih,
      visibility: "hidden"
    });
    s.appendChild(rule);
    var dots = [];
    series.forEach(function (ser) {
      ser.points.forEach(function (p, i) {
        var c = NS("circle", {
          class: "ch-dot", cx: X(i).toFixed(1), cy: Y(p.y).toFixed(1),
          r: 2.6, fill: ser.color, "data-i": String(i)
        });
        s.appendChild(c);
        dots.push(c);
      });
    });
    function setLineHot(i, on) {
      rule.setAttribute("x1", X(i).toFixed(1));
      rule.setAttribute("x2", X(i).toFixed(1));
      rule.setAttribute("visibility", on ? "visible" : "hidden");
      dots.forEach(function (c) {
        c.setAttribute("r", (on && c.getAttribute("data-i") === String(i)) ? "5" : "2.6");
      });
    }
    for (var li = 0; li < n; li++) {
      var xPrev = li === 0 ? left : (X(li - 1) + X(li)) / 2;
      var xNext = li === n - 1 ? left + iw : (X(li) + X(li + 1)) / 2;
      var hit = NS("rect", {
        class: "ch-hit",
        x: xPrev.toFixed(1), y: String(top),
        width: Math.max(xNext - xPrev, 2).toFixed(1), height: String(ih),
        fill: "transparent"
      });
      bindTip(hit, (function (i) {
        return function () {
          return tipHTML({
            head: fmtDay(series[0].points[i].x),
            rows: series.map(function (ser) {
              return { color: ser.color, series: ser.name, value: fmtNum(ser.points[i].y) };
            })
          });
        };
      })(li), {
        on: (function (i) { return function () { setLineHot(i, true); }; })(li),
        off: (function (i) { return function () { setLineHot(i, false); }; })(li)
      });
      s.appendChild(hit);
    }
    return s;
  }

  function monthBars(items, color, aria) {
    var W = 640, H = 200;
    var left = 16, right = 10, top = 18, bottom = 36;
    var iw = W - left - right, ih = H - top - bottom;
    var mx = niceMax(maxOf(items.map(function (it) { return it.n; })));
    var gap = 6;
    var bw = items.length ? (iw - gap * (items.length - 1)) / items.length : iw;
    var s = NS("svg", {
      class: "pts-stats-chart",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": aria || "Monthly totals"
    });
    items.forEach(function (it, i) {
      var x = left + i * (bw + gap);
      var h = mx ? (it.n / mx) * ih : 0;
      var y = top + ih - h;
      var r = NS("rect", {
        x: x.toFixed(1), y: y.toFixed(1), width: Math.max(bw, 0).toFixed(1),
        height: Math.max(h, 0).toFixed(1), fill: color, rx: 3,
        opacity: it.partial ? "0.7" : "1"
      });
      bindTip(r, (function (label, n, col) {
        return function () {
          return tipHTML({ head: label, series: "Awards", value: fmtNum(n), color: col });
        };
      })(it.label, it.n, color));
      r.setAttribute("aria-label", it.label + ": " + it.n);
      s.appendChild(r);
      s.appendChild(NS("text", {
        x: (x + bw / 2).toFixed(1), y: H - 8, "text-anchor": "middle",
        style: "font-size:10px", transform: "rotate(-35 " + (x + bw / 2).toFixed(1) + " " + (H - 8) + ")"
      }, it.short || it.label));
    });
    return s;
  }


  function stackedMonthBars(months, series, aria) {
    var W = 760, H = 280, left = 32, right = 10, top = 16, bottom = 36;
    var iw = W - left - right, ih = H - top - bottom;
    var totals = months.map(function (m) {
      return series.reduce(function (s, ser) { return s + (Number(m[ser.key]) || 0); }, 0);
    });
    var mx = niceMax(maxOf(totals));
    var gap = 6;
    var bw = months.length ? (iw - gap * (months.length - 1)) / months.length : iw;
    var s = NS("svg", {
      class: "pts-stats-chart",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": aria || "Monthly discharges, reinstatements and pardons"
    });
    [0, 0.5, 1].forEach(function (t) {
      var y = top + ih - ih * t;
      s.appendChild(NS("line", { class: "ch-grid", x1: left, x2: left + iw, y1: y, y2: y }));
      s.appendChild(NS("text", { x: left - 6, y: y + 4, "text-anchor": "end" }, String(Math.round(mx * t))));
    });
    months.forEach(function (m, i) {
      var x = left + i * (bw + gap);
      var y = top + ih;
      series.forEach(function (ser) {
        var v = Number(m[ser.key]) || 0;
        if (!v) return;
        var h = mx ? (v / mx) * ih : 0;
        y -= h;
        var r = NS("rect", {
          x: x.toFixed(1), y: y.toFixed(1), width: Math.max(bw, 0).toFixed(1),
          height: Math.max(h, 0).toFixed(1), fill: ser.color,
          opacity: m.partial ? "0.7" : "1"
        });
        bindTip(r, (function (month, label, value, total, col) {
          return function () {
            return tipHTML({
              head: month,
              series: label,
              value: fmtNum(value),
              pct: fmtPct(value, total),
              color: col
            });
          };
        })(ymLabel(m.ym, m.partial), ser.label, v, totals[i], ser.color));
        r.setAttribute("aria-label", ymLabel(m.ym, m.partial) + ", " + ser.label + ": " + v);
        s.appendChild(r);
      });
      s.appendChild(NS("text", {
        x: (x + bw / 2).toFixed(1), y: H - 8, "text-anchor": "middle", style: "font-size:10px"
      }, ymLabel(m.ym, false)));
    });
    return s;
  }

  function donut(parts, total, label) {
    var size = 180, cx = 90, cy = 90, r = 62, sw = 22;
    var C = 2 * Math.PI * r;
    var s = NS("svg", {
      class: "pts-stats-chart",
      viewBox: "0 0 " + size + " " + size,
      role: "img",
      "aria-label": label + ", " + total + " personnel",
      width: "180", height: "180"
    });
    s.appendChild(NS("circle", {
      cx: cx, cy: cy, r: r, fill: "none", stroke: "var(--ui-bg-raised)", "stroke-width": sw
    }));
    var off = 0;
    parts.forEach(function (p) {
      var len = total ? (p.n / total) * C : 0;
      var c = NS("circle", {
        cx: cx, cy: cy, r: r, fill: "none",
        stroke: p.color, "stroke-width": sw,
        "stroke-dasharray": len.toFixed(2) + " " + C.toFixed(2),
        "stroke-dashoffset": (-off).toFixed(2),
        transform: "rotate(-90 " + cx + " " + cy + ")",
        "stroke-linecap": "butt"
      });
      bindTip(c, (function (name, n, tot, col) {
        return function () {
          return tipHTML({
            head: name,
            series: "Personnel",
            value: fmtNum(n),
            pct: fmtPct(n, tot),
            color: col
          });
        };
      })(p.name, p.n, total, p.color));
      c.setAttribute("aria-label", p.name + ": " + p.n + (total ? " (" + fmtPct(p.n, total) + ")" : ""));
      s.appendChild(c);
      off += len;
    });
    s.appendChild(NS("text", {
      class: "ch-value", x: cx, y: cy - 2, "text-anchor": "middle",
      style: "font-size:22px;fill:var(--ui-text-strong)"
    }, String(total)));
    s.appendChild(NS("text", {
      x: cx, y: cy + 16, "text-anchor": "middle",
      style: "font-size:11px"
    }, "total"));
    return s;
  }

  function hBars(rows, color) {
    var wrap = el("div");
    var mx = maxOf(rows.map(function (r) { return r.n; })) || 1;
    rows.forEach(function (r) {
      var row = el("div", "pts-stats-hbar-row");
      row.appendChild(text("div", "hb-label", r.label));
      var track = el("div", "hb-track");
      var fill = el("div", "hb-fill");
      fill.style.width = (100 * r.n / mx).toFixed(1) + "%";
      var col = r.color || color || COL_WO;
      fill.style.background = col;
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(text("div", "hb-val", r.value != null ? r.value : String(r.n)));
      bindTip(row, (function (rowData, c) {
        return function () {
          return tipHTML({
            head: rowData.tipHead || rowData.label,
            series: rowData.tipSeries || "",
            value: rowData.value != null ? rowData.value : fmtNum(rowData.n),
            pct: rowData.pct || "",
            color: c,
            foot: rowData.tipFoot || ""
          });
        };
      })(r, col));
      if (r.title) row.setAttribute("aria-label", r.title);
      wrap.appendChild(row);
    });
    return wrap;
  }

  function reorderMoreCards(grid) {
    var rank = {
      "IRDT, promotions & AWOL by month": 0,
      "Current force status": 1,
      "Average time in rank": 2,
      "Personnel by office": 3,
      "IRDT class retention": 4,
      "Top promoters, last 30 days": 5,
      "FEAT completion, of those eligible": 6,
      "Medals awarded": 7,
      "Discharges, reinstatements & pardons": 8
    };
    var cards = Array.prototype.slice.call(grid.querySelectorAll(":scope > .pts-stats-card"));
    cards.sort(function (a, b) {
      var ta = ((a.querySelector("h2") || {}).textContent || "").trim();
      var tb = ((b.querySelector("h2") || {}).textContent || "").trim();
      var ra = rank.hasOwnProperty(ta) ? rank[ta] : 50;
      var rb = rank.hasOwnProperty(tb) ? rank[tb] : 50;
      return ra - rb;
    });
    cards.forEach(function (c) { grid.appendChild(c); });
  }

  /* ---------- data shaping ---------- */

  function gradeBranches(table) {
    var groups = ["Enlisted", "JNCO", "SNCO", "WO", "Officer", "Civs"];
    var idx = {};
    table.labels.forEach(function (l, i) { if (l) idx[l] = i; });
    var branches = table.rows.map(function (row) {
      var b = { name: row[idx.Branch || 0] };
      groups.forEach(function (g) { b[g] = Number(row[idx[g]] || 0); });
      return b;
    });
    return { groups: groups, branches: branches };
  }

  function branchParts(table) {
    return table.rows.map(function (row) {
      return { name: row[0], n: Number(row[1] || 0), color: BRANCH_COLORS[row[0]] || COL_NAVY };
    });
  }

  function seriesFromLine(table) {
    var names = table.labels.slice(1);
    var series = names.map(function (name) {
      return { name: name, color: SERIES_COLORS[name] || COL_IRDT, points: [] };
    });
    table.rows.slice().reverse().forEach(function (row) {
      var d = parseGDate(row[0]);
      if (!d) return;
      names.forEach(function (name, i) {
        series[i].points.push({ x: d, y: Number(row[i + 1] || 0) });
      });
    });
    return series;
  }

  function monthlyFromLine(table) {
    var buckets = {};
    var order = [];
    table.rows.forEach(function (row) {
      var d = parseGDate(row[0]);
      if (!d) return;
      var key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      if (!buckets[key]) {
        buckets[key] = { ym: key, irdt: 0, awol: 0, promo: 0, days: 0 };
        order.push(key);
      }
      buckets[key].irdt += Number(row[1] || 0);
      buckets[key].awol += Number(row[2] || 0);
      buckets[key].promo += Number(row[3] || 0);
      buckets[key].days += 1;
    });
    order.sort();
    // Drop a leading partial month (history=365 starts mid-month). Keep the latest partial.
    if (order.length > 1 && buckets[order[0]].days < 28) order.shift();
    return order.map(function (k) {
      var b = buckets[k];
      b.partial = b.days < 28;
      return b;
    });
  }

  /* ---------- build ---------- */

  function fillMoreGrid(pgrid, line365, proposed) {
    if (line365 && line365.length) {
      var cM = card("IRDT, promotions & AWOL by month",
        "Aggregated from the same daily feed as the 30-day chart. The latest month is to date.");
      cM.classList.add("span-12");
      var monthSeries = [
        { name: "Basic Trainings", color: SERIES_COLORS["Basic Trainings"],
          points: line365.map(function (m) { return { x: new Date(m.ym + "-01"), y: m.irdt }; }) },
        { name: "AWOL", color: SERIES_COLORS.AWOL,
          points: line365.map(function (m) { return { x: new Date(m.ym + "-01"), y: m.awol }; }) },
        { name: "Promotions", color: SERIES_COLORS.Promotions,
          points: line365.map(function (m) { return { x: new Date(m.ym + "-01"), y: m.promo }; }) }
      ];
      // For monthly, a grouped bar is clearer than a daily-style line with month ticks
      var W = 760, H = 250, left = 32, right = 10, top = 16, bottom = 36;
      var iw = W - left - right, ih = H - top - bottom;
      var mx = niceMax(maxOf(line365.map(function (m) { return Math.max(m.irdt, m.awol, m.promo); })));
      var groupW = iw / line365.length;
      var barW = Math.max((groupW - 8) / 3, 4);
      var svgM = NS("svg", {
        class: "pts-stats-chart", viewBox: "0 0 " + W + " " + H, role: "img",
        "aria-label": "Monthly IRDT, promotions and AWOL"
      });
      [0, 0.5, 1].forEach(function (t) {
        var y = top + ih - ih * t;
        svgM.appendChild(NS("line", { class: "ch-grid", x1: left, x2: left + iw, y1: y, y2: y }));
        svgM.appendChild(NS("text", { x: left - 6, y: y + 4, "text-anchor": "end" }, String(Math.round(mx * t))));
      });
      var keys = [
        { k: "irdt", color: SERIES_COLORS["Basic Trainings"], name: "Basic Trainings" },
        { k: "awol", color: SERIES_COLORS.AWOL, name: "AWOL" },
        { k: "promo", color: SERIES_COLORS.Promotions, name: "Promotions" }
      ];
      line365.forEach(function (m, i) {
        var gx = left + i * groupW + 4;
        keys.forEach(function (key, ki) {
          var v = m[key.k];
          var h = mx ? (v / mx) * ih : 0;
          var x = gx + ki * barW;
          var y = top + ih - h;
          var r = NS("rect", {
            x: x.toFixed(1), y: y.toFixed(1), width: Math.max(barW - 1, 1).toFixed(1),
            height: Math.max(h, 0).toFixed(1), fill: key.color, rx: 1.5,
            opacity: m.partial ? "0.7" : "1"
          });
          bindTip(r, (function (month, name, value, col) {
            return function () {
              return tipHTML({ head: month, series: name, value: fmtNum(value), color: col });
            };
          })(ymLabel(m.ym, m.partial), key.name, v, key.color));
          r.setAttribute("aria-label", key.name + ", " + ymLabel(m.ym, m.partial) + ": " + v);
          svgM.appendChild(r);
        });
        svgM.appendChild(NS("text", {
          x: (gx + (barW * 3) / 2).toFixed(1), y: H - 8, "text-anchor": "middle", style: "font-size:10px"
        }, ymLabel(m.ym, false).replace(/ \d{2}$/, function (s) { return s; })));
      });
      cM.appendChild(legend(keys.map(function (k) { return { label: k.name, color: k.color }; })));
      cM.appendChild(scrollWrap(svgM));
      cM.appendChild(text("p", "pts-stats-footnote",
        "Labels use month + year. A slightly faded last column means the month is still in progress."));
      pgrid.appendChild(cM);
    }

    if (proposed) {
      if (proposed.status_mix) {
        var cMix = card("Current force status",
          (proposed.current_force || "") + " people with a personnel log since 2020, including leave and reserve. Close to the page's Overall of 385.");
        cMix.classList.add("span-6");
        var mix = el("div", "pts-stats-mix");
        proposed.status_mix.forEach(function (st) {
          var pill = el("span", "pts-stats-pill");
          pill.appendChild(el("strong", "", String(st.n)));
          pill.appendChild(document.createTextNode(st.label));
          mix.appendChild(pill);
        });
        cMix.appendChild(mix);
        if (proposed.time_in_service) {
          cMix.appendChild(text("p", "card-note", "Average time in service"));
          cMix.appendChild(hBars(proposed.time_in_service.map(function (t) {
            return {
              label: t.group, n: t.avg_years, value: t.avg_years + " yr",
              color: GROUP_COLORS[t.group],
              tipHead: t.group, tipSeries: "Avg. time in service",
              title: t.group + ": " + t.avg_years + " years"
            };
          }), COL_WO));
        }
        pgrid.appendChild(cMix);
      }

      if (proposed.offices) {
        var cO = card("Personnel by office",
          "Current-force members holding a billet.");
        cO.classList.add("span-7");
        cO.appendChild(hBars(proposed.offices.map(function (o) {
          return {
            label: o.abbrev, n: o.holders, value: String(o.holders),
            title: o.name + ": " + o.holders,
            tipHead: o.name, tipSeries: "Billet holders"
          };
        }), COL_WO));
        cO.appendChild(text("p", "pts-stats-footnote",
          "Most of the force is not assigned to an office billet — these are filled leadership and staff seats only."));
        pgrid.appendChild(cO);
      }

      if (proposed.time_in_rank) {
        var cT = card("Average time in rank",
          "Days since the last promotion to the member's current rank, among the current force.");
        cT.classList.add("span-6");
        cT.appendChild(hBars(proposed.time_in_rank.map(function (t) {
          return {
            label: t.group,
            n: t.avg_months,
            value: t.avg_months + " mo",
            title: t.group + ": " + t.avg_months + " months (" + t.avg_days + " days), n=" + t.n,
            color: GROUP_COLORS[t.group],
            tipHead: t.group,
            tipSeries: "Avg. time in rank",
            tipFoot: t.avg_days + " days · n=" + t.n
          };
        }), COL_WO));
        cT.appendChild(text("p", "pts-stats-footnote",
          "Enlisted and JNCO move quickly; a few long-sitting members pull the average up."));
        pgrid.appendChild(cT);
      }

      if (proposed.top_promoters_30d) {
        var cP = card("Top promoters, last 30 days",
          "Promotions issued, not counting IRDT (Civilian → Seaman Recruit).");
        cP.classList.add("span-5");
        var ul = el("ol", "pts-stats-list");
        proposed.top_promoters_30d.slice(0, 8).forEach(function (p, i) {
          var li = el("li");
          li.appendChild(text("span", "rank", String(i + 1)));
          var a = el("a");
          a.href = "index.php?page=sailor&s_id=" + p.s_id;
          a.textContent = p.name;
          var meta = el("span", "meta", p.abb || "");
          a.appendChild(meta);
          li.appendChild(a);
          li.appendChild(text("span", "count", String(p.n)));
          ul.appendChild(li);
        });
        cP.appendChild(ul);
        if (proposed.top_trainers_30d && proposed.top_trainers_30d[0]) {
          var tr = proposed.top_trainers_30d[0];
          cP.appendChild(text("p", "pts-stats-footnote",
            "Most IRDTs in the same window: " + tr.name + " (" + tr.abb + ") with " + tr.n + "."));
        }
        pgrid.appendChild(cP);
      }

      if (proposed.feats_eligible) {
        var cF = card("FEAT completion, of those eligible",
          "Share of the current force at or above the FEAT's minimum rank who have it. Average holdings: " +
          (proposed.feat_avg != null ? proposed.feat_avg : "—") + " of 40.");
        cF.classList.add("span-7");
        cF.appendChild(hBars(proposed.feats_eligible.map(function (f) {
          return {
            label: f.tag,
            n: f.pct,
            value: f.pct + "%",
            title: f.name + ": " + f.holders + " of " + f.eligible + " eligible (" + f.pct + "%)",
            tipHead: f.name,
            tipSeries: "Eligible members holding this FEAT",
            pct: f.pct + "%",
            value: f.holders + " / " + f.eligible
          };
        }), COL_WO));
        cF.appendChild(text("p", "pts-stats-footnote",
          (proposed.feat_all40 || 0) + " members hold every FEAT; " +
          (proposed.feat_none || 0) + " of the current force hold none (typically new recruits)."));
        pgrid.appendChild(cF);
      }

      if (proposed.awards_monthly) {
        var cA = card("Medals awarded",
          (proposed.awards_12mo_total ? proposed.awards_12mo_total.toLocaleString("en-US") + " awards since 1 Nov 2025. " : "") +
          "Spikes line up with parade / mass-award months.");
        cA.classList.add("span-12");
        var splitA = el("div", "pts-stats-split");
        splitA.appendChild(scrollWrap(monthBars(proposed.awards_monthly.map(function (m) {
          return { n: m.n, label: ymLabel(m.ym, m.partial), short: ymLabel(m.ym, false).replace(/ /g, "\u00a0"), partial: !!m.partial };
        }), COL_PROMO, "Medals awarded by month")));
        if (proposed.top_medals_12mo) {
          var ulm = el("ol", "pts-stats-list");
          proposed.top_medals_12mo.slice(0, 6).forEach(function (m, i) {
            var li = el("li");
            li.appendChild(text("span", "rank", String(i + 1)));
            var name = el("span");
            name.innerHTML = "<strong>" + m.acronym + "</strong> <span class='meta'>" + m.name + "</span>";
            li.appendChild(name);
            li.appendChild(text("span", "count", String(m.n)));
            ulm.appendChild(li);
          });
          splitA.appendChild(ulm);
        }
        cA.appendChild(splitA);
        if (proposed.awards_people != null) {
          cA.appendChild(text("p", "pts-stats-footnote",
            proposed.awards_people + " of " + (proposed.feat_n || proposed.current_force || "") +
            " current-force members hold at least one medal; " +
            (proposed.awards_none || 0) + " hold none. " +
            (proposed.awards_held ? proposed.awards_held.toLocaleString("en-US") + " awards on record for the current force." : "")));
        }
        pgrid.appendChild(cA);
      }

      if (proposed.retention_monthly) {
        var cR = card("IRDT class retention",
          "Share of each month's basic-training class that is still in the current force today.");
        cR.classList.add("span-5");
        cR.appendChild(hBars(proposed.retention_monthly.map(function (m) {
          return {
            label: ymLabel(m.ym, m.partial),
            n: m.pct,
            value: m.still + "/" + m.joined,
            title: ymLabel(m.ym, m.partial) + ": " + m.still + " of " + m.joined + " still current (" + m.pct + "%)",
            tipHead: ymLabel(m.ym, m.partial),
            tipSeries: "Still in the current force",
            pct: m.pct + "%"
          };
        }), COL_IRDT));
        if (proposed.retention_cohorts) {
          var bits = proposed.retention_cohorts.map(function (c) {
            return c.label + ": " + c.still + " of " + c.joined + " (" + c.pct + "%)";
          });
          cR.appendChild(text("p", "pts-stats-footnote",
            "Cohorts measured today. " + bits.join(". ") + ". High turnover after the first weeks is typical here — most exits are AWOL or resignation."));
        }
        pgrid.appendChild(cR);
      }
    }


    if (proposed && proposed.outcomes_monthly && proposed.outcomes_monthly.length) {
      var OUTCOME_COLORS = {
        honorable: "#3dd68c",
        discharge: "#d4a05a",
        executive: "#c4473c",
        never_rehire: "#7a2434",
        dishonorable: "#e4453a",
        awol: "#3b82f6",
        reinstatement: "var(--ui-accent)",
        pardon: "#8b86e0"
      };
      var OUTCOME_LABELS = {
        honorable: "Honorable Discharge",
        discharge: "Discharge",
        executive: "Executive Discharge",
        never_rehire: "NEVER REHIRE",
        dishonorable: "Dishonorable Discharge",
        awol: "AWOL",
        reinstatement: "Reinstatement",
        pardon: "Pardon"
      };
      var oSeries = (proposed.outcomes_series || []).map(function (s) {
        return {
          key: s.key,
          label: s.label || OUTCOME_LABELS[s.key] || s.key,
          color: OUTCOME_COLORS[s.key] || COL_WO,
          n: s.n
        };
      }).filter(function (s) { return s.n > 0; });
      if (!oSeries.length) {
        oSeries = Object.keys(OUTCOME_LABELS).map(function (k) {
          var n = proposed.outcomes_monthly.reduce(function (s, m) { return s + (Number(m[k]) || 0); }, 0);
          return { key: k, label: OUTCOME_LABELS[k], color: OUTCOME_COLORS[k], n: n };
        }).filter(function (s) { return s.n > 0; });
      }
      var cOut = card(
        "Discharges, reinstatements & pardons",
        "Personnel-log events by month for the last 12 months. The latest month is to date."
      );
      cOut.classList.add("span-12");
      cOut.appendChild(legend(oSeries.map(function (s) {
        return { label: s.label, color: s.color, value: s.n };
      })));
      cOut.appendChild(scrollWrap(stackedMonthBars(
        proposed.outcomes_monthly, oSeries,
        "Monthly discharges, reinstatements and pardons"
      )));
      cOut.appendChild(text("p", "pts-stats-footnote",
        "Stacked by type. A slightly faded last column means the month is still in progress."));
      pgrid.appendChild(cOut);
    }

    reorderMoreCards(pgrid);

  }

  function build(grade, branchAll, branchE4, line30, line365, proposed) {
    var host = document.querySelector(".container-fluid h1");
    if (!host) return;
    var container = host.parentElement;
    var kpis = readKpis();
    var overall = 0;
    kpis.forEach(function (k) { if (k.label === "Overall") overall = k.num; });

    var root = el("div", "pts-stats");
    var header = el("div", "pts-stats-header");
    header.appendChild(text("h1", "", "Statistics"));
    var last = line30 && line30[0] && line30[0].points.length
      ? line30[0].points[line30[0].points.length - 1].x
      : null;
    var sub = "Current force snapshot";
    if (last) {
      sub += " · " + last.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
    }
    header.appendChild(text("p", "pts-stats-sub", sub));
    root.appendChild(header);

    var kpiWrap = el("div", "pts-stats-kpis");
    kpis.forEach(function (k) {
      var tile = el("div", "pts-stats-kpi" + (k.label === "Overall" ? " is-overall" : ""));
      tile.style.setProperty("--kpi-accent", kpiAccent(k.label));
      tile.appendChild(el("span", "kpi-icon", '<i class="' + k.icon + '" aria-hidden="true"></i>'));
      tile.appendChild(text("span", "kpi-value", k.value));
      tile.appendChild(text("span", "kpi-label", k.label));
      if (overall && k.label !== "Overall") {
        tile.appendChild(text("span", "kpi-share", (100 * k.num / overall).toFixed(0) + "% of force"));
      }
      kpiWrap.appendChild(tile);
    });
    root.appendChild(kpiWrap);

    var grid = el("div", "pts-stats-grid");

    if (grade) {
      var c = card("Personnel by branch", "Stacked by rank group, including civilians attached to a branch.");
      c.classList.add("span-12");
      c.appendChild(legend(grade.groups.map(function (g) {
        return { label: g, color: GROUP_COLORS[g] };
      })));
      c.appendChild(scrollWrap(stackedBars(grade.branches, grade.groups)));
      c.appendChild(branchTable(grade));
      grid.appendChild(c);
    }

    if (line30) {
      var sums = line30.map(function (s) {
        var tot = 0;
        s.points.forEach(function (p) { tot += p.y; });
        return { label: s.name, color: s.color, value: tot };
      });
      var c2 = card("Activity, last 30 days",
        sums.map(function (s) { return s.label + " " + s.value; }).join(" · "));
      c2.classList.add("span-7");
      c2.appendChild(legend(sums));
      c2.appendChild(scrollWrap(lineChart(line30, 680)));
      grid.appendChild(c2);
    }

    if (branchAll && branchE4) {
      var c3 = card("Branch mix", "Share of the force by branch. Enlisted+ is everyone; E4+ starts at JNCO.");
      c3.classList.add("span-5");
      var donuts = el("div", "pts-stats-donuts");
      [
        { title: "Enlisted+", parts: branchAll },
        { title: "E4+", parts: branchE4 }
      ].forEach(function (blk) {
        var total = blk.parts.reduce(function (s, p) { return s + p.n; }, 0);
        var box = el("div", "pts-stats-donut-block");
        box.appendChild(text("h3", "", blk.title));
        box.appendChild(donut(blk.parts, total, blk.title));
        box.appendChild(legend(blk.parts.map(function (p) {
          return { label: p.name, color: p.color, value: p.n };
        })));
        donuts.appendChild(box);
      });
      c3.appendChild(donuts);
      grid.appendChild(c3);
    }

    root.appendChild(grid);

    /* Extra stats (same cards as before, presented without endpoint notes). */
    var prop = el("section", "pts-stats-more");
    prop.appendChild(text("h2", "pts-stats-more-heading", "More stats"));
    var pgrid = el("div", "pts-stats-grid");

    fillMoreGrid(pgrid, line365, proposed);
    prop.hidden = !pgrid.children.length;
    prop.appendChild(pgrid);

    root.appendChild(prop);

    container.classList.add("pts-stats-enhanced");
    container.insertBefore(root, container.firstChild);
  }

  /* Paint the "More stats" section (12-month chart + stats_extra cards)
     without rebuilding the already-visible KPI / pie / 30-day dashboard. */
  function paintMore(line365, proposed) {
    var root = document.querySelector(".pts-stats");
    if (!root) return;
    var prop = root.querySelector(".pts-stats-more");
    if (!prop) return;
    var pgrid = prop.querySelector(".pts-stats-grid");
    if (!pgrid) {
      pgrid = el("div", "pts-stats-grid");
      prop.appendChild(pgrid);
    }
    pgrid.innerHTML = "";
    fillMoreGrid(pgrid, line365, proposed);
    prop.hidden = !pgrid.children.length;
  }

  function init() {
    if (!isStatsPage()) return;
    var got = {};
    var coreLeft = 4;
    var coreFailed = 0;
    var painted = false;
    function extras() {
      var m365 = got.line365 ? monthlyFromLine(gTable(got.line365)) : null;
      var proposed = got.proposed || null;
      if (!painted || (!m365 && !proposed)) return;
      try { paintMore(m365, proposed); }
      catch (e) { if (window.console) console.warn("[pts-beta] stats more", e); }
    }
    function coreDone() {
      coreLeft--;
      if (coreLeft > 0) return;
      if (coreFailed >= 4) return;
      try {
        var grade = got.grade ? gradeBranches(gTable(got.grade)) : null;
        var bAll = got.branch ? branchParts(gTable(got.branch)) : null;
        var bE4 = got.branchJnco ? branchParts(gTable(got.branchJnco)) : null;
        var s30 = got.line30 ? seriesFromLine(gTable(got.line30)) : null;
        build(grade, bAll, bE4, s30, null, null);
        painted = true;
        extras();
      } catch (e) {
        if (window.console) console.warn("[pts-beta] stats", e);
      }
    }
    function load(key, query, onDone) {
      getJson(statsUrl(query), function (err, data) {
        if (err || !data) {
          if (onDone === coreDone) coreFailed++;
        } else {
          got[key] = data;
        }
        onDone();
      });
    }
    load("grade", "soldiers_by_grade", coreDone);
    load("branch", "soldiers_by_branch_active", coreDone);
    load("branchJnco", "soldiers_by_branch_jnco_active", coreDone);
    load("line30", "basic_trainings&history=30", coreDone);
    /* These two stay in flight in parallel, but no longer block first paint. */
    load("line365", "basic_trainings&history=365", extras);
    load("proposed", "proposed", extras);
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();





/* ---------------------------------------------------------------------------
   Personnel directory (page=office, page=council, page=discharged)
   Beta-only: card grids, in-page section chips, searchable discharge lists.
   Isolated IIFE — merge-friendly with concurrent sidebar JS/CSS work.
   Classic markup and the always-on OSAJCS/OSEAC hide are left alone.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var HIDDEN = { OSAJCS: true, OSEAC: true, ICSD: true, CET: true };
  var NAME_RE = /Office of the Senior Enlisted Advisor to the Chairman|\bOSEAC\b|\bOSAJCS\b|Interactive Combat Simulation Division|\bICSD\b/i;

  var OFFICE_ICONS = {
    CET: "fa-solid fa-handshake",
    ICSD: "fa-solid fa-crosshairs",
    JDT: "fa-solid fa-flag",
    OCJCS: "fa-solid fa-star",
    OGSA: "fa-solid fa-globe",
    OJAG: "fa-solid fa-scale-balanced",
    OJFD: "fa-solid fa-graduation-cap",
    OJSIG: "fa-solid fa-magnifying-glass",
    OME: "fa-solid fa-flask-vial",
    OMP: "fa-solid fa-users",
    OPA: "fa-solid fa-bullhorn",
    OSPC: "fa-solid fa-map",
    SOCOM: "fa-solid fa-shield-halved",
    Titans: "fa-solid fa-bolt"
  };
  var COUNCIL_ICONS = {
    "0": "fa-solid fa-anchor",
    "1": "fa-solid fa-star",
    "2": "fa-solid fa-person-military-rifle",
    "3": "fa-solid fa-plane"
  };
  var DISCHARGE_ICONS = {
    q: "fa-solid fa-award",
    f: "fa-solid fa-ban",
    x: "fa-solid fa-clock-rotate-left",
    w: "fa-solid fa-person-walking",
    n: "fa-solid fa-user-slash",
    m: "fa-solid fa-file-circle-xmark",
    e: "fa-solid fa-gavel"
  };
  var DISCHARGE_BLURBS = {
    q: "Honorable separations, listed with date and reason.",
    f: "Dishonorable separations, listed with date and reason.",
    x: "Personnel who retired from service.",
    w: "Absent without leave.",
    n: "Flagged as ineligible for rehire.",
    m: "General / other discharges.",
    e: "Executive discharges issued by senior command."
  };

  /* Fallback catalogs for detail pages (no <select> on those views).
     Index pages always build from the live <select>, so new options appear
     automatically. Hidden office codes are skipped everywhere. */
  var OFFICE_CATALOG = [
    { code: "JDT", abbrev: "JDT", name: "Joint Ceremonial Drill Team" },
    { code: "OCJCS", abbrev: "OCJCS", name: "Office of the Chairman of the Joint-Chiefs of Staff" },
    { code: "OGSA", abbrev: "OISA", name: "Office of International Security Affairs" },
    { code: "OJAG", abbrev: "OJAG", name: "Office of the Judge Advocate General" },
    { code: "OJFD", abbrev: "OJFD", name: "Office of Joint Force Development" },
    { code: "OJSIG", abbrev: "OJSIG", name: "Office of the Joint Staff Inspector General" },
    { code: "OME", abbrev: "OOT&E", name: "Office of Operational Tests & Evaluations" },
    { code: "OMP", abbrev: "OMP", name: "Office of Manpower and Personnel" },
    { code: "OPA", abbrev: "OPA", name: "Office of Public Affairs" },
    { code: "OSPC", abbrev: "OSP&C", name: "Office of Strategies, Plans, & Capabilities" },
    { code: "SOCOM", abbrev: "USSOCOM", name: "United States Special Operations Command" },
    { code: "Titans", abbrev: "Titans", name: "Titans" }
  ];
  var COUNCIL_CATALOG = [
    { code: "0", name: "Navy" },
    { code: "1", name: "Marines" },
    { code: "2", name: "Army" },
    { code: "3", name: "Air Force" }
  ];
  var DISCHARGE_CATALOG = [
    { code: "q", name: "Honorably Discharged" },
    { code: "f", name: "Dishonorably Discharged" },
    { code: "x", name: "Retired" },
    { code: "w", name: "AWOL" },
    { code: "n", name: "Never Rehire" },
    { code: "m", name: "Discharged" },
    { code: "e", name: "Executively Discharged" }
  ];

  function qs(name) {
    var m = new RegExp("[?&]" + name + "=([^&#]*)", "i").exec(location.search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }
  function pageOf() {
    return (qs("page") || "").toLowerCase();
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function isHiddenCode(v) { return HIDDEN[String(v || "").trim().toUpperCase()] === true; }
  function isHiddenText(v) { return NAME_RE.test(String(v || "")); }
  function isHiddenItem(code, label) { return isHiddenCode(code) || isHiddenText(label); }

  function parseOptionLabel(label, code) {
    var text = String(label || "").replace(/\s+/g, " ").trim();
    var m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(text);
    if (m) return { code: code, name: m[1].trim(), abbrev: m[2].trim() };
    return { code: code, name: text || code, abbrev: code };
  }

  function optionsFromSelect(sel) {
    var out = [];
    if (!sel) return out;
    for (var i = 0; i < sel.options.length; i++) {
      var o = sel.options[i];
      if (!o.value || o.disabled) continue;
      if (isHiddenItem(o.value, o.textContent)) continue;
      var item = parseOptionLabel((o.textContent || "").replace(/\s+/g, " ").trim(), o.value);
      var seal = o.getAttribute("data-seal");
      if (seal) item.seal = seal;
      out.push(item);
    }
    return out;
  }

  function directoryNav(current) {
    var nav = document.createElement("nav");
    nav.className = "pd-switch";
    nav.setAttribute("aria-label", "Personnel sections");
    var links = [
      { id: "office", href: "index.php?page=office", icon: "fa-solid fa-shield-halved", label: "Offices" },
      { id: "council", href: "index.php?page=council", icon: "fa-solid fa-star-of-life", label: "Branch Councils" },
      { id: "discharged", href: "index.php?page=discharged", icon: "fa-solid fa-skull-crossbones", label: "Discharges" }
    ];
    links.forEach(function (l) {
      var a = document.createElement("a");
      a.href = l.href;
      if (l.id === current) a.setAttribute("aria-current", "page");
      a.innerHTML = '<i class="' + l.icon + '" aria-hidden="true"></i><span>' + esc(l.label) + "</span>";
      nav.appendChild(a);
    });
    return nav;
  }

  function chipRow(items, current, hrefOf) {
    var row = document.createElement("div");
    row.className = "pd-chip-row";
    row.setAttribute("role", "navigation");
    row.setAttribute("aria-label", "Jump to another entry");
    items.forEach(function (it) {
      if (isHiddenItem(it.code, it.name) || isHiddenText(it.abbrev || "")) return;
      var a = document.createElement("a");
      a.className = "pd-chip" + (String(it.code) === String(current) ? " is-current" : "");
      a.href = hrefOf(it);
      if (String(it.code) === String(current)) a.setAttribute("aria-current", "page");
      a.textContent = it.abbrev || it.name;
      a.title = it.name || it.abbrev || it.code;
      row.appendChild(a);
    });
    return row;
  }

  function placeAfterHeading(container, node) {
    var h = container.querySelector("h1, h2.mb-0, h2");
    if (h && h.parentNode === container) container.insertBefore(node, h.nextSibling);
    else container.insertBefore(node, container.firstChild);
  }

  function enhanceBack(anchor, label) {
    if (!anchor) return;
    anchor.classList.add("pd-back");
    if (!anchor.querySelector(".pd-back-label")) {
      var span = document.createElement("span");
      span.className = "pd-back-label";
      span.textContent = label;
      anchor.appendChild(span);
    }
  }

  function iconFor(kind, code) {
    if (kind === "office") return OFFICE_ICONS[code] || "fa-solid fa-building-flag";
    if (kind === "council") return COUNCIL_ICONS[code] || "fa-solid fa-star-of-life";
    return DISCHARGE_ICONS[code] || "fa-solid fa-file-lines";
  }

  function ensureDischargeTileStyles() {
    if (document.getElementById("pts-disc-tiles")) return;
    var s = document.createElement("style");
    s.id = "pts-disc-tiles";
    s.textContent = "/* Discharges hub tiles: hist1 type colors, by href/type (not position). */\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f {\n  background: linear-gradient(160deg, rgba(228, 69, 58, 0.34) 0%, rgba(228, 69, 58, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(228, 69, 58, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f:focus-visible {\n  background: linear-gradient(160deg, rgba(228, 69, 58, 0.46) 0%, rgba(228, 69, 58, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(228, 69, 58, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f .pd-card-icon {\n  color: #e4453a;\n  background: rgba(228, 69, 58, 0.18);\n  border-color: rgba(228, 69, 58, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=f\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-f:focus-visible .pd-card-icon {\n  background: rgba(228, 69, 58, 0.28);\n  border-color: rgba(228, 69, 58, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e {\n  background: linear-gradient(160deg, rgba(228, 69, 58, 0.34) 0%, rgba(228, 69, 58, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(228, 69, 58, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e:focus-visible {\n  background: linear-gradient(160deg, rgba(228, 69, 58, 0.46) 0%, rgba(228, 69, 58, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(228, 69, 58, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e .pd-card-icon {\n  color: #e4453a;\n  background: rgba(228, 69, 58, 0.18);\n  border-color: rgba(228, 69, 58, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=e\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-e:focus-visible .pd-card-icon {\n  background: rgba(228, 69, 58, 0.28);\n  border-color: rgba(228, 69, 58, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q {\n  background: linear-gradient(160deg, rgba(61, 214, 140, 0.34) 0%, rgba(61, 214, 140, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(61, 214, 140, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q:focus-visible {\n  background: linear-gradient(160deg, rgba(61, 214, 140, 0.46) 0%, rgba(61, 214, 140, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(61, 214, 140, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q .pd-card-icon {\n  color: #3dd68c;\n  background: rgba(61, 214, 140, 0.18);\n  border-color: rgba(61, 214, 140, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=q\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-q:focus-visible .pd-card-icon {\n  background: rgba(61, 214, 140, 0.28);\n  border-color: rgba(61, 214, 140, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w {\n  background: linear-gradient(160deg, rgba(59, 130, 246, 0.34) 0%, rgba(59, 130, 246, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(59, 130, 246, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w:focus-visible {\n  background: linear-gradient(160deg, rgba(59, 130, 246, 0.46) 0%, rgba(59, 130, 246, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(59, 130, 246, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w .pd-card-icon {\n  color: #3b82f6;\n  background: rgba(59, 130, 246, 0.18);\n  border-color: rgba(59, 130, 246, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=w\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-w:focus-visible .pd-card-icon {\n  background: rgba(59, 130, 246, 0.28);\n  border-color: rgba(59, 130, 246, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n {\n  background: linear-gradient(160deg, rgba(196, 71, 60, 0.34) 0%, rgba(196, 71, 60, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(196, 71, 60, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n:focus-visible {\n  background: linear-gradient(160deg, rgba(196, 71, 60, 0.46) 0%, rgba(196, 71, 60, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(196, 71, 60, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n .pd-card-icon {\n  color: #c4473c;\n  background: rgba(196, 71, 60, 0.18);\n  border-color: rgba(196, 71, 60, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=n\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-n:focus-visible .pd-card-icon {\n  background: rgba(196, 71, 60, 0.28);\n  border-color: rgba(196, 71, 60, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x {\n  background: linear-gradient(160deg, rgba(156, 207, 99, 0.34) 0%, rgba(156, 207, 99, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(156, 207, 99, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x:focus-visible {\n  background: linear-gradient(160deg, rgba(156, 207, 99, 0.46) 0%, rgba(156, 207, 99, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(156, 207, 99, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x .pd-card-icon {\n  color: #9ccf63;\n  background: rgba(156, 207, 99, 0.18);\n  border-color: rgba(156, 207, 99, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=x\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-x:focus-visible .pd-card-icon {\n  background: rgba(156, 207, 99, 0.28);\n  border-color: rgba(156, 207, 99, 0.7);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"],html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m {\n  background: linear-gradient(160deg, rgba(224, 120, 106, 0.34) 0%, rgba(224, 120, 106, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(224, 120, 106, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"]:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"]:focus-visible,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m:hover,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m:focus-visible {\n  background: linear-gradient(160deg, rgba(224, 120, 106, 0.46) 0%, rgba(224, 120, 106, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(224, 120, 106, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"] .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m .pd-card-icon {\n  color: #e0786a;\n  background: rgba(224, 120, 106, 0.18);\n  border-color: rgba(224, 120, 106, 0.45);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"]:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card[href*=\"type=m\"]:focus-visible .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m:hover .pd-card-icon,html.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub--discharged a.pd-card.pd-card--disc-m:focus-visible .pd-card-icon {\n  background: rgba(224, 120, 106, 0.28);\n  border-color: rgba(224, 120, 106, 0.7);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=f\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-f {\n  background: linear-gradient(160deg, rgba(155, 22, 18, 0.16) 0%, rgba(155, 22, 18, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(155, 22, 18, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=f\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=f\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-f:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-f:focus-visible {\n  background: linear-gradient(160deg, rgba(155, 22, 18, 0.24) 0%, rgba(155, 22, 18, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(155, 22, 18, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=f\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-f .pd-card-icon {\n  color: #9b1612;\n  background: rgba(155, 22, 18, 0.12);\n  border-color: rgba(155, 22, 18, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=e\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-e {\n  background: linear-gradient(160deg, rgba(155, 22, 18, 0.16) 0%, rgba(155, 22, 18, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(155, 22, 18, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=e\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=e\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-e:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-e:focus-visible {\n  background: linear-gradient(160deg, rgba(155, 22, 18, 0.24) 0%, rgba(155, 22, 18, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(155, 22, 18, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=e\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-e .pd-card-icon {\n  color: #9b1612;\n  background: rgba(155, 22, 18, 0.12);\n  border-color: rgba(155, 22, 18, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=q\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-q {\n  background: linear-gradient(160deg, rgba(21, 128, 61, 0.16) 0%, rgba(21, 128, 61, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(21, 128, 61, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=q\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=q\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-q:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-q:focus-visible {\n  background: linear-gradient(160deg, rgba(21, 128, 61, 0.24) 0%, rgba(21, 128, 61, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(21, 128, 61, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=q\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-q .pd-card-icon {\n  color: #15803d;\n  background: rgba(21, 128, 61, 0.12);\n  border-color: rgba(21, 128, 61, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=w\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-w {\n  background: linear-gradient(160deg, rgba(29, 78, 216, 0.16) 0%, rgba(29, 78, 216, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(29, 78, 216, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=w\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=w\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-w:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-w:focus-visible {\n  background: linear-gradient(160deg, rgba(29, 78, 216, 0.24) 0%, rgba(29, 78, 216, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(29, 78, 216, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=w\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-w .pd-card-icon {\n  color: #1d4ed8;\n  background: rgba(29, 78, 216, 0.12);\n  border-color: rgba(29, 78, 216, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=n\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-n {\n  background: linear-gradient(160deg, rgba(127, 29, 29, 0.16) 0%, rgba(127, 29, 29, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(127, 29, 29, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=n\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=n\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-n:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-n:focus-visible {\n  background: linear-gradient(160deg, rgba(127, 29, 29, 0.24) 0%, rgba(127, 29, 29, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(127, 29, 29, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=n\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-n .pd-card-icon {\n  color: #7f1d1d;\n  background: rgba(127, 29, 29, 0.12);\n  border-color: rgba(127, 29, 29, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=x\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-x {\n  background: linear-gradient(160deg, rgba(79, 122, 30, 0.16) 0%, rgba(79, 122, 30, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(79, 122, 30, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=x\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=x\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-x:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-x:focus-visible {\n  background: linear-gradient(160deg, rgba(79, 122, 30, 0.24) 0%, rgba(79, 122, 30, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(79, 122, 30, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=x\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-x .pd-card-icon {\n  color: #4f7a1e;\n  background: rgba(79, 122, 30, 0.12);\n  border-color: rgba(79, 122, 30, 0.35);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=m\"],html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-m {\n  background: linear-gradient(160deg, rgba(180, 68, 56, 0.16) 0%, rgba(180, 68, 56, 0.06) 100%), var(--ui-bg-raised);\n  border-color: rgba(180, 68, 56, 0.4);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=m\"]:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=m\"]:focus-visible,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-m:hover,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-m:focus-visible {\n  background: linear-gradient(160deg, rgba(180, 68, 56, 0.24) 0%, rgba(180, 68, 56, 0.1) 100%), var(--ui-bg-raised);\n  border-color: rgba(180, 68, 56, 0.55);\n}\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card[href*=\"type=m\"] .pd-card-icon,html.pts-beta[data-theme=\"dress-whites\"] .pd-hub--discharged a.pd-card.pd-card--disc-m .pd-card-icon {\n  color: #b44438;\n  background: rgba(180, 68, 56, 0.12);\n  border-color: rgba(180, 68, 56, 0.35);\n}";
    document.head.appendChild(s);
  }

  function ensureCouncilTileStyles() {
    if (document.getElementById("pts-councils-tiles")) return;
    var s = document.createElement("style");
    s.id = "pts-councils-tiles";
    s.textContent = "/* Page-scoped: Branch Councils index tiles only (page=council). */\nhtml.pts-beta .pd-grid--councils {\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 1rem;\n}\nhtml.pts-beta .pd-grid--councils a.pd-card {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  text-align: center;\n  min-height: 13.5rem;\n  padding: 1.85rem 1.15rem 1.6rem;\n  gap: 0.95rem;\n}\nhtml.pts-beta .pd-grid--councils .pd-card-icon {\n  grid-row: auto;\n  width: 4.5rem;\n  height: 4.5rem;\n  border-radius: 50%;\n  font-size: 2.15rem;\n  background: rgba(255, 255, 255, 0.06);\n}\nhtml.pts-beta .pd-grid--councils .pd-card-title {\n  font-size: 1.2rem;\n  font-weight: 700;\n  letter-spacing: 0.06em;\n}\nhtml.pts-beta .pd-grid--councils .pd-card--navy .pd-card-icon { color: #fff; }\nhtml.pts-beta .pd-grid--councils .pd-card--marines .pd-card-icon { color: #e44b4b; }\nhtml.pts-beta .pd-grid--councils .pd-card--army .pd-card-icon { color: #3dba6c; }\nhtml.pts-beta .pd-grid--councils .pd-card--airforce .pd-card-icon { color: #3b9eff; }\nhtml.pts-beta .pd-grid--councils a.pd-card:hover .pd-card-icon,\nhtml.pts-beta .pd-grid--councils a.pd-card:focus-visible .pd-card-icon {\n  background: rgba(255, 255, 255, 0.1);\n}\n@media (max-width: 991.98px) {\n  html.pts-beta .pd-grid--councils {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n@media (max-width: 575.98px) {\n  html.pts-beta .pd-grid--councils {\n    grid-template-columns: minmax(0, 1fr);\n  }\n  html.pts-beta .pd-grid--councils a.pd-card {\n    min-height: 11.5rem;\n  }\n}\n/* Dress Whites: same subtle disc for every branch; badges are full-color. */\nhtml.pts-beta[data-theme=\"dress-whites\"] .pd-grid--councils .pd-card-icon {\n  background: rgba(15, 30, 60, 0.08);\n}\n/* Branch tints: soft color wash per branch tile (dark themes). */\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--navy {\n  background: linear-gradient(160deg, rgba(38, 74, 140, 0.34) 0%, rgba(38, 74, 140, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(38, 74, 140, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--navy:hover,\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--navy:focus-visible {\n  background: linear-gradient(160deg, rgba(38, 74, 140, 0.46) 0%, rgba(38, 74, 140, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(38, 74, 140, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--marines {\n  background: linear-gradient(160deg, rgba(168, 32, 42, 0.34) 0%, rgba(168, 32, 42, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(168, 32, 42, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--marines:hover,\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--marines:focus-visible {\n  background: linear-gradient(160deg, rgba(168, 32, 42, 0.46) 0%, rgba(168, 32, 42, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(168, 32, 42, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--army {\n  background: linear-gradient(160deg, rgba(84, 107, 47, 0.34) 0%, rgba(84, 107, 47, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(84, 107, 47, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--army:hover,\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--army:focus-visible {\n  background: linear-gradient(160deg, rgba(84, 107, 47, 0.46) 0%, rgba(84, 107, 47, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(84, 107, 47, 0.9);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--airforce {\n  background: linear-gradient(160deg, rgba(64, 132, 214, 0.34) 0%, rgba(64, 132, 214, 0.12) 100%), var(--ui-bg-raised);\n  border-color: rgba(64, 132, 214, 0.55);\n}\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--airforce:hover,\nhtml.pts-beta:not([data-theme=\"dress-whites\"]) .pd-hub .pd-grid--councils a.pd-card.pd-card--airforce:focus-visible {\n  background: linear-gradient(160deg, rgba(64, 132, 214, 0.46) 0%, rgba(64, 132, 214, 0.18) 100%), var(--ui-bg-raised);\n  border-color: rgba(64, 132, 214, 0.9);\n}\n";
    document.head.appendChild(s);
  }

  function ensureOfficeIndexStyles() {
    if (document.getElementById("pts-office-index")) return;
    var s = document.createElement("style");
    s.id = "pts-office-index";
    s.textContent =
      "/* Offices index only: slightly larger section tabs; seals centered above the office name. */\n" +
      "html.pts-beta .pd-index--office .pd-switch { gap: 0.5rem; }\n" +
      "html.pts-beta .pd-index--office .pd-switch a {\n" +
      "  gap: 0.45rem;\n" +
      "  padding: 0.44rem 0.88rem;\n" +
      "  font-size: 1.02rem;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office .pd-switch a i { font-size: 1.05em; }\n" +
      "html.pts-beta .pd-index--office .pd-grid {\n" +
      "  grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr));\n" +
      "  gap: 1rem;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office a.pd-card {\n" +
      "  display: flex;\n" +
      "  flex-direction: column;\n" +
      "  align-items: center;\n" +
      "  justify-content: flex-start;\n" +
      "  text-align: center;\n" +
      "  min-height: 13.25rem;\n" +
      "  padding: 1.15rem 0.95rem 1.05rem;\n" +
      "  gap: 0.4rem;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office .pd-card-icon {\n" +
      "  grid-row: auto;\n" +
      "  width: 6rem;\n" +
      "  height: 6rem;\n" +
      "  margin: 0 0 0.2rem;\n" +
      "  border-radius: 0;\n" +
      "  background: transparent;\n" +
      "  color: var(--ui-accent);\n" +
      "  font-size: 1.65rem;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office .pd-card-icon .pd-card-seal {\n" +
      "  width: 6rem;\n" +
      "  height: 6rem;\n" +
      "  object-fit: contain;\n" +
      "  display: block;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office a.pd-card:not(.pd-card--seal) .pd-card-icon {\n" +
      "  border-radius: 50%;\n" +
      "  background: rgba(255, 255, 255, 0.06);\n" +
      "}\n" +
      "html.pts-beta .pd-index--office .pd-card-kicker,\n" +
      "html.pts-beta .pd-index--office .pd-card-title {\n" +
      "  text-align: center;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office .pd-card-title { font-size: 0.92rem; }\n" +
      "/* Stack seal, acronym and name in one centered column (overrides the hub's two-column card grid). */\n" +
      "html.pts-beta .pd-index--office a.pd-card {\n" +
      "  display: grid !important;\n" +
      "  grid-template-columns: minmax(0, 1fr) !important;\n" +
      "  justify-items: center !important;\n" +
      "  align-content: start !important;\n" +
      "  row-gap: 0.35rem !important;\n" +
      "  padding: 1.15rem 2rem 1.05rem !important;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office a.pd-card .pd-card-icon {\n" +
      "  width: 6rem !important;\n" +
      "  height: 6rem !important;\n" +
      "  margin: 0 0 0.35rem !important;\n" +
      "  border: 0 !important;\n" +
      "  border-radius: 0 !important;\n" +
      "  align-self: start !important;\n" +
      "  grid-row: auto !important;\n" +
      "  grid-column: 1 !important;\n" +
      "  justify-self: center !important;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office a.pd-card .pd-card-kicker,\n" +
      "html.pts-beta .pd-index--office a.pd-card .pd-card-title {\n" +
      "  grid-column: 1 !important;\n" +
      "  justify-self: center !important;\n" +
      "  text-align: center !important;\n" +
      "  margin: 0 !important;\n" +
      "}\n" +
      "html.pts-beta .pd-index--office a.pd-card .pd-card-kicker { margin-top: 0.15rem !important; }\n";
    document.head.appendChild(s);
  }

  function enhanceIndex(kind) {
    var form = document.querySelector(kind === "discharged" ? "form#gettype" : "form#getoffice");
    var sel = form && form.querySelector(kind === "office" ? "select#office" : kind === "council" ? "select#council" : "select#type");
    if (!sel || document.querySelector(".pd-index")) return;
    var items = optionsFromSelect(sel);
    if (!items.length) return;

    form.classList.add("pd-ready");
    var host = form.parentNode;
    var wrap = document.createElement("div");
    wrap.className = "pd-index" + (kind === "office" ? " pd-index--office" : "");
    if (kind === "office") ensureOfficeIndexStyles();
    if (kind === "discharged") ensureDischargeTileStyles();

    wrap.appendChild(directoryNav(kind));

    var legend = document.createElement("p");
    legend.className = "pd-legend";
    legend.textContent = kind === "office" ? "All offices" : kind === "council" ? "All branch councils" : "All discharge types";
    wrap.appendChild(legend);

    var input = null;
    var count = null;
    /* Offices and Discharges indexes: no filter bar (keep the label and grid).
       Branch Councils already has no filter. */
    if (kind !== "discharged") {
      ensureCouncilTileStyles();
    }

    var grid = document.createElement("div");
    grid.className = "pd-grid" + (kind === "council" ? " pd-grid--councils" : "");
    var COUNCIL_BRANCH = { "0": "navy", "1": "marines", "2": "army", "3": "airforce" };
    items.forEach(function (it) {
      var href = "index.php?page=" + encodeURIComponent(kind === "discharged" ? "discharged" : kind) +
        "&" + (kind === "office" ? "office" : kind === "council" ? "council" : "type") +
        "=" + encodeURIComponent(it.code);
      var a = document.createElement("a");
      a.className = "pd-card";
      if (kind === "council" && COUNCIL_BRANCH[it.code]) a.className += " pd-card--" + COUNCIL_BRANCH[it.code];
      if (kind === "discharged") a.className += " pd-card--disc-" + it.code;
      a.href = href;
      a.setAttribute("data-pd-hay", ((it.abbrev || "") + " " + (it.name || "") + " " + it.code).toLowerCase());
      var kicker = "";
      var blurb = "";
      if (kind === "discharged" && DISCHARGE_BLURBS[it.code]) {
        blurb = '<p class="pd-card-blurb">' + esc(DISCHARGE_BLURBS[it.code]) + "</p>";
      } else if (kind === "office" && it.abbrev && it.abbrev !== it.name) {
        blurb = "";
      }
      var iconInner = '<i class="' + iconFor(kind, it.code) + '"></i>';
      if (kind === "office" && it.seal) {
        iconInner = '<img class="pd-card-seal" src="' + esc(it.seal) + '" alt="" width="96" height="96" loading="lazy" decoding="async">';
        a.className += " pd-card--seal";
      }
      if (kind === "council") {
        var BI = window.__ptsBranchIcons;
        var ck = COUNCIL_BRANCH[it.code];
        if (BI && ck && BI.iconHtml && BI.ICONS[ck]) {
          BI.ensureStyles();
          iconInner = BI.iconHtml(ck, "lg");
        }
      }
      a.innerHTML =
        '<span class="pd-card-icon" aria-hidden="true">' + iconInner + "</span>" +
        kicker +
        '<span class="pd-card-title">' + esc(it.name) + "</span>" +
        blurb;
      grid.appendChild(a);
    });
    wrap.appendChild(grid);
    if (input) {
      var empty = document.createElement("p");
      empty.className = "pd-empty";
      empty.textContent = "No matches.";
      wrap.appendChild(empty);

      function applyFilter() {
        var q = (input.value || "").trim().toLowerCase();
        var cards = grid.querySelectorAll(".pd-card");
        var shown = 0;
        for (var i = 0; i < cards.length; i++) {
          var hit = !q || (cards[i].getAttribute("data-pd-hay") || "").indexOf(q) !== -1;
          cards[i].classList.toggle("is-hidden", !hit);
          if (hit) shown++;
        }
        count.textContent = q ? (shown + " of " + cards.length) : (cards.length + (kind === "office" ? " offices" : kind === "council" ? " councils" : " types"));
        wrap.classList.toggle("is-empty", shown === 0);
      }
      input.addEventListener("input", applyFilter);
      applyFilter();
    }

    host.insertBefore(wrap, form);

    var h1 = host.querySelector("h1");
    var h2 = host.querySelector("h2");
    if (h2 && kind !== "discharged") h2.hidden = true;
    if (h2 && kind === "discharged") {
      /* Keep the sailor-search hint, but the in-list filter covers this page. */
    }
  }

  function enhanceMemberFilter(root) {
    var cols = root.querySelectorAll(".id-member-col");
    if (cols.length < 8) return;
    var tools = document.createElement("div");
    tools.className = "pd-toolbar";
    var search = document.createElement("div");
    search.className = "pd-search";
    search.innerHTML = '<i class="fa-solid fa-magnifying-glass pd-search-icon" aria-hidden="true"></i>';
    var input = document.createElement("input");
    input.type = "search";
    input.setAttribute("autocomplete", "off");
    input.setAttribute("aria-label", "Filter members");
    input.placeholder = "Filter members…";
    search.appendChild(input);
    tools.appendChild(search);
    var count = document.createElement("p");
    count.className = "pd-count";
    tools.appendChild(count);
    var firstSection = root.querySelector("h2.title-bar");
    if (firstSection && firstSection.parentNode) firstSection.parentNode.insertBefore(tools, firstSection);
    else root.appendChild(tools);
    var texts = [];
    for (var i = 0; i < cols.length; i++) texts[i] = (cols[i].textContent || "").replace(/\s+/g, " ").toLowerCase();
    function apply() {
      var q = (input.value || "").trim().toLowerCase();
      var shown = 0;
      for (var j = 0; j < cols.length; j++) {
        var hit = !q || texts[j].indexOf(q) !== -1;
        cols[j].classList.toggle("is-hidden", !hit);
        if (hit) shown++;
      }
      count.textContent = q ? (shown + " of " + cols.length) : (cols.length + " members");
    }
    input.addEventListener("input", apply);
    apply();
  }

  function enhanceOfficeDetail() {
    var page = document.querySelector(".page-office");
    if (!page || page.classList.contains("pd-ready")) return;
    var code = currentOfficeCode();
    if (isHiddenCode(code) || isHiddenText((page.querySelector("h1") || {}).textContent || "")) return;
    page.classList.add("pd-ready");
    var host = page.parentNode || page;
    var back = page.querySelector('a.btn[href*="page=office"]') || host.querySelector('a.btn[href*="page=office"]');
    enhanceBack(back, "All offices");
    if (back && back.parentNode) {
      back.parentNode.insertBefore(directoryNav("office"), back);
    } else {
      host.insertBefore(directoryNav("office"), host.firstChild);
    }
    var chips = chipRow(OFFICE_CATALOG.filter(function (it) {
      return String(it.code || "").toUpperCase() !== "CET";
    }), code, function (it) {
      return "index.php?page=office&office=" + encodeURIComponent(it.code);
    });
    if (back && back.nextSibling) back.parentNode.insertBefore(chips, back.nextSibling);
    else placeAfterHeading(page, chips);
    enhanceMemberFilter(page);
  }

  function decorateCouncilIcons(page, chips, code) {
    var BI = window.__ptsBranchIcons;
    if (!BI || !page) return;
    BI.ensureStyles();
    var h1 = page.querySelector("h1");
    var key = BI.CODE[String(code)] || (h1 ? BI.keyFrom(h1.textContent, "") : "");
    if (h1 && key) {
      h1.classList.add("pts-bicon-title");
      BI.decorate(h1, key, "lg");
    }
    if (!chips) return;
    var as = chips.querySelectorAll(".pd-chip");
    for (var i = 0; i < as.length; i++) {
      var href = as[i].getAttribute("href") || "";
      var m = /[?&]council=(\d)/.exec(href);
      var k = (m && BI.CODE[m[1]]) || BI.keyFrom(as[i].textContent, "");
      if (!k) continue;
      as[i].classList.add("pts-bicon-chip");
      BI.decorate(as[i], k, "sm");
    }
  }

  function enhanceCouncilDetail() {
    var page = document.querySelector(".page-branch-council");
    if (!page || page.classList.contains("pd-ready")) return;
    var code = currentCouncilCode();
    page.classList.add("pd-ready");
    var host = page.parentNode || page;
    var back = host.querySelector('a.btn[href*="page=council"]');
    enhanceBack(back, "All councils");
    if (back && back.parentNode) back.parentNode.insertBefore(directoryNav("council"), back);
    else host.insertBefore(directoryNav("council"), host.firstChild);
    var chips = chipRow(COUNCIL_CATALOG, code, function (it) {
      return "index.php?page=council&council=" + encodeURIComponent(it.code);
    });
    if (back && back.nextSibling) back.parentNode.insertBefore(chips, back.nextSibling);
    else placeAfterHeading(page, chips);
    decorateCouncilIcons(page, chips, code);
    enhanceMemberFilter(page);
  }

  var DISCHARGE_PAGE = 200;
  var DISCHARGE_STEP = 200;

  function ensureDischargeListStyles() {
    if (document.getElementById("pts-pd-disch-list")) return;
    var s = document.createElement("style");
    s.id = "pts-pd-disch-list";
    s.textContent =
      "html.pts-beta table.dd-table.pd-capped tbody tr:nth-child(n+201){display:none;}" +
      "html.pts-beta .pd-more{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.85rem 0 0;}" +
      "html.pts-beta .pd-more[hidden]{display:none;}" +
      "html.pts-beta .pd-more .btn{font-size:.85rem;}";
    document.head.appendChild(s);
  }

  function setDischargeCapRule(n) {
    var s = document.getElementById("pts-pd-disch-list");
    if (!s) return;
    var cap = (n > 0)
      ? "html.pts-beta table.dd-table.pd-capped tbody tr:nth-child(n+" + (n + 1) + "){display:none;}"
      : "";
    s.textContent =
      cap +
      "html.pts-beta .pd-more{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.85rem 0 0;}" +
      "html.pts-beta .pd-more[hidden]{display:none;}" +
      "html.pts-beta .pd-more .btn{font-size:.85rem;}";
  }

  function enhanceDischargeList() {
    var table = document.querySelector("table.dd-table");
    if (!table || document.querySelector(".pd-list-tools")) return;
    var host = table.closest(".container-fluid") || table.parentNode;
    var main = document.querySelector("main.results") || host;
    main.classList.add("pd-ready");
    host.classList.add("pd-ready");
    ensureDischargeListStyles();

    var back = host.querySelector('a.btn[href*="page=discharged"]');
    enhanceBack(back, "All types");
    if (back && back.parentNode) back.parentNode.insertBefore(directoryNav("discharged"), back);
    else host.insertBefore(directoryNav("discharged"), host.firstChild);

    var type = currentDischargeType();
    var chips = chipRow(DISCHARGE_CATALOG, type, function (it) {
      return "index.php?page=discharged&type=" + encodeURIComponent(it.code);
    });
    if (back && back.nextSibling) back.parentNode.insertBefore(chips, back.nextSibling);
    else host.insertBefore(chips, table.parentNode || table);

    var title = host.querySelector("h2.mb-0, h2, h1");
    if (title) {
      var h = document.createElement("h1");
      h.className = "pd-list-title";
      h.textContent = (title.textContent || "").replace(/\s+/g, " ").trim();
      title.parentNode.replaceChild(h, title);
    }

    var tools = document.createElement("div");
    tools.className = "pd-list-tools";
    var toolbar = document.createElement("div");
    toolbar.className = "pd-toolbar";
    var search = document.createElement("div");
    search.className = "pd-search";
    search.innerHTML = '<i class="fa-solid fa-magnifying-glass pd-search-icon" aria-hidden="true"></i>';
    var input = document.createElement("input");
    input.type = "search";
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("aria-label", "Filter this discharge list");
    input.placeholder = "Filter by name, date, or reason…";
    search.appendChild(input);
    toolbar.appendChild(search);
    var count = document.createElement("p");
    count.className = "pd-count";
    toolbar.appendChild(count);
    tools.appendChild(toolbar);
    (table.parentNode || host).parentNode.insertBefore(tools, table.parentNode || table);

    var rows = table.querySelectorAll("tbody tr");
    if (!rows.length) rows = table.querySelectorAll("tr");
    /* Skip a header row if tbody was implied poorly by the classic markup. */
    var body = [];
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].parentNode && rows[i].parentNode.tagName === "THEAD") continue;
      if (rows[i].querySelector("th")) continue;
      body.push(rows[i]);
    }
    var hay = new Array(body.length);
    var timer = null;
    var filterJob = 0;
    var cap = body.length;
    var more = null;

    function hayAt(idx) {
      if (hay[idx] == null) hay[idx] = (body[idx].textContent || "").replace(/\s+/g, " ").toLowerCase();
      return hay[idx];
    }
    function isFiltering() {
      return !!(input.value || "").trim();
    }
    function paintCount(shown) {
      var n = body.length;
      var q = isFiltering();
      if (q) {
        count.textContent = shown + " of " + n.toLocaleString() + " matches";
      } else if (cap < n) {
        count.textContent = "Showing " + cap.toLocaleString() + " of " + n.toLocaleString() + " records";
      } else {
        count.textContent = n.toLocaleString() + " records";
      }
      if (more) more.hidden = q || cap >= n;
    }
    function setCap(n) {
      cap = Math.max(0, Math.min(n, body.length));
      if (isFiltering() || cap >= body.length) {
        table.classList.remove("pd-capped");
      } else {
        table.classList.add("pd-capped");
        setDischargeCapRule(cap);
      }
      paintCount(cap);
    }
    function applyChunked(q, job) {
      var shown = 0;
      var j = 0;
      var CHUNK = 400;
      table.classList.remove("pd-capped");
      function step() {
        if (job !== filterJob) return;
        var end = Math.min(j + CHUNK, body.length);
        for (; j < end; j++) {
          var hit = !q || hayAt(j).indexOf(q) !== -1;
          body[j].classList.toggle("is-hidden", !hit);
          if (hit) shown++;
        }
        if (j < body.length) {
          requestAnimationFrame(step);
        } else {
          paintCount(shown);
        }
      }
      step();
    }
    function apply() {
      var q = (input.value || "").trim().toLowerCase();
      var job = ++filterJob;
      if (!q) {
        var k = 0;
        function clearStep() {
          if (job !== filterJob) return;
          var end = Math.min(k + 400, body.length);
          for (; k < end; k++) body[k].classList.remove("is-hidden");
          if (k < body.length) {
            requestAnimationFrame(clearStep);
          } else {
            setCap(body.length > DISCHARGE_PAGE ? DISCHARGE_PAGE : body.length);
          }
        }
        clearStep();
        return;
      }
      applyChunked(q, job);
    }
    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; apply(); }, 80);
    }
    input.addEventListener("input", schedule);

    if (body.length > DISCHARGE_PAGE) {
      more = document.createElement("div");
      more.className = "pd-more";
      var moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "btn btn-dark btn-sm";
      moreBtn.textContent = "Show " + DISCHARGE_STEP + " more";
      moreBtn.addEventListener("click", function () {
        setCap(cap + DISCHARGE_STEP);
      });
      var allBtn = document.createElement("button");
      allBtn.type = "button";
      allBtn.className = "btn btn-dark btn-sm";
      allBtn.textContent = "Show all";
      allBtn.addEventListener("click", function () {
        var target = body.length;
        function step() {
          setCap(Math.min(cap + 1000, target));
          if (cap < target) requestAnimationFrame(step);
        }
        step();
      });
      more.appendChild(moreBtn);
      more.appendChild(allBtn);
      (table.parentNode || host).appendChild(more);
      setCap(DISCHARGE_PAGE);
    } else {
      paintCount(body.length);
    }
  }

  function guessPage() {
    var page = pageOf();
    if (page) return page;
    if (document.querySelector(".page-office") || document.querySelector("select#office")) return "office";
    if (document.querySelector(".page-branch-council") || document.querySelector("select#council")) return "council";
    if (document.querySelector("table.dd-table") || document.querySelector("select#type") || document.querySelector("form#gettype")) return "discharged";
    return "";
  }

  function currentOfficeCode() {
    var c = qs("office");
    if (c) return c;
    var h1 = document.querySelector(".page-office h1");
    var t = ((h1 && h1.textContent) || "").replace(/\s+/g, " ").trim();
    var m = /\(([^)]+)\)\s*$/.exec(t);
    var needle = m ? m[1] : t;
    for (var i = 0; i < OFFICE_CATALOG.length; i++) {
      var it = OFFICE_CATALOG[i];
      if (it.code === needle || it.abbrev === needle || (t && t.indexOf(it.name) !== -1)) return it.code;
    }
    return needle;
  }

  function currentCouncilCode() {
    var c = qs("council");
    if (c !== "") return c;
    var h1 = document.querySelector(".page-branch-council h1");
    var t = ((h1 && h1.textContent) || "").replace(/\s+/g, " ").trim().toLowerCase();
    for (var i = 0; i < COUNCIL_CATALOG.length; i++) {
      if (t.indexOf(COUNCIL_CATALOG[i].name.toLowerCase()) !== -1) return COUNCIL_CATALOG[i].code;
    }
    return c;
  }

  function currentDischargeType() {
    var c = qs("type");
    if (c) return c;
    var h = document.querySelector("h2.mb-0, h2, h1");
    var t = ((h && h.textContent) || "").replace(/\s+/g, " ").trim().toLowerCase();
    for (var i = 0; i < DISCHARGE_CATALOG.length; i++) {
      if (t === DISCHARGE_CATALOG[i].name.toLowerCase()) return DISCHARGE_CATALOG[i].code;
    }
    return c;
  }

  function init() {
    var page = guessPage();
    if (page === "office") {
      if (qs("office") || document.querySelector(".page-office")) enhanceOfficeDetail();
      else enhanceIndex("office");
    } else if (page === "council") {
      if (/(?:^|[?&])council=/.test(location.search || "") || document.querySelector(".page-branch-council")) enhanceCouncilDetail();
      else enhanceIndex("council");
    } else if (page === "discharged" || page === "discharge") {
      if (qs("type") || document.querySelector("table.dd-table")) enhanceDischargeList();
      else enhanceIndex("discharged");
    }
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();

/* ---------------------------------------------------------------------------
   Beta controller: always installs the toggle; starts the features above only
   when the visitor has opted in. Opting in applies instantly; opting out
   reloads the page so the classic look is restored exactly.
   --------------------------------------------------------------------------- */
/* ---------------------------------------------------------------------------
   Homepage personnel filters (Beta).
   Adds an Office dropdown beside the existing Branch filter and makes the
   two combine. Classic branch handling in usdf-min.js is replaced while Beta
   is on. Office catalog + sailor→office map come from stats_extra.php
   (?homepage_filters=1), with a baked catalog fallback (OSAJCS/OSEAC, CET, ICSD, and Titans omitted).
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var HIDDEN = { OSAJCS: true, OSEAC: true };
  var FALLBACK_CATALOG = [
    { code: "CET", abbrev: "CET", name: "Community Engagement Team (CET)" },
    { code: "ICSD", abbrev: "ICSD", name: "Interactive Combat Simulation Division (ICSD)" },
    { code: "JDT", abbrev: "JDT", name: "Joint Ceremonial Drill Team (JDT)" },
    { code: "JSC", abbrev: "JSC", name: "Joint Staff Directorate (JSD)" },
    { code: "ADVISOR", abbrev: "ADVISOR", name: "Military Advisory Council (MAC)" },
    { code: "NSC", abbrev: "NSC", name: "National Security Council (NSC)" },
    { code: "OGSA", abbrev: "OISA", name: "Office of International Security Affairs (OISA)" },
    { code: "OJFD", abbrev: "OJFD", name: "Office of Joint Force Development (OJFD)" },
    { code: "OMP", abbrev: "OMP", name: "Office of Manpower and Personnel (OMP)" },
    { code: "OME", abbrev: "OOTE", name: "Office of Operational Tests & Evaluations (OOT&E)" },
    { code: "OPA", abbrev: "OPA", name: "Office of Public Affairs (OPA)" },
    { code: "OSPC", abbrev: "OSPC", name: "Office of Strategies, Plans, & Capabilities (OSP&C)" },
    { code: "OJSIG", abbrev: "OJSIG", name: "Office of the Joint Staff Inspector General (OJSIG)" },
    { code: "OJAG", abbrev: "OJAG", name: "Office of the Judge Advocate General (OJAG)" },
    { code: "OSD", abbrev: "OSD", name: "Office of the Secretary of Defense (OSD)" },
    { code: "Titans", abbrev: "Titans", name: "Titans" },
    { code: "SOCOM", abbrev: "USSOCOM", name: "United States Special Operations Command (USSOCOM)" }
  ];

  var BRANCHES = ["navy", "marines", "army", "airforce", "civilian"];
  var state = { branch: "all", office: "all", catalog: FALLBACK_CATALOG, map: {} };

  function isHomepage() {
    if (!document.getElementById("results")) return false;
    if (!document.querySelector("section.filters, .filters-dd")) return false;
    var q = (location.search || "").toLowerCase();
    if (/[?&]page=/.test(q) && !/[?&]page=(?:home)?(?:&|$)/.test(q)) return false;
    return true;
  }

  function sidOf(block) {
    var a = block.querySelector('.card-title a[href*="s_id="], a[href*="page=sailor"]');
    if (!a) return "";
    var m = /[?&]s_id=(\d+)/i.exec(a.getAttribute("href") || "");
    return m ? m[1] : "";
  }

  function officesOf(block) {
    var raw = block.getAttribute("data-offices") || "";
    if (raw) return raw.split(/\s+/).filter(Boolean);
    var id = sidOf(block);
    return (id && state.map[id]) ? state.map[id] : [];
  }

  function tagCards() {
    var blocks = document.querySelectorAll("#results .profile-block");
    for (var i = 0; i < blocks.length; i++) {
      var id = sidOf(blocks[i]);
      var list = (id && state.map[id]) ? state.map[id] : [];
      if (list.length) blocks[i].setAttribute("data-offices", list.join(" "));
      else blocks[i].removeAttribute("data-offices");
    }
  }

  function branchMatch(block) {
    if (state.branch === "all") return true;
    return block.classList.contains(state.branch);
  }

  function officeMatch(block) {
    if (state.office === "all") return true;
    var list = officesOf(block);
    for (var i = 0; i < list.length; i++) if (list[i] === state.office) return true;
    return false;
  }

  function applyFilters() {
    var blocks = document.querySelectorAll("#results .profile-block");
    for (var i = 0; i < blocks.length; i++) {
      var show = branchMatch(blocks[i]) && officeMatch(blocks[i]);
      blocks[i].style.display = show ? "" : "none";
      blocks[i].classList.toggle("d-none", !show);
    }
    var rows = document.querySelectorAll("#results .row");
    for (var r = 0; r < rows.length; r++) {
      var vis = rows[r].querySelector(".profile-block:not(.d-none)");
      rows[r].style.display = vis ? "" : "none";
    }
    updateViewing();
    syncActive();
  }

  function updateViewing() {
    var box = document.querySelector(".filters-viewing");
    if (!box) return;
    var all = box.querySelector(".all");
    for (var i = 0; i < BRANCHES.length; i++) {
      var el = box.querySelector("span." + BRANCHES[i]);
      if (!el) continue;
      var on = state.branch === BRANCHES[i];
      el.classList.toggle("d-none", !on);
      el.style.display = on ? "" : "none";
    }
    if (all) {
      var showAll = state.branch === "all";
      all.classList.toggle("d-none", !showAll);
      all.style.display = showAll ? "" : "none";
    }
    var ov = box.querySelector(".office-filter-view");
    if (!ov) {
      ov = document.createElement("span");
      ov.className = "office-filter-view";
      box.appendChild(ov);
    }
    if (state.office === "all") {
      ov.hidden = true;
      ov.textContent = "";
    } else {
      var label = state.office;
      for (var c = 0; c < state.catalog.length; c++) {
        if (state.catalog[c].code === state.office) {
          label = state.catalog[c].abbrev || state.catalog[c].name;
          break;
        }
      }
      ov.hidden = false;
      ov.textContent = label;
    }
  }

  function syncActive() {
    var items = document.querySelectorAll("#filters > li a");
    for (var i = 0; i < items.length; i++) {
      var id = items[i].id || "";
      var key = id.replace(/^filter-/, "");
      items[i].classList.toggle("active", state.branch !== "all" ? key === state.branch : key === "all");
    }
    var oitems = document.querySelectorAll("#office-filters > li a");
    for (var j = 0; j < oitems.length; j++) {
      var oid = oitems[j].getAttribute("data-office") || "all";
      oitems[j].classList.toggle("active", oid === state.office);
    }
  }

  function onBranchClick(ev) {
    var a = ev.currentTarget;
    var id = a.id || "";
    ev.preventDefault();
    if (id === "filter-all") state.branch = "all";
    else if (id.indexOf("filter-") === 0) state.branch = id.slice("filter-".length);
    applyFilters();
  }

  function onOfficeClick(ev) {
    ev.preventDefault();
    state.office = ev.currentTarget.getAttribute("data-office") || "all";
    applyFilters();
  }

  function bindBranch() {
    function attach() {
      if (window.jQuery) window.jQuery("#filters > li a").off("click");
      var links = document.querySelectorAll("#filters > li a");
      for (var i = 0; i < links.length; i++) {
        links[i].removeEventListener("click", onBranchClick);
        links[i].addEventListener("click", onBranchClick);
      }
    }
    attach();
    setTimeout(attach, 0);
    document.addEventListener("DOMContentLoaded", function () { setTimeout(attach, 0); });
  }

  function isHiddenOffice(it) {
    if (!it) return true;
    var code = String(it.code || "").trim();
    var abbrev = String(it.abbrev || "").trim();
    var name = String(it.name || "").replace(/\s+/g, " ").trim();
    if (HIDDEN[code] || HIDDEN[abbrev]) return true;
    var blob = (code + " " + abbrev + " " + name).toLowerCase();
    if (/\bcet\b/.test(blob) || /community engagement team/i.test(name)) return true;
    if (/\bicsd\b/.test(blob) || /interactive combat simulation division/i.test(name)) return true;
    if (/\btitans\b/.test(blob)) return true;
    if (/\bosajcs\b/.test(blob) || /\boseac\b/.test(blob)) return true;
    return false;
  }

  function catalogSorted(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (isHiddenOffice(it)) continue;
      out.push(it);
    }
    out.sort(function (a, b) {
      return String(a.name || a.abbrev).localeCompare(String(b.name || b.abbrev));
    });
    return out;
  }

  function buildOfficeDropdown() {
    if (document.getElementById("officeFilters")) return;
    var branchDd = document.querySelector(".filters-dd.dropdown");
    if (!branchDd) return;
    var wrap = document.createElement("div");
    wrap.className = "filters-dd dropdown";
    wrap.id = "office-filter-dd";
    var btn = document.createElement("button");
    btn.className = "btn btn-link dropdown-toggle filter-btn ms-2";
    btn.type = "button";
    btn.id = "officeFilters";
    btn.setAttribute("data-bs-toggle", "dropdown");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<span>Filter by office</span> <i class="fa-solid fa-arrow-down-wide-short"></i>';
    var ul = document.createElement("ul");
    ul.className = "dropdown-menu dropdown-menu-dark";
    ul.setAttribute("aria-labelledby", "officeFilters");
    ul.id = "office-filters";
    wrap.appendChild(btn);
    wrap.appendChild(ul);
    branchDd.parentNode.insertBefore(wrap, branchDd.nextSibling);
    fillOfficeMenu();
  }

  function fillOfficeMenu() {
    var ul = document.getElementById("office-filters");
    if (!ul) return;
    ul.innerHTML = "";
    function item(code, label) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "dropdown-item";
      a.href = "#office-filters";
      a.setAttribute("data-office", code);
      a.id = code === "all" ? "filter-office-all" : "filter-office-" + code;
      a.textContent = label;
      a.addEventListener("click", onOfficeClick);
      li.appendChild(a);
      ul.appendChild(li);
    }
    item("all", "All offices");
    var divider = document.createElement("li");
    divider.innerHTML = '<hr class="dropdown-divider">';
    ul.appendChild(divider);
    var cats = catalogSorted(state.catalog);
    for (var i = 0; i < cats.length; i++) {
      item(cats[i].code, cats[i].name);
    }
    syncActive();
  }

  function loadMap() {
    var url = "stats_extra.php?homepage_filters=1&v=20261122lt6";
    if (window.PTS_HOME_OFFICES_URL) url = window.PTS_HOME_OFFICES_URL;
    var x = new XMLHttpRequest();
    x.open("GET", url, true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (!(x.status === 200 || (x.status === 0 && x.responseText)) || !x.responseText) return;
      try {
        var data = JSON.parse(x.responseText);
        if (data && data.office_catalog && data.office_catalog.length) {
          state.catalog = data.office_catalog;
          fillOfficeMenu();
        }
        if (data && data.sailor_offices) {
          state.map = data.sailor_offices;
          tagCards();
          applyFilters();
        }
      } catch (e) {}
    };
    x.send();
  }

  function decorateBranchFilters() {
    var BI = window.__ptsBranchIcons;
    if (!BI) return;
    var items = document.querySelectorAll("#filters > li a");
    var i;
    for (i = 0; i < items.length; i++) {
      var a = items[i];
      if (a.querySelector(".pts-bicon")) continue;
      var key = BI.keyFrom(a.textContent, a.id || "");
      if (!key && a.id && a.id.indexOf("filter-") === 0) {
        var fk = a.id.slice("filter-".length);
        if (BI.ICONS[fk]) key = fk;
      }
      if (!key) continue;
      a.classList.add("pts-bicon-item");
      BI.decorate(a, key, "sm");
    }
    var box = document.querySelector(".filters-viewing");
    if (box) {
      var names = ["navy", "marines", "army", "airforce"];
      for (i = 0; i < names.length; i++) {
        var sp = box.querySelector("span." + names[i]);
        if (!sp || sp.querySelector(".pts-bicon")) continue;
        sp.classList.add("pts-bicon-view");
        BI.decorate(sp, names[i], "sm");
      }
    }
  }

  function init() {
    if (!isHomepage()) return;
    bindBranch();
    decorateBranchFilters();
    buildOfficeDropdown();
    applyFilters();
    loadMap();
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
})();

(function () {
  "use strict";

  var KEY = "usdf-pts-beta";
  var CLS = "pts-beta";
  var started = false;
  var root = document.documentElement;

  function isOn() {
    return root.classList.contains(CLS);
  }

  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  function startFeatures() {
    if (started) return;
    started = true;
    var list = window.__ptsBetaFeatures || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) { if (window.console) console.error(e); }
    }
  }

  function render(btn) {
    var on = isOn();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Switch to Old PTS" : "Switch to New PTS");
    btn.innerHTML = on
      ? '<span class="pts-beta-pill">Beta</span>' +
        '<span class="pts-beta-text">New look</span>' +
        '<span class="pts-beta-sep" aria-hidden="true"></span>' +
        '<span class="pts-beta-alt"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i>' +
        '<span class="pts-beta-alt-text">Old PTS</span></span>'
      : '<i class="fa-solid fa-wand-magic-sparkles pts-beta-icon" aria-hidden="true"></i>' +
        '<span class="pts-beta-text">New PTS</span>' +
        '<span class="pts-beta-pill">Beta</span>';
    btn.title = on ? "Switch to Old PTS" : "Switch to New PTS";
  }

  function ensureFooterToggleStyles() {
    if (document.getElementById("pts-beta-footer-css")) return;
    var s = document.createElement("style");
    s.id = "pts-beta-footer-css";
    s.textContent = [
      "footer .pts-beta-footer { display: flex; align-items: center; margin: 0.25rem 0 0.1rem; }",
      "footer .pts-beta-toggle {",
      "  display: inline-flex; align-items: center; gap: 0.32rem;",
      "  height: auto !important; padding: 0.12rem 0.4rem !important;",
      "  border: 1px solid transparent; border-radius: 999px;",
      "  background: transparent; box-shadow: none;",
      "  color: var(--ui-text-muted, #8b97ab);",
      "  font-size: 0.72rem; font-weight: 550; line-height: 1.2; cursor: pointer;",
      "}",
      "footer .pts-beta-toggle:hover,",
      "footer .pts-beta-toggle:focus-visible {",
      "  background: rgba(255,255,255,.05); border-color: rgba(255,255,255,.12);",
      "  color: var(--ui-text, #d3d9e3);",
      "}",
      "html.pts-beta[data-theme=\"dress-whites\"] footer .pts-beta-toggle:hover,",
      "html.pts-beta[data-theme=\"dress-whites\"] footer .pts-beta-toggle:focus-visible {",
      "  background: rgba(20,16,12,.05); border-color: rgba(20,16,12,.12);",
      "  color: var(--ui-text, #2c2924);",
      "}",
      "footer .pts-beta-toggle:focus { outline: none; }",
      "footer .pts-beta-toggle:focus-visible { outline: 2px solid var(--ui-focus, #75D3BE); outline-offset: 2px; }",
      "footer .pts-beta-toggle[disabled] { opacity: 0.6; cursor: progress; }",
      "footer .pts-beta-pill {",
      "  display: inline-block; padding: 0.04rem 0.3rem; border-radius: 999px;",
      "  background: var(--ui-gold, #e4b85c); color: #1a1408;",
      "  font-size: 0.58rem; font-weight: 700; letter-spacing: 0.06em;",
      "  text-transform: uppercase; line-height: 1.3;",
      "}",
      "footer .pts-beta-sep { width: 1px; align-self: stretch; margin: 3px 0.12rem; background: rgba(255,255,255,.18); }",
      "html.pts-beta[data-theme=\"dress-whites\"] footer .pts-beta-sep { background: rgba(20,16,12,.18); }",
      "footer .pts-beta-alt { display: inline-flex; align-items: center; gap: 0.28rem; color: inherit; }",
      "footer .pts-beta-alt i { font-size: 0.68rem; }",
      "footer .pts-beta-toggle .pts-beta-text,",
      "footer .pts-beta-toggle .pts-beta-alt-text,",
      "footer .pts-beta-toggle .pts-beta-sep,",
      "footer .pts-beta-toggle .pts-beta-alt i {",
      "  position: static !important; width: auto !important; height: auto !important;",
      "  padding: 0 !important; margin: 0 !important; overflow: visible !important;",
      "  clip: auto !important; clip-path: none !important; white-space: nowrap !important;",
      "  border: 0 !important;",
      "}",
      "footer .pts-beta-sep { margin: 3px 0.12rem !important; width: 1px !important; align-self: stretch !important; }",
      /* Toggle no longer sits in the top bar — restore the USDF wordmark on narrow phones. */
      "@media (max-width: 479.98px) {",
      "  html.pts-beta .header .header_toggle a { display: revert; }",
      "  html.pts-beta .header .header_toggle { margin-right: revert; }",
      "}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function install() {
    if (document.getElementById("pts-beta-toggle")) return;
    var foot = document.querySelector("footer .container-fluid") || document.querySelector("footer");
    if (!foot) return;
    ensureFooterToggleStyles();
    var wrap = document.createElement("div");
    wrap.className = "pts-beta-item pts-beta-footer";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "pts-beta-toggle";
    btn.className = "pts-beta-toggle";
    render(btn);
    btn.addEventListener("click", function () {
      if (isOn()) {
        save("off");
        root.classList.remove(CLS);
        btn.disabled = true;
        window.location.reload();
        return;
      }
      save("on");
      root.classList.add(CLS);
      startFeatures();
      render(btn);
      btn.focus();
      var live = document.getElementById("pts-beta-live");
      if (live) live.textContent = "New PTS turned on.";
    });
    wrap.appendChild(btn);
    foot.appendChild(wrap);

    if (!document.getElementById("pts-beta-live")) {
      var live = document.createElement("span");
      live.id = "pts-beta-live";
      live.className = "pts-beta-sr";
      live.setAttribute("aria-live", "polite");
      document.body.appendChild(live);
    }
  }

  function init() {
    install();
    if (isOn()) startFeatures();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


/* ---------------------------------------------------------------------------
   Always on (classic and Beta): hover / focus / tap tooltips on profile
   tag icons (the small badges under the motto, and the same tags on
   personnel cards) and on medal / ribbon / coin / service-stripe icons
   anywhere they appear. Names are sourced from official PTS data
   (FEAT catalog, Branch Councils pages, offices list, medals table,
   award title attributes). Unknown icons are left alone — no invented labels.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  /* Official FEAT names from index.php?page=feats (and feats.feat_name).
     feat_description prefixes these with "DFMAP:". There is no official
     FEAT for the default tan.png tag-belts icon, so that icon gets no tip. */
  var BELT = {
    grey:  { name: "Defense Force Martial Arts Program Grey",  foot: "DFMAP · FEAT DF1" },
    gray:  { name: "Defense Force Martial Arts Program Grey",  foot: "DFMAP · FEAT DF1" },
    green: { name: "Defense Force Martial Arts Program Green", foot: "DFMAP · FEAT DF2" },
    brown: { name: "Defense Force Martial Arts Program Brown", foot: "DFMAP · FEAT DF3" },
    black: { name: "Defense Force Martial Arts Program Black", foot: "DFMAP · FEAT DF4" }
  };

  /* Official council page headings (page=council&council=0..3) are
     "{branch} Council", with branch names from return_branch_name. */
  var COUNCIL = {
    navy: "Navy Council",
    marines: "Marines Council",
    army: "Army Council",
    airforce: "Air Force Council",
    coastguard: "Coast Guard Council"
  };

  /* Official office names from the offices table / office list labels. */
  var OFFICES = {
    JDT: "Joint Ceremonial Drill Team (JDT)",
    CET: "Community Engagement Team (CET)",
    Titans: "Titans",
    TITANS: "Titans"
  };

  var BRANCHES = ["navy", "marines", "army", "airforce", "coastguard", "civilian"];

  /* Official medals.medal_name / acronym / issuing-authority line, baked
     from the medals table. Lookups are by medal_id or acronym / filename. */
  var MEDAL_BY_ID = {};
  var MEDAL_BY_ACR = {};
  (function loadMedals(rows) {
    for (var i = 0; i < rows.length; i++) {
      var rec = { id: String(rows[i][0] || ""), acr: String(rows[i][1] || ""), name: String(rows[i][2] || ""), auth: String(rows[i][3] || ""), type: String(rows[i][4] || "") };
      if (rec.id) MEDAL_BY_ID[rec.id] = rec;
      if (rec.acr) MEDAL_BY_ACR[rec.acr] = rec;
    }
  })([["100","MoH","Medal of Honor (MoH)","SecDef","noncombat"],["102","PMOF","Presidential Medal of Freedom (PMOF)","President","noncombat"],["200","DSA","SecDef Distinguished Service Award (DSA)","SecDef","noncombat"],["300","MSA","SecDef Meritorious Service Award (MSA)","SecDef","noncombat"],["350","ESA","SecDef Exceptional Service Award (ESA)","SecDef The SecDef Exceptional Service Award is awarded for exceptional service of great significance where the contribution has rendered service at personal sacrifice motivated by a sense of service to the United States Defense Force above all else","noncombat"],["400","DSC","Distinguished Service Cross (DSC)","SecDef, DepSecDef, CSO, USD I&S","combat"],["500","ADS","DepSec Award for Distinguished Service (ADS)","SecDef, DepSec","noncombat"],["600","AOS","DepSec Award for Outstanding Service (AOS)","SecDef, DepSec","noncombat"],["650","SSM","Superior Service Medal (SSM)","NSC. The Superior Service Medal (SSM) is awarded to members of the United States Defense Force service members who perform superior meritorious service in a position of significant responsibility","noncombat"],["700","DSM","Distinguished Service Medal (DSM)","NSC","noncombat"],["800","SS","Silver Star (SS)","SecDef, DepSecDef, CSO, USD I&S","combat"],["850","OEM","Organizational Excellence Medal (OEM)","NSC The Organizational Excellence Medal is awarded to groups of service members of the United States Defense Force for consistently maintaining a successful framework of standards and processes intended to enrich and improve the experience of personnel and fulfill their personal missions","noncombat"],["900","LoM","Legion of Merit (LoM)","NSC","noncombat"],["910","MBC","Master Builder’s Commendation (MBC)","NSC","noncombat"],["950","JMUA","Joint Meritorious Unit Award (JMUA)","OSD, NSC The Joint Meritorious Unit Award is awarded to service members in the United States Defense Force who successfully plan, co-ordinate and execute joint tasks, projects or missions to an impeccable standard","noncombat"],["1000","ESM","Exemplary Service Medal (ESM)","OSD+","noncombat"],["1100","BS","Bronze Star (BS)","SecDef, DepSecDef, CSO, USD I&S","combat"],["1200","PH","Purple Heart (PH)","SecDef, DepSecDef, CSO, USD I&S","combat"],["1205","EER","Engineering Excellence Ribbon (EER)","NSC","noncombat"],["1207","CEEUC","Civil Engineering Excellence Unit Citation (CEEUC)","NSC","noncombat"],["1210","NDSM","National Defense Service Medal (NDSM)","JSIG, USD I, NSC The National Defense Service Medal (NDSM) is awarded to all service members who serve honorably and faithfully in defense of the United States Defense Force and its personnel","noncombat"],["1220","AFEM","Armed Forces Expeditionary Medal (AFEM)","DIRSA, USD I&S, NSC The Armed Forces Expeditionary Medal is a military award presented to service members of the United States Defense Force and foreign service members who contribute and take part in field missions and expeditions on a local and global scale","noncombat"],["1221","OSR","Overseas Service Ribbon (OSR)","DIRSA, USD I&S, NSC The Overseas Service Ribbon is a military award presented to service members of the United States Defense Force who contribute and take part in field missions and excursions on an international level overseas. Directly contributing to the diplomatic mission of bridging cultures and communities amongst Habbo militaries and agencies from different hotels","noncombat"],["1230","HSM","Humanitarian Service Medal (HSM)","NSC The Humanitarian Service Medal may be awarded to any member of the United States Defense Force who distinguishes himself or herself by meritorious participation in specified military acts or operations of a humane and peaceful nature","noncombat"],["1240","DTM","Distinguished Trainer's Medal (DTM)","DJFD, USD ED, NSC The Distinguished Trainer's Medal may be awarded to any member of the United States Defense Force who distinguished themselves through the continuous and consistent efforts in educating, training, and preparing personnel for service and growth. Service members will be awarded this medal for every 50 successful IRDT sessions hosted (max 300 sessions). Medal will be awarded at the same time training pins are requested here","noncombat"],["1300","MSM","Meritorious Service Medal (MSM)","OSD, JSD","noncombat"],["1310","ACM","Army Commendation Medal (ACM)","SecDef, DepSecDef, CSA, CJCS","noncombat"],["1320","AAM","Army Achievement Medal (AAM)","SecDef, DepSecDef, CSA, CJCS","noncombat"],["1350","NCM","Navy and Marine Commendation Medal (NCM)","SecDef, DepSecDef, CNO, CMC, CJCS The Navy and Marines Commendation Medal is awarded to members of the Navy and Marines Council, either in leadership positions or as regular members, and is presented for significant contributions or sustained performance in long-term projects","noncombat"],["1360","NAM","Navy and Marines Achievement Medal (NAM)","SecDef, DepSecDef, CNO, CMC, CJCS The Navy and Marines Achievement Medal is awarded to council members of the United States Navy who distinguish themselves in non-combat situations based on contributions or specific achievements that do not warrant a Navy Commendation Medal or higher","noncombat"],["1370","AFCM","Air Force Commendation Medal (AFCM)","SecDef, DepSecDef, CSAF, CJCS The Air Force Commendation Medal is awarded to members of the Air Force Council, either in leadership positions or as regular members, and is presented for significant contributions or sustained performance in long-term projects","noncombat"],["1380","AFAM","Air Force Achievement Medal (AFAM)","SecDef, DepSecDef, CSAF, CJCS The Air Force Achievement Medal is awarded to council members of the United States Air Force who distinguish themselves in non-combat situations based on contributions or specific achievements that do not warrant an Air Force Commendation Medal or higher","noncombat"],["1400","JSCM","Joint Service Commendation Medal (JSCM)","JSD+","noncombat"],["1500","JSAM","Joint Service Achievement Medal (JSAM)","JSD+","noncombat"],["1600","MUC","Meritorious Unit Commendation (MUC)","OSD+","noncombat"],["1700","SODCSM","Senior Officer Development Course Scholarly Medal (SODCSM)","NSC, JCS","combat"],["1800","OCSSMEAP","OCS Scholarly Medal for Exceptional Academic Performance (OCSSMEAP)","","combat"],["1900","WOMEAP","WO Medal for Exceptional Academic Performance (WOMEAP)","DOT&E","combat"],["2000","SNCOMEAP","SNCO Medal for Exceptional Academic Performance (SNCOMEAP)","DOT&E","combat"],["2100","GCM","Good Conduct Medal (GCM)","NSC, OSD, SEAC","noncombat"],["2143","ICCM","Interactive Combat Campaign Medal (ICCM)","NSC, USD ED","noncombat"],["2145","TFM","Titans Football Medal (TFM)","NSC, USD P&E, CDR ASO The Titans Football Medal is bestowed upon individuals for their active sports participation, exemplary showmanship within the USDF Football Team, and for demonstrating diligent and outstanding service","noncombat"],["2150","CGR","Ceremonial Guard Ribbon (CGR)","CDR ASO, USD P&E, NSC The Ceremonial Guard Ribbon is a decoration for members of the Joint Drill Team, commemorating their diligent service in one of the respective drill teams and its ceremonial duties","noncombat"],["2200","ASEM","Active Service Expeditionary Medal (ASEM)","SecDef, DepSecDef, CSO, USD I&S","combat"],["2300","ASM","Active Service Medal (ASM)","NSC/OSD","combat"],["2310","AFSM","Armed Forces Service Medal (AFSM)","","combat"],["2315","AFCSM","Armed Forces Civilian Service Medal (AFCSM)","","combat"],["2350","SS144","Service Stripe 12 Years","NSC, OSD, JCS","servicestripe"],["2400","SS132","Service Stripe 11 Years","NSC, OSD, JCS","servicestripe"],["2500","SS120","Service Stripe 10 Years","NSC, OSD, JCS","servicestripe"],["2600","SS108","Service Stripe 9 Years","NSC, OSD, JCS","servicestripe"],["2700","SS96","Service Stripe 8 Years","NSC, OSD, JCS","servicestripe"],["2800","SS84","Service Stripe 7 Years","NSC, OSD, JCS","servicestripe"],["2815","SS72","Service Stripe 6 Years","NSC, OSD, JCS","servicestripe"],["2830","SS60","Service Stripe 5 Years","NSC, OSD, JCS","servicestripe"],["2845","SS48","Service Stripe 4 Years","NSC, OSD, JCS","servicestripe"],["2860","SS36","Service Stripe 3 Years","NSC, OSD, JCS","servicestripe"],["2875","SS24","Service Stripe 2 Years","NSC, OSD, JCS","servicestripe"],["2890","SS18","Service Stripe 18 Months","NSC, OSD, JCS","servicestripe"],["2905","SS12","Service Stripe 1 Year","NSC, OSD, JCS","servicestripe"],["2920","SS6","Service Stripe 6 Months","NSC, OSD, JCS","servicestripe"],["2935","SS3","Service Stripe 3 Months","NSC, OSD, JCS","servicestripe"],["2945","GCC","Gold Challenge Coin","NSC, OSD, JCS","challengecoin"],["2955","SCC","Silver Challenge Coin","NSC, OSD, JCS","challengecoin"],["2965","BCC","Bronze Challenge Coin","NSC, OSD, JCS","challengecoin"],["2975","BW26SCC","BW26 Silver Challenge Coin","NSC, OSD, JCS","challengecoin"]]);

  var tipEl = null, tipOwner = null, tipPinned = false;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripTags(s) {
    return String(s == null ? "" : s)
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, "\"")
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  }

  function closestBranch(el) {
    var n = el;
    while (n && n.nodeType === 1) {
      for (var i = 0; i < BRANCHES.length; i++) {
        if (n.classList.contains(BRANCHES[i])) return BRANCHES[i];
      }
      n = n.parentElement;
    }
    return "";
  }

  function beltFromClass(el) {
    var cls = el.className || "";
    var m = /(?:^|\s)belts--([a-z]+)/i.exec(cls);
    return m ? m[1].toLowerCase() : "";
  }

  function extraCode(el) {
    var cls = el.className || "";
    var m = /(?:^|\s)extra--([a-z0-9]+)/i.exec(cls);
    return m ? m[1] : "";
  }

  /* Return { name, foot } from official data, or null if we must not guess. */
  function resolveTag(el) {
    if (!el || !el.classList) return null;
    if (el.classList.contains("tag-belts")) {
      var color = beltFromClass(el);
      if (color && BELT[color]) return { name: BELT[color].name, foot: BELT[color].foot };
      return null;
    }
    if (el.classList.contains("tag-council")) {
      var br = closestBranch(el);
      if (br && COUNCIL[br]) return { name: COUNCIL[br], foot: "Branch Council" };
      return { name: "Branch Council", foot: "" };
    }
    if (el.classList.contains("tag-jdt")) {
      return { name: OFFICES.JDT, foot: "" };
    }
    if (el.classList.contains("tag-extra")) {
      var code = extraCode(el);
      var key = code ? code.toUpperCase() : "";
      if (key === "JDT") return { name: OFFICES.JDT, foot: "" };
      if (key === "CET") return { name: OFFICES.CET, foot: "" };
      if (key === "TITANS" || key === "T" || key === "TITAN") return { name: OFFICES.Titans, foot: "" };
      /* extra--ea has no official expansion in the data we have; skip. */
      var existing = (el.getAttribute("data-pd-orig-title") || el.getAttribute("title") || "").trim();
      if (existing) return { name: existing, foot: "" };
      return null;
    }
    if (el.classList.contains("tag-grade")) {
      var letter = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (letter) return { name: "Grade " + letter, foot: "" };
      return null;
    }
    /* Official names from admin.php?module=8&sub=2 tag checkboxes
       (value=TP / value=HA). HA is rendered as .tag-hp when TP is absent. */
    if (el.classList.contains("tag-tp")) {
      return { name: "Top Performer", foot: "" };
    }
    if (el.classList.contains("tag-hp")) {
      return { name: "High Achiever", foot: "" };
    }
    return null;
  }

  function medalSrc(el) {
    if (!el) return "";
    if (el.tagName === "IMG" && el.getAttribute("src")) return el.getAttribute("src");
    var img = el.querySelector && el.querySelector("img[src]");
    return img ? img.getAttribute("src") : "";
  }

  function acronymFromSrc(src) {
    if (!src) return "";
    var m = /(?:medals_uniform|medals)\/([^/?#]+)\.(?:png|jpe?g|gif|webp|svg)/i.exec(src);
    if (m) return m[1];
    m = /\/([^/?#]+)\.(?:png|jpe?g|gif|webp|svg)(?:$|[?#])/i.exec(src);
    return m ? m[1] : "";
  }

  function catalogLookup(el) {
    var id = "";
    if (el && el.getAttribute) {
      id = String(el.getAttribute("id") || "").trim();
      if (!id) {
        var img = el.tagName === "IMG" ? el : (el.querySelector && el.querySelector("img[id]"));
        if (img) id = String(img.getAttribute("id") || "").trim();
      }
    }
    if (id && MEDAL_BY_ID[id]) return MEDAL_BY_ID[id];
    var acr = acronymFromSrc(medalSrc(el));
    if (acr && MEDAL_BY_ACR[acr]) return MEDAL_BY_ACR[acr];
    return null;
  }

  function parseAwardTitle(raw) {
    if (!raw) return null;
    var html = String(raw);
    var name = html, rest = "";
    var i = html.toLowerCase().indexOf("<p");
    if (i >= 0) {
      name = html.slice(0, i);
      rest = html.slice(i);
    }
    name = stripTags(name);
    if (!name && !rest) return null;
    var awards = [];
    var re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    var m;
    while ((m = re.exec(rest))) {
      var inner = m[1];
      var date = "", by = "", citation = "";
      var dm = /Awarded on\s+([\s\S]*?)\s+by\s+/i.exec(inner);
      if (dm) date = stripTags(dm[1]);
      var am = /<a[^>]*>([\s\S]*?)<\/a>/i.exec(inner);
      if (am) by = stripTags(am[1]);
      var cm = /for\s+(?:&quot;|"|“)([\s\S]*?)(?:&quot;|"|”)\s*$/i.exec(inner);
      if (!cm) cm = /for\s+(?:&quot;|"|“)([\s\S]*?)(?:&quot;|"|”)/i.exec(inner);
      if (cm) citation = stripTags(cm[1]);
      if (date || by || citation) awards.push({ date: date, by: by, citation: citation });
    }
    return { name: name, awards: awards };
  }

  function medalKind(el, rec, src) {
    var typ = rec && rec.type ? rec.type : "";
    if (typ === "challengecoin" || (el && (el.classList.contains("coin") || el.classList.contains("coin-img") || (el.closest && el.closest(".challenge-coins"))))) return "coin";
    if (typ === "servicestripe" || (el && el.closest && el.closest(".service-stripes"))) return "stripe";
    if (src && /medals_uniform\//i.test(src)) return "uniform";
    return "medal";
  }

  function siblingMedalName(el) {
    if (!el) return "";
    var n = el.querySelector && el.querySelector(".medal-name");
    if (n) return String(n.textContent || "").replace(/\s+/g, " ").trim();
    var p = el.parentElement;
    if (p) {
      n = p.querySelector(".medal-name");
      if (n) return String(n.textContent || "").replace(/\s+/g, " ").trim();
    }
    return "";
  }

  /* Official name + award records only. No invented labels. */
  function resolveMedal(el) {
    if (!el) return null;
    var rec = catalogLookup(el);
    var titleRaw = el.getAttribute("data-pd-orig-title") || el.getAttribute("title") || "";
    if (!titleRaw && el.querySelector) {
      var titled = el.querySelector("[title], [data-pd-orig-title]");
      if (titled) titleRaw = titled.getAttribute("data-pd-orig-title") || titled.getAttribute("title") || "";
    }
    var parsed = parseAwardTitle(titleRaw);
    var src = medalSrc(el);
    var name = "";
    if (rec && rec.name) name = rec.name;
    else if (parsed && parsed.name) name = parsed.name;
    else {
      var sib = siblingMedalName(el);
      if (sib) name = sib;
    }
    if (!name) return null;
    var awards = parsed && parsed.awards ? parsed.awards : [];
    var foot = "";
    if (awards.length > 1) foot = awards.length + " awards";
    else if (!awards.length && rec && rec.auth) foot = "Issuing authority: " + rec.auth;
    return {
      name: name,
      foot: foot,
      awards: awards,
      iconSrc: src,
      iconKind: medalKind(el, rec, src)
    };
  }

  function iconStyle(el, info) {
    try {
      if (info && info.iconSrc) {
        var src = String(info.iconSrc).replace(/["')]/g, "");
        if (src) return "background-image:url(" + src + ");background-repeat:no-repeat;background-position:center;background-size:contain";
      }
      var cs = window.getComputedStyle(el);
      var img = cs.backgroundImage;
      if (!img || img === "none") {
        var inner = el.querySelector && el.querySelector("img");
        if (inner) {
          cs = window.getComputedStyle(inner);
          img = cs.backgroundImage;
        }
      }
      if (!img || img === "none") return "";
      var pos = cs.backgroundPosition || "center";
      var size = "contain";
      var color = cs.backgroundColor || "";
      return "background-image:" + img + ";background-repeat:no-repeat;background-position:" + pos + ";background-size:" + size + (color ? ";background-color:" + color : "");
    } catch (e) {
      return "";
    }
  }

  function tipHTML(el, info) {
    var st = iconStyle(el, info);
    var kind = info.iconKind ? " tip-icon--" + info.iconKind : "";
    var awards = info.awards || [];
    var h = "<div class='tip-tag" + (awards.length ? " tip-tag--awards" : "") + "'>";
    if (st) h += "<span class='tip-icon" + kind + "' style='" + st.replace(/'/g, "") + "' aria-hidden='true'></span>";
    h += "<span class='tip-body'>";
    h += "<span class='tip-head'>" + esc(info.name) + "</span>";
    if (info.foot) h += "<span class='tip-foot'>" + esc(info.foot) + "</span>";
    if (awards.length) {
      h += "<ul class='tip-awards'>";
      for (var i = 0; i < awards.length; i++) {
        var a = awards[i];
        var meta = "";
        if (a.date) meta = "Awarded on " + a.date;
        if (a.by) meta = (meta ? meta + " by " : "Awarded by ") + a.by;
        h += "<li>";
        if (meta) h += "<span class='tip-award-meta'>" + esc(meta) + "</span>";
        if (a.citation) h += "<span class='tip-award-cite'>\u201c" + esc(a.citation) + "\u201d</span>";
        h += "</li>";
      }
      h += "</ul>";
    }
    h += "</span></div>";
    return h;
  }

  function ariaFor(info) {
    var parts = [info.name];
    if (info.foot) parts.push(info.foot);
    var awards = info.awards || [];
    if (awards.length === 1 && awards[0].date) parts.push("Awarded on " + awards[0].date + (awards[0].by ? " by " + awards[0].by : ""));
    else if (awards.length > 1 && awards[awards.length - 1].date) parts.push("Latest: " + awards[awards.length - 1].date);
    return parts.filter(Boolean).join(". ");
  }

  function ensureTip() {
    if (tipEl && tipEl.isConnected) return tipEl;
    tipEl = document.createElement("div");
    tipEl.className = "pts-tag-tip";
    tipEl.id = "pts-tag-tip";
    tipEl.setAttribute("role", "tooltip");
    tipEl.hidden = true;
    document.body.appendChild(tipEl);
    tipEl.addEventListener("pointerleave", function (e) {
      if (tipPinned) return;
      var rt = e.relatedTarget;
      if (rt && tipOwner && (rt === tipOwner || (tipOwner.contains && tipOwner.contains(rt)))) return;
      hide();
    });
    if (!ensureTip._bound) {
      ensureTip._bound = true;
      document.addEventListener("pointerdown", function (e) {
        if (!tipEl || tipEl.hidden) return;
        var t = e.target;
        if (t && t.closest && (t.closest(".pts-tag-tip") || t.closest("[data-pts-tag-tip]"))) return;
        unpin();
      }, true);
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") unpin();
      });
      window.addEventListener("scroll", function () {
        /* Keep a focus tip open when the browser scrolls the host into view. */
        if (!tipPinned && tipOwner && document.activeElement !== tipOwner) hide();
      }, true);
    }
    return tipEl;
  }

  function position(ev, owner) {
    var tip = ensureTip();
    var x, y;
    if (ev && ev.clientX != null && (ev.clientX !== 0 || ev.clientY !== 0)) {
      x = ev.clientX;
      y = ev.clientY;
    } else if (owner && owner.getBoundingClientRect) {
      var box = owner.getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top;
    } else {
      return;
    }
    tip.style.left = "0px";
    tip.style.top = "0px";
    var tw = tip.offsetWidth, th = tip.offsetHeight, pad = 8;
    var left = x + 14, top = y + 18;
    if (left + tw + pad > window.innerWidth) left = x - tw - 12;
    if (top + th + pad > window.innerHeight) top = y - th - 12;
    if (left < pad) left = pad;
    if (top < pad) top = pad;
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
  }

  function show(owner, ev, html) {
    var tip = ensureTip();
    tip.innerHTML = html;
    tip.hidden = false;
    tipOwner = owner;
    owner.setAttribute("aria-describedby", "pts-tag-tip");
    position(ev, owner);
  }

  function hide() {
    if (tipEl) tipEl.hidden = true;
    if (tipOwner) tipOwner.removeAttribute("aria-describedby");
    tipOwner = null;
  }

  function unpin() {
    tipPinned = false;
    hide();
  }

  function disarmNativeTip(el) {
    if (el.getAttribute("title") && !el.getAttribute("data-pd-orig-title")) {
      el.setAttribute("data-pd-orig-title", el.getAttribute("title"));
    }
    try {
      if (window.bootstrap && bootstrap.Tooltip) {
        var inst = bootstrap.Tooltip.getInstance(el);
        if (inst) inst.dispose();
      }
    } catch (e) {}
    el.removeAttribute("title");
    if (el.getAttribute("data-bs-toggle") === "tooltip") el.removeAttribute("data-bs-toggle");
    if (el.querySelectorAll) {
      var kids = el.querySelectorAll("[title], [data-bs-toggle='tooltip']");
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].getAttribute("title") && !kids[i].getAttribute("data-pd-orig-title")) {
          kids[i].setAttribute("data-pd-orig-title", kids[i].getAttribute("title"));
        }
        try {
          if (window.bootstrap && bootstrap.Tooltip) {
            var kinst = bootstrap.Tooltip.getInstance(kids[i]);
            if (kinst) kinst.dispose();
          }
        } catch (e2) {}
        kids[i].removeAttribute("title");
        if (kids[i].getAttribute("data-bs-toggle") === "tooltip") kids[i].removeAttribute("data-bs-toggle");
      }
    }
  }

  function bind(el, info) {
    if (el.getAttribute("data-pts-tag-tip") === "1") return;
    el.setAttribute("data-pts-tag-tip", "1");
    if (!el.getAttribute("tabindex")) el.setAttribute("tabindex", "0");
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", ariaFor(info));
    disarmNativeTip(el);
    el.classList.add("pts-tag-has-tip");
    function html() { return tipHTML(el, info); }
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      tipPinned = false;
      show(el, e, html());
    });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      if (tipOwner === el && tipEl && !tipEl.hidden) position(e, el);
    });
    el.addEventListener("pointerleave", function (e) {
      if (tipPinned || tipOwner !== el) return;
      var rt = e.relatedTarget;
      if (rt && tipEl && (rt === tipEl || (rt.closest && rt.closest(".pts-tag-tip")))) return;
      hide();
    });
    el.addEventListener("focus", function (e) {
      tipPinned = false;
      show(el, e, html());
    });
    el.addEventListener("blur", function () {
      if (!tipPinned && tipOwner === el) hide();
    });
    el.addEventListener("pointerup", function (e) {
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      e.preventDefault();
      e.stopPropagation();
      if (tipPinned && tipOwner === el) { unpin(); return; }
      tipPinned = true;
      show(el, e, html());
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && tipOwner === el) {
        unpin();
        el.blur();
      }
    });
  }

  function enhance(root) {
    var scope = root || document;
    var tags = scope.querySelectorAll(".user-tags .tag, .pf-tags .tag");
    for (var i = 0; i < tags.length; i++) {
      var info = resolveTag(tags[i]);
      if (info && info.name) bind(tags[i], info);
    }
    var medals = scope.querySelectorAll(".medal-container .medal, .medal-container img.coin-img, .medal-container .coin, .challenge-coins img.coin-img, .challenge-coins .coin, .medal-container .service-stripes img, span.tag.user-medal, img.medal-inline, img.pf-fact-medal");
    for (var j = 0; j < medals.length; j++) {
      var el = medals[j];
      try {
        if (el.matches && el.matches("img.medal-inline") && el.closest(".user-medal, .medal, .coin")) continue;
        if (el.matches && el.matches(".coin") && el.querySelector("img.coin-img")) continue;
        var minfo = resolveMedal(el);
        if (minfo && minfo.name) bind(el, minfo);
      } catch (err) {
        if (window.console) console.warn("[pts] medal tip", err);
      }
    }
    var flags = scope.querySelectorAll(".r-card-insig, .pf-insig");
    for (var fi = 0; fi < flags.length; fi++) {
      var fel = flags[fi];
      if (fel.getAttribute("data-pts-tag-tip") === "1") continue;
      var ftip = fel.getAttribute("data-tip");
      if (!ftip) {
        var fimg = fel.querySelector("img");
        ftip = (fimg && (fimg.getAttribute("data-pd-orig-title") || fimg.getAttribute("title") || fimg.getAttribute("alt"))) || "";
      }
      if (ftip) bind(fel, { name: ftip });
    }
  }

  function init() {
    enhance(document);
    setTimeout(function () { enhance(document); }, 300);
    var t;
    var obs = new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { enhance(document); }, 40);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* PTS Wrapped 2026 — one Beta entry button in the header, left of the Beta pill. */
(function () {
  "use strict";

  var GIF = "static/img/xmas/xmas_boxs.gif";
  var STILL = "static/img/xmas/xmas_boxs_still.png";

  function install() {
    if (document.getElementById("pts-wrapped-entry")) return;
    var list = document.querySelector("#header .top-nav ul") || document.querySelector(".top-nav ul");
    if (!list) return;
    var li = document.createElement("li");
    li.className = "pts-wrapped-item";
    var a = document.createElement("a");
    a.id = "pts-wrapped-entry";
    a.className = "pts-wrapped-entry";
    a.href = "/wrapped.php";
    a.setAttribute("aria-label", "PTS Wrapped 2026");
    a.innerHTML =
      '<img class="pts-wrapped-entry-gif" src="' + GIF + '" alt="" width="36" height="37">' +
      '<img class="pts-wrapped-entry-still" src="' + STILL + '" alt="" width="36" height="37">' +
      '<span class="pts-wrapped-entry-label pts-wrapped-entry-label-full">PTS Wrapped 2026</span>' +
      '<span class="pts-wrapped-entry-label pts-wrapped-entry-label-short">Wrapped</span>';
    li.appendChild(a);
    var beta = list.querySelector("li.pts-beta-item");
    if (beta) list.insertBefore(li, beta);
    else list.insertBefore(li, list.firstChild);
  }

  function init() { install(); }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
  /* This IIFE is appended after startFeatures() may already have run (defer + started flag). */
  if (document.documentElement.classList.contains("pts-beta")) init();
})();

/* ---------------------------------------------------------------------------
   Beta: Work Tracker standings cards (index.php?page=work-tracker, SoW view).
   Re-arranges the server-rendered "Current Standings" block into a 2x2 grid of
   cards: Top Performers + High Achievers, then Top Office + Top Branch.
   On OPS (no High Achievers) the Performers card shows up to ten ranks, filling
   7-10 from the overall standings loader when the teaser table only has six. Each
   card keeps its live coloured crown tile (cloned span.icon), names, values,
   office/branch colours and the exact "average points per person." /
   "total points." wording (cloned nodes). Eye buttons and the "Show overall
   standings" links are moved, not copied, so their hrefs / onclick loaders
   keep working. The original .standings-table stays in the page (hidden), and
   the PHP markup is unchanged, so the homepage leaderboard parser (which reads
   the raw HTML) is unaffected.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var IMAGER = "https://www.habbo.com/habbo-imaging/avatarimage";
  var HIDDEN_NAME = /^(OSEAC|OSAJCS|ICSD)$/i;

  var CSS = [
    "html.pts-beta .wt-std-head-wrap { align-items: flex-end; gap: 1rem; }",
    "html.pts-beta .wt-std-heading { display: flex; flex-direction: column; align-items: flex-start; gap: 0.2rem; text-align: left; }",
    "html.pts-beta .wt-std-heading .lb-kicker { padding: 0; display: block; }",
    "html.pts-beta .wt-std { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; margin: 0 0 1.5rem; align-items: stretch; }",
    "@media (min-width: 768px) { html.pts-beta .wt-std { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
    "@media (min-width: 768px) {",
    "  html.pts-beta .wt-std--ops { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }",
    "  html.pts-beta .wt-std--ops > .wt-std-tp { grid-column: 1; grid-row: 1 / span 2; }",
    "  html.pts-beta .wt-std--ops > .wt-std-to { grid-column: 2; grid-row: 1; }",
    "  html.pts-beta .wt-std--ops > .wt-std-tb { grid-column: 2; grid-row: 2; }",
    "}",
    "html.pts-beta .wt-std-card { display: flex; flex-direction: column; min-width: 0; padding: 0.95rem 1.1rem 0.9rem; background: var(--ui-bg-raised); border: 1px solid var(--ui-line); border-radius: var(--ui-radius); }",
    "html.pts-beta .wt-std-head { display: flex; align-items: center; gap: 0.6rem; margin: 0; font-size: 1rem; font-weight: 600; color: var(--ui-text-strong); text-transform: none; letter-spacing: normal; }",
    "html.pts-beta .wt-std-head .icon { display: grid; place-items: center; flex: 0 0 2rem; width: 2rem; height: 2rem; border-radius: 0.5rem; color: #000; font-size: 0.85rem; }",
    "html.pts-beta .wt-std-list { flex: 1 1 auto; }",
    "html.pts-beta .wt-std-list .lb-medal-4, html.pts-beta .wt-std-list .lb-medal-5, html.pts-beta .wt-std-list .lb-medal-6, html.pts-beta .wt-std-list .lb-medal-7, html.pts-beta .wt-std-list .lb-medal-8, html.pts-beta .wt-std-list .lb-medal-9, html.pts-beta .wt-std-list .lb-medal-10 { background: var(--ui-wash); color: var(--ui-text-muted); box-shadow: inset 0 0 0 1px var(--ui-line); }",
    "@media (min-width: 768px) {",
    "  html.pts-beta .wt-std--ops .wt-std-tp .wt-std-list { gap: 0.32rem; margin-top: 0.55rem; margin-bottom: 0.4rem; }",
    "  html.pts-beta .wt-std--ops .wt-std-tp .lb-row { min-height: 2.75rem; padding-top: 0.28rem; padding-bottom: 0.28rem; }",
    "}",
    "html.pts-beta .wt-std-list .wt-std-person { grid-template-columns: 1.5rem 44px minmax(0, 1fr) auto; grid-template-rows: auto auto; row-gap: 0.02rem; }",
    "html.pts-beta .wt-std-person .lb-medal, html.pts-beta .wt-std-person .lb-face { grid-row: 1 / span 2; }",
    "html.pts-beta .wt-std-person .lb-name { grid-column: 3; grid-row: 1; }",
    "html.pts-beta .wt-std-person .lb-name-main { overflow: visible; text-overflow: clip; white-space: normal; overflow-wrap: anywhere; }",
    "html.pts-beta .wt-std-person .lb-val { grid-column: 3; grid-row: 2; justify-self: start; text-align: left; font-size: 0.92rem; }",
    "html.pts-beta .wt-std-person .wt-std-eye { grid-column: 4; grid-row: 1 / span 2; line-height: 1; padding: 0.15rem 0.55rem !important; }",
    "html.pts-beta .wt-std-list .wt-std-group { grid-template-columns: 1.5rem 44px minmax(0, 1fr); }",
    "html.pts-beta .wt-std-group .lb-office { background: var(--ui-wash); }",
    "html.pts-beta .wt-std-group .lb-name-main { font-weight: 600; font-size: 1rem; white-space: normal; }",
    "html.pts-beta .wt-std-info { margin: 0.1rem 0 0; color: var(--ui-text-muted); font-size: 0.8rem; line-height: 1.35; }",
    "html.pts-beta .wt-std-info strong { font-weight: 700; font-variant-numeric: tabular-nums; }",
    "html.pts-beta .wt-std-card > h6 { margin: auto 0 0; padding-top: 0.35rem; font-size: 0.82rem; }",
    "html.pts-beta .wt-std-card > h6 a { color: var(--ui-text-muted); cursor: pointer; margin-top: 0 !important; }",
    "html.pts-beta .wt-std-card > h6 a:hover { color: var(--ui-text-strong); text-decoration: underline; text-underline-offset: 3px; }",
    "@media (max-width: 767.98px) {",
    "  html.pts-beta .wt-std-card { padding: 0.85rem 0.8rem 0.8rem; }",
    "  html.pts-beta .wt-std-list .wt-std-person { grid-template-columns: 1.35rem 40px minmax(0, 1fr) auto; column-gap: 0.5rem; padding: 0.45rem 0.55rem 0.45rem 0.45rem; }",
    "  html.pts-beta .wt-std-list .wt-std-group { grid-template-columns: 1.35rem 40px minmax(0, 1fr); column-gap: 0.5rem; }",
    "  html.pts-beta .wt-std-list .lb-face, html.pts-beta .wt-std-list .lb-office { width: 40px; height: 40px; }",
    "  html.pts-beta .wt-std-head-wrap { flex-wrap: wrap; }",
    "}"
  ].join("\n");

  function txt(n) { return String((n && n.textContent) || "").replace(/\s+/g, " ").trim(); }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function isHidden(n) {
    return !n || n.hidden || (n.style && n.style.display === "none") || !!(n.closest && n.closest("[hidden]"));
  }

  function ensureStyles() {
    if (document.getElementById("pts-wt-standings")) return;
    var s = document.createElement("style");
    s.id = "pts-wt-standings";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function medal(rank) {
    var n = parseInt(rank, 10) || 0;
    var m = el("span", "lb-medal lb-medal-" + Math.min(Math.max(n, 1), 10));
    var a = el("span"); a.setAttribute("aria-hidden", "true"); a.textContent = rank;
    var sr = el("span", "pts-beta-sr"); sr.textContent = rank;
    m.appendChild(a); m.appendChild(sr);
    return m;
  }

  function face(name) {
    var wrap = el("span", "lb-face");
    wrap.setAttribute("aria-hidden", "true");
    wrap.setAttribute("data-initial", (name.replace(/^[^A-Za-z0-9]+/, "") || "?").charAt(0).toUpperCase());
    var img = document.createElement("img");
    img.alt = ""; img.width = 54; img.height = 62; img.loading = "lazy"; img.decoding = "async";
    img.src = IMAGER + "?user=" + encodeURIComponent(name) + "&headonly=1&direction=2&head_direction=3&size=l";
    img.addEventListener("error", function () {
      wrap.classList.add("is-missing");
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    wrap.appendChild(img);
    return wrap;
  }

  function cardHead(h3) {
    var head = el("h3", "wt-std-head");
    var icon = h3.querySelector("span.icon");
    if (icon) head.appendChild(icon.cloneNode(true));
    var t = el("span", "wt-std-title");
    var label = h3.querySelector("span:not(.icon)");
    t.textContent = txt(label || h3);
    head.appendChild(t);
    return head;
  }

  /* People board: the table that follows the heading, plus its h6 link.
     maxCount (optional): cap how many rows to take. SoW leaves this unset so the
     teaser table is shown in full (six rows). OPS passes 10. */
  function personFromRow(tr, fallbackRank) {
    if (isHidden(tr)) return null;
    var tds = tr.querySelectorAll("td");
    var a = tr.querySelector('a[href*="page=sailor"]');
    if (!a || tds.length < 3) return null;
    var name = txt(a);
    if (!name) return null;
    var li = el("li", "lb-row wt-std-person");
    li.appendChild(medal(txt(tds[0]) || String(fallbackRank)));
    li.appendChild(face(name));
    var link = el("a", "lb-name");
    link.setAttribute("href", a.getAttribute("href"));
    var nm = el("span", "lb-name-main"); nm.textContent = name;
    link.appendChild(nm);
    li.appendChild(link);
    var raw = txt(tds[2]);
    var m = /^(-?\d+(?:\.\d+)?)\s*(.*)$/.exec(raw);
    var val = el("span", "lb-val");
    if (m) {
      val.appendChild(document.createTextNode(m[1]));
      if (m[2]) { var sm = el("small"); sm.textContent = " " + m[2]; val.appendChild(sm); }
    } else val.textContent = raw;
    li.appendChild(val);
    var eye = tds[3] && tds[3].querySelector("a");
    if (eye) { eye.classList.add("wt-std-eye"); li.appendChild(eye); }
    return { name: name, li: li };
  }

  function appendPeople(table, list, seen, maxCount) {
    var rows = table.querySelectorAll("tr");
    for (var i = 0; i < rows.length; i++) {
      if (maxCount && list.children.length >= maxCount) break;
      var rec = personFromRow(rows[i], list.children.length + 1);
      if (!rec || seen[rec.name]) continue;
      seen[rec.name] = 1;
      list.appendChild(rec.li);
    }
  }

  function peopleCard(h3, cls, maxCount) {
    var box = h3.nextElementSibling;
    while (box && !(box.tagName === "TABLE" || box.querySelector("table"))) box = box.nextElementSibling;
    var table = box && (box.tagName === "TABLE" ? box : box.querySelector("table"));
    if (!table) return null;
    var card = el("section", "wt-std-card " + cls);
    card.appendChild(cardHead(h3));
    var list = el("ol", "lb-list wt-std-list");
    var seen = {};
    appendPeople(table, list, seen, maxCount || 0);
    if (!list.children.length) return null;
    card.appendChild(list);
    var more = box.querySelector("h6");
    if (more) card.appendChild(more);
    return card;
  }

  /* The teaser Top Performers table is truncated to six rows by the server for
     both SoW and OPS. Full ranks live in the same table format at
     wt_data_loader.php?query=tp_modal (the "Show overall standings" modal).
     OPS only: when the left card has room, pull ranks 7-10 from that list.
     The modal is not touched; a failed fetch leaves the six teaser rows. */
  function standingsPeriod(h3) {
    var root = h3 && h3.closest ? h3.closest(".standings-table") : null;
    var click = root && root.querySelector('a[onclick*="tp_modal"], a[onclick*="tpModal"]');
    var on = click && click.getAttribute("onclick") || "";
    var m = /loadData\s*\([^)]*,\s*(\d+)\s*\)/.exec(on) || /,\s*(\d+)\s*\)\s*$/.exec(on);
    if (m) return m[1];
    var q = /[?&]current_period=(\d+)/.exec(location.search || "");
    if (q) return q[1];
    var active = document.querySelector('a.dropdown-item.active[href*="current_period"]');
    var href = active && active.getAttribute("href") || "";
    var p = /[?&]current_period=(\d+)/.exec(href);
    return p ? p[1] : "";
  }

  function fillOpsTop10(card, h3) {
    var list = card && card.querySelector(".wt-std-list");
    if (!list || list.children.length >= 10) return;
    var period = standingsPeriod(h3);
    if (!period) return;
    var xhr = new XMLHttpRequest();
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status !== 200 || !xhr.responseText) return;
      try {
        var doc = new DOMParser().parseFromString(xhr.responseText, "text/html");
        var table = doc.querySelector("table");
        if (!table) return;
        var seen = {};
        var i;
        for (i = 0; i < list.children.length; i++) {
          var n = list.children[i].querySelector(".lb-name-main");
          if (n) seen[txt(n)] = 1;
        }
        appendPeople(table, list, seen, 10);
      } catch (e) {}
    };
    xhr.open("GET", "wt_data_loader.php?mode=ops&current_period=" + encodeURIComponent(period) + "&query=tp_modal&param=", true);
    xhr.send();
  }

  /* Office / branch board: each row = name element + p.info stats. */
  function groupCard(h3, tableCls, cls, icon) {
    var box = h3.nextElementSibling;
    while (box && !box.classList.contains(tableCls)) box = box.nextElementSibling;
    if (!box) return null;
    var card = el("section", "wt-std-card " + cls);
    card.appendChild(cardHead(h3));
    var list = el("ol", "lb-list wt-std-list");
    var rank = 0;
    for (var i = 0; i < box.children.length; i++) {
      var row = box.children[i];
      if (isHidden(row)) continue;
      var nameEl = row.querySelector("h1, .fs-4");
      var info = row.querySelector("p.info");
      if (!nameEl || !info) continue;
      var name = txt(nameEl);
      if (HIDDEN_NAME.test(name) || /Senior Enlisted Advisor/i.test(name)) continue;
      rank += 1;
      var colorCls = [].filter.call(nameEl.classList, function (c) { return /^color-/.test(c); });
      var li = el("li", "lb-row wt-std-group");
      li.appendChild(medal(String(rank)));
      var tile = el("span", "lb-office");
      tile.setAttribute("aria-hidden", "true");
      /* colour class on the icon itself: .color-* would lose to .lb-office's accent colour on the tile */
      var icClass = icon;
      var branchKey = "";
      var BI = window.__ptsBranchIcons;
      if (tableCls === "tb-table" || (cls && cls.indexOf("wt-std-tb") !== -1)) {
        branchKey = (BI && BI.keyFrom(name, nameEl.className)) || "";
        if (branchKey && BI.ICONS[branchKey]) BI.ensureStyles();
        else branchKey = "";
      }
      var ic;
      if (branchKey && BI.iconEl) {
        ic = BI.iconEl(branchKey);
        tile.appendChild(ic);
      } else {
        ic = el("i", icClass + (colorCls.length ? " " + colorCls.join(" ") : ""));
        tile.appendChild(ic);
        if (tableCls === "to-table") {
          var Seals = window.__ptsOfficeSeals;
          if (Seals) Seals.fillTile(tile, name);
        }
      }
      li.appendChild(tile);
      var wrap = el("span", "lb-name");
      var nm = el("span", "lb-name-main");
      [].forEach.call(nameEl.classList, function (c) { if (/^color-|^text-capitalize$/.test(c)) nm.classList.add(c); });
      nm.textContent = name;
      wrap.appendChild(nm);
      var p = el("span", "wt-std-info");
      [].forEach.call(info.childNodes, function (n) { p.appendChild(n.cloneNode(true)); });
      wrap.appendChild(p);
      li.appendChild(wrap);
      list.appendChild(li);
    }
    if (!list.children.length) return null;
    card.appendChild(list);
    return card;
  }

  function findTitle(root, label) {
    var hs = root.querySelectorAll("h3.leaderboard-title");
    for (var i = 0; i < hs.length; i++) {
      if (txt(hs[i]).toLowerCase().indexOf(label.toLowerCase()) !== -1) return hs[i];
    }
    return null;
  }

  function enhanceHeading(standings) {
    var h2 = standings.previousElementSibling;
    while (h2 && h2.tagName !== "H2") h2 = h2.previousElementSibling;
    if (!h2 || !h2.querySelector(".period-select") || h2.classList.contains("wt-std-head-wrap")) return;
    var textNode = null;
    for (var i = 0; i < h2.childNodes.length; i++) {
      var n = h2.childNodes[i];
      if (n.nodeType === 3 && /Current Standings/.test(n.nodeValue)) { textNode = n; break; }
    }
    if (!textNode) return;
    var active = h2.querySelector('a.dropdown-item.active[href*="current_period"]');
    var box = el("div", "wt-std-heading");
    var kick = el("span", "lb-kicker");
    var period = active && txt(active) ? txt(active) : "";
    var program = "Standard of Work";
    var modeM = /[?&]mode=([^&#]*)/i.exec(location.search || "");
    var mode = "";
    try { mode = modeM ? decodeURIComponent(modeM[1]).toLowerCase() : ""; } catch (e) { mode = ""; }
    if (mode === "ops") {
      program = "";
      var modeBtns = document.querySelectorAll(".wt-nav .btn-group a[href], .wt-nav h1 a.btn[href]");
      for (var mi = 0; mi < modeBtns.length; mi++) {
        if (/[?&]mode=ops(?:&|$)/i.test(modeBtns[mi].getAttribute("href") || "")) {
          program = txt(modeBtns[mi]);
          break;
        }
      }
    }
    var kickText = program && period ? (program + " \u00b7 " + period) : (program || period);
    kick.textContent = kickText;
    var lab = el("span"); lab.textContent = "Current Standings";
    box.appendChild(kick); box.appendChild(lab);
    h2.replaceChild(box, textNode);
    h2.classList.add("wt-std-head-wrap");
  }

  function enhanceBranchTabs() {
    var BI = window.__ptsBranchIcons;
    if (!BI) return;
    var tabs = document.querySelectorAll("#pills-Branch .nav-link");
    if (!tabs.length) return;
    BI.ensureStyles();
    for (var i = 0; i < tabs.length; i++) {
      var btn = tabs[i];
      if (btn.querySelector(".pts-bicon")) continue;
      var key = BI.keyFrom(btn.textContent, btn.className + " " + (btn.id || ""));
      if (!key) continue;
      btn.classList.add("pts-bicon-tab");
      BI.decorate(btn, key, "sm");
    }
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    if (!/(?:^|[?&])page=work-tracker(?:&|$)/i.test(location.search || "")) return;
    enhanceBranchTabs();
    var standings = document.querySelector(".standings-table");
    if (!standings || standings.getAttribute("data-wt-std") || document.querySelector(".wt-std")) return;
    var tpH = findTitle(standings, "Top Performers");
    var haH = findTitle(standings, "High Achievers");
    var toH = findTitle(standings, "Top Office");
    var tbH = findTitle(standings, "Top Branch");
    if (!tpH || !toH || !tbH) return;

    ensureStyles();
    var grid = el("div", "wt-std");
    var cards;
    if (haH) {
      cards = [
        peopleCard(tpH, "wt-std-tp"),
        peopleCard(haH, "wt-std-ha"),
        groupCard(toH, "to-table", "wt-std-to", "fa-solid fa-building-shield"),
        groupCard(tbH, "tb-table", "wt-std-tb", "fa-solid fa-flag")
      ];
      if (!cards[0] || !cards[1] || !cards[2] || !cards[3]) return;
    } else {
      /* OPS (and any SoW-like view without High Achievers): performers on the
         left spanning the full height, office + branch stacked on the right. */
      grid.classList.add("wt-std--ops");
      cards = [
        peopleCard(tpH, "wt-std-tp", 10),
        groupCard(toH, "to-table", "wt-std-to", "fa-solid fa-building-shield"),
        groupCard(tbH, "tb-table", "wt-std-tb", "fa-solid fa-flag")
      ];
      if (!cards[0] || !cards[1] || !cards[2]) return;
    }
    cards.forEach(function (c) { grid.appendChild(c); });
    if (grid.classList.contains("wt-std--ops") && cards[0]) fillOpsTop10(cards[0], tpH);
    standings.setAttribute("data-wt-std", "1");
    standings.parentNode.insertBefore(grid, standings);
    standings.hidden = true;
    standings.style.setProperty("display", "none", "important");
    enhanceHeading(standings);
  }

  function run() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(run);
  /* Appended after startFeatures() may already have run (defer + started flag); init() is idempotent. */
  if (document.documentElement.classList.contains("pts-beta")) run();
})();

/* ---------------------------------------------------------------------------
   Beta: Work Tracker header (.wt-nav).
   SoW/OPS segmented control and the four mode links (Current Standings,
   Points, Lookup, Insert Records) share one height, radius, type size and
   icon size. Action buttons use a neutral surface; only the current item
   and the active segment use the site accent. No per-button tints or glows.
   Scoped to page=work-tracker; links, labels and mode logic are unchanged.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var CSS = [
    "html.pts-beta .wt-nav.wt-modes {",
    "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;",
    "  gap: 0.75rem 1rem; margin: 0 0 1rem;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > h1 {",
    "  display: flex; align-items: center; gap: 0.75rem;",
    "  margin: 0; min-height: 2.5rem;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > h1 > a {",
    "  line-height: 1.2;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] {",
    "  display: inline-flex; align-items: stretch; vertical-align: middle;",
    "  height: 2.5rem; box-sizing: border-box; padding: 0; gap: 0; overflow: hidden;",
    "  border-radius: 8px; border: 1px solid var(--ui-line, rgba(255,255,255,.14));",
    "  background: var(--ui-bg-raised, rgba(255,255,255,.05)); box-shadow: none;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn,",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.btn-sm,",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.btn-warning,",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.btn-secondary {",
    "  margin: 0 !important; height: 100%; min-width: 3.5rem;",
    "  padding: 0 0.95rem; border: 0 !important; border-radius: 0 !important;",
    "  box-shadow: none !important; transform: none !important;",
    "  display: inline-flex; align-items: center; justify-content: center;",
    "  background: transparent !important; color: var(--ui-text, #e8e0d6) !important;",
    "  font-size: 0.875rem; font-weight: 600; line-height: 1;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn + a.btn {",
    "  border-left: 1px solid var(--ui-line, rgba(255,255,255,.14)) !important;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn:hover,",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn:focus-visible {",
    "  background: var(--ui-accent-dim, rgba(90,215,191,.22)) !important;",
    "  color: var(--ui-text, #e8e0d6) !important;",
    "  box-shadow: none !important; transform: none !important;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn:focus-visible {",
    "  outline: 2px solid var(--ui-focus, #5ad7bf); outline-offset: -2px; z-index: 1;",
    "}",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.is-current,",
    "html.pts-beta .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.is-current:hover {",
    "  background: var(--ui-accent, #5ad7bf) !important;",
    "  color: #10231e !important;",
    "  box-shadow: none !important; transform: none !important;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.is-current,",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes h1 .btn-group[role=\"group\"] > a.btn.is-current:hover {",
    "  color: #fff !important;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div {",
    "  display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end;",
    "  gap: 0.5rem; margin: 0;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn {",
    "  margin: 0 !important;",
    "  display: inline-flex; align-items: center; justify-content: center;",
    "  gap: 0.4rem;",
    "  height: 2.5rem; box-sizing: border-box;",
    "  padding: 0 0.95rem;",
    "  border-radius: 8px;",
    "  border: 1px solid var(--ui-line, rgba(255,255,255,.14)) !important;",
    "  background: var(--ui-bg-raised, rgba(255,255,255,.05)) !important;",
    "  color: var(--ui-text, #e8e0d6) !important;",
    "  font-size: 0.875rem; font-weight: 600; line-height: 1;",
    "  box-shadow: none !important; transform: none !important;",
    "  text-shadow: none;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn i {",
    "  margin: 0; font-size: 0.875rem; line-height: 1; color: inherit; width: 1em; text-align: center;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn span { display: inline; }",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn:hover,",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn:focus-visible {",
    "  background: rgba(255,255,255,.08) !important;",
    "  border-color: var(--ui-line-strong, rgba(255,255,255,.28)) !important;",
    "  color: var(--ui-text, #e8e0d6) !important;",
    "  box-shadow: none !important; transform: none !important;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes > div > a.btn:hover,",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes > div > a.btn:focus-visible {",
    "  background: rgba(0,0,0,.06) !important;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn:focus-visible {",
    "  outline: 2px solid var(--ui-focus, #5ad7bf); outline-offset: 2px;",
    "}",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn.is-current,",
    "html.pts-beta .wt-nav.wt-modes > div > a.btn.is-current:hover {",
    "  background: var(--ui-accent, #5ad7bf) !important;",
    "  border-color: var(--ui-accent, #5ad7bf) !important;",
    "  color: #10231e !important;",
    "  box-shadow: none !important; transform: none !important;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes > div > a.btn.is-current,",
    "html.pts-beta[data-theme=\"dress-whites\"] .wt-nav.wt-modes > div > a.btn.is-current:hover {",
    "  color: #fff !important;",
    "}",
    "@media (max-width: 991.98px) {",
    "  html.pts-beta .wt-nav.wt-modes > h1 { flex: 1 0 100%; }",
    "  html.pts-beta .wt-nav.wt-modes > div {",
    "    flex: 1 0 100%;",
    "    display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;",
    "    justify-content: stretch;",
    "  }",
    "  html.pts-beta .wt-nav.wt-modes > div > a.btn {",
    "    width: 100%; flex: none; min-width: 0;",
    "  }",
    "}"
  ].join("\n");

  function trackerOf() {
    var m = /[?&]tracker=([^&#]*)/i.exec(location.search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function currentMode(tracker) {
    var t = String(tracker || "").toLowerCase();
    if (t === "point_breakdown") return "point_breakdown";
    if (t === "user_records") return "user_records";
    if (t === "add_records") return "add_records";
    return "sow";
  }

  function modeOfHref(href) {
    var m = /[?&]tracker=([^&#]*)/i.exec(href || "");
    if (!m) return "sow";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")).toLowerCase(); } catch (e) { return String(m[1] || "").toLowerCase(); }
  }

  function ensureStyles() {
    if (document.getElementById("pts-wt-nav")) return;
    var s = document.createElement("style");
    s.id = "pts-wt-nav";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    if (!/(?:^|[?&])page=work-tracker(?:&|$)/i.test(location.search || "")) return;
    var nav = document.querySelector(".wt-nav");
    if (!nav || nav.classList.contains("wt-modes")) return;
    var links = nav.querySelectorAll(":scope > div > a.btn");
    if (links.length < 4) return;
    ensureStyles();
    nav.classList.add("wt-modes");
    var cur = currentMode(trackerOf());
    for (var i = 0; i < links.length; i++) {
      if (modeOfHref(links[i].getAttribute("href") || "") === cur) {
        links[i].classList.add("is-current");
        links[i].setAttribute("aria-current", "page");
      }
    }
    var prog = "sow";
    var pm = /[?&]mode=([^&#]*)/i.exec(location.search || "");
    try { if (pm) prog = decodeURIComponent(pm[1]).toLowerCase() || "sow"; } catch (e) {}
    var segs = nav.querySelectorAll('h1 .btn-group[role="group"] > a.btn');
    for (var s = 0; s < segs.length; s++) {
      var sm = /[?&]mode=([^&#]*)/i.exec(segs[s].getAttribute("href") || "");
      var smode = "sow";
      try { if (sm) smode = decodeURIComponent(sm[1]).toLowerCase() || "sow"; } catch (e2) {}
      if (smode === prog) {
        segs[s].classList.add("is-current");
        segs[s].setAttribute("aria-current", "page");
      }
    }
  }

  function run() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(run);
  if (document.documentElement.classList.contains("pts-beta")) run();
})();

/* ---------------------------------------------------------------------------
   Beta: modernized Command page (index.php?page=osd).
   Presentation only. The server markup (section headings, order, names,
   titles, status, branch, pay grade, rank, joined, Executive Assistant) is
   untouched: this adds classes, one stylesheet, and a column balancer so a
   section never ends on a lone card. Opt-out ("Old PTS") never runs it.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var MIN_CARD = 245;  /* px: narrowest a card may get before dropping a column */
  var MAX_COLS = 4;
  var GAP = 16;

  var CSS = [
    "html.pts-beta .page-osd.osd-ready > h1 {",
    "  margin: 0.35rem 0 0.4rem;",
    "  color: var(--ui-text-strong);",
    "  font-size: 1.85rem;",
    "  font-weight: 700;",
    "  line-height: 1.2;",
    "}",
    "html.pts-beta .page-osd.osd-ready .title-bar {",
    "  margin: 1.9rem 0 1rem;",
    "  padding: 0 0 0.6rem;",
    "  border: 0;",
    "  border-bottom: 1px solid var(--ui-line);",
    "  color: var(--ui-gold);",
    "  font-size: 0.8rem;",
    "  font-weight: 650;",
    "  letter-spacing: 0.1em;",
    "  text-transform: uppercase;",
    "  text-align: left;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-grid {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(var(--osd-cols, 2), minmax(0, 1fr));",
    "  justify-content: normal !important;",
    "  gap: " + GAP + "px;",
    "  margin: 0 0 " + GAP + "px;",
    "  padding: 0;",
    "  align-items: stretch;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-cell {",
    "  width: auto; max-width: none; flex: none;",
    "  margin: 0; padding: 0;",
    "  min-width: 0;",
    "}",
    /* card */
    "html.pts-beta .page-osd.osd-ready .osd-card {",
    "  display: grid;",
    "  grid-template-columns: 5.25rem minmax(0, 1fr);",
    "  grid-template-rows: auto 1fr auto;",
    "  column-gap: 1rem;",
    "  align-content: stretch;",
    "  height: 100%;",
    "  padding: 1rem;",
    "  background: var(--ui-bg-raised) !important;",
    "  border: 1px solid var(--ui-line);",
    "  border-radius: var(--ui-radius);",
    "  box-shadow: var(--ui-shadow);",
    "  overflow: hidden;",
    "  transition: border-color 0.18s ease, transform 0.18s ease;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card:hover {",
    "  border-color: var(--ui-line-strong);",
    "  transform: translateY(-2px);",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card > div { padding: 0; flex: none; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-top { display: contents !important; }",
    /* avatar tile */
    "html.pts-beta .page-osd.osd-ready .osd-card .id-img {",
    "  grid-column: 1; grid-row: 1;",
    "  width: 5.25rem; height: 6.25rem; flex: none;",
    "  padding: 0.35rem;",
    "  background: radial-gradient(circle at 50% 28%, var(--ui-avatar-mid), var(--ui-avatar-edge));",
    "  border: 1px solid var(--ui-line);",
    "  border-radius: var(--ui-radius-sm);",
    "  box-shadow: none;",
    "  overflow: hidden;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-img img {",
    "  width: 100%; min-width: 0; max-width: 86px;",
    "  margin-top: -6%; opacity: 1;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-img i {",
    "  align-self: center; padding: 0; font-size: 3.2rem; opacity: 0.28;",
    "}",
    /* name + title */
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body {",
    "  grid-column: 2; grid-row: 1;",
    "  margin: 0; padding: 0; border: 0;",
    "  align-self: start;",
    "  min-width: 0;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body h3 {",
    "  margin: 0 0 0.2rem;",
    "  font-size: 1.08rem; font-weight: 650; line-height: 1.25;",
    "  color: var(--ui-text-strong);",
    "  overflow-wrap: anywhere;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body h3 a { color: var(--ui-accent); text-decoration: none; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body h3 a:hover,",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body h3 a:focus-visible { text-decoration: underline; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-body h5 {",
    "  margin: 0;",
    "  color: var(--ui-gold);",
    "  font-size: 0.8rem; font-weight: 500; line-height: 1.4; letter-spacing: 0.02em;",
    "}",
    /* status + branch */
    "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev {",
    "  grid-column: 1 / -1; grid-row: 2; align-self: end;",
    "  display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.7rem 1rem;",
    "  margin: 0.95rem 0 0; padding: 0.8rem 0 0;",
    "  border-top: 1px solid var(--ui-line);",
    "  overflow: visible;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev::after { display: none; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev > span { display: block; margin: 0; }",
    "html.pts-beta .page-osd.osd-ready .osd-card h6 {",
    "  margin: 0 0 0.15rem;",
    "  color: var(--ui-text-muted);",
    "  font-size: 0.64rem; font-weight: 600; letter-spacing: 0.09em; text-transform: uppercase;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card strong {",
    "  color: var(--ui-text-strong); font-size: 0.9rem; font-weight: 600;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev strong {",
    "  display: inline-flex; align-items: center; gap: 0.4rem; white-space: nowrap;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-status strong::before {",
    "  content: ''; width: 0.5rem; height: 0.5rem; border-radius: 50%; flex: none;",
    "  background: var(--ui-text-muted);",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-status--active strong::before { background: #3dba6c; box-shadow: 0 0 0 3px rgba(61, 186, 108, 0.18); }",
    "html.pts-beta .page-osd.osd-ready .osd-status--leave strong::before { background: #e4b85c; box-shadow: 0 0 0 3px rgba(228, 184, 92, 0.2); }",
    "html.pts-beta .page-osd.osd-ready .osd-status--retired strong::before { background: #8d98a8; box-shadow: 0 0 0 3px rgba(141, 152, 168, 0.2); }",
    /* footer facts */
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer {",
    "  grid-column: 1 / -1; grid-row: 3; align-self: end;",
    "  display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.7rem 1rem;",
    "  margin: 0.85rem 0 0; padding: 0;",
    "  line-height: 1.2;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer > span {",
    "  width: auto !important; margin: 0; flex: none; min-width: 0;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer > span:nth-child(n+3) { grid-column: 1 / -1; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer strong { font-size: 0.92rem; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer a { color: var(--ui-accent); text-decoration: none; }",
    "html.pts-beta .page-osd.osd-ready .osd-card .id-footer a:hover { text-decoration: underline; }",
    /* vacant */
    "html.pts-beta .page-osd.osd-ready .osd-card--vacant {",
    "  background: transparent !important;",
    "  border-style: dashed; border-color: var(--ui-line-strong);",
    "  box-shadow: none;",
    "}",
    "html.pts-beta .page-osd.osd-ready .osd-card--vacant:hover { transform: none; }",
    "html.pts-beta .page-osd.osd-ready .osd-card--vacant .id-img { grid-row: 1; align-self: start; }",
    "html.pts-beta .page-osd.osd-ready .osd-card--vacant .id-body h3 { color: var(--ui-text-muted); font-weight: 600; }",
    "html.pts-beta .page-osd.osd-ready .osd-card--vacant .id-body { grid-row: 1; }",
    /* branch glyph inside the Branch value */
    "html.pts-beta .page-osd.osd-ready .osd-card .id-abbrev .pts-bicon { width: 1.25rem; height: 1.25rem; }",
    /* phones: one calm column, slightly tighter */
    "@media (max-width: 575.98px) {",
    "  html.pts-beta .page-osd.osd-ready > h1 { font-size: 1.6rem; }",
    "  html.pts-beta .page-osd.osd-ready .title-bar { margin-top: 1.5rem; font-size: 0.74rem; line-height: 1.5; }",
    "  html.pts-beta .page-osd.osd-ready .osd-card { padding: 0.9rem; }",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  html.pts-beta .page-osd.osd-ready .osd-card { transition: none; }",
    "  html.pts-beta .page-osd.osd-ready .osd-card:hover { transform: none; }",
    "}"
  ].join("\n");

  function ensureStyles() {
    if (document.getElementById("pts-osd-modern")) return;
    var s = document.createElement("style");
    s.id = "pts-osd-modern";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* Every card keeps one width page-wide (1/C of the row). A tier with more
     than C cards is split into evenly sized lines (10 -> 4+3+3, 9 -> 3+3+3,
     6 -> 3+3, 5 -> 3+2) and every line is centered, so no tier ends on a lone
     card unless it is a single-card tier by design (e.g. Secretary of Defense). */
  function lineSizes(n, C) {
    var L = Math.ceil(n / C), base = Math.floor(n / L), extra = n % L, out = [], i;
    for (i = 0; i < L; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }

  function layout(row) {
    var cells = row.querySelectorAll(":scope > .osd-cell");
    var n = cells.length;
    if (!n) return;
    var w = row.clientWidth || row.parentNode.clientWidth || 0;
    var C = Math.max(1, Math.min(MAX_COLS, Math.floor((w + GAP) / (MIN_CARD + GAP))));
    var sizes = lineSizes(n, C), idx = 0, li, j;
    row.style.setProperty("--osd-cols", String(C * 2));
    for (li = 0; li < sizes.length; li++) {
      var s = sizes[li], first = C - s + 1;
      for (j = 0; j < s; j++, idx++) {
        cells[idx].style.gridColumn = (first + 2 * j) + " / span 2";
        cells[idx].style.gridRow = String(li + 1);
      }
    }
  }

  function statusKind(t) {
    t = String(t || "").toLowerCase();
    if (/active/.test(t)) return "active";
    if (/leave/.test(t)) return "leave";
    if (/retire/.test(t)) return "retired";
    return "";
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    var page = document.querySelector(".page-osd");
    if (!page || page.classList.contains("osd-ready")) return;
    var rows = page.querySelectorAll(":scope > .row");
    if (!rows.length) return;
    ensureStyles();
    page.classList.add("osd-ready");
    var BI = window.__ptsBranchIcons;
    var grids = [];
    Array.prototype.forEach.call(rows, function (row) {
      var cells = row.querySelectorAll(":scope > .id-col");
      if (!cells.length) return;
      row.classList.add("osd-grid");
      grids.push(row);
      Array.prototype.forEach.call(cells, function (cell) {
        cell.classList.add("osd-cell");
        var card = cell.querySelector(".id-badge");
        if (!card) return;
        card.classList.add("osd-card");
        if (!card.querySelector(".id-footer")) card.classList.add("osd-card--vacant");
        var spans = card.querySelectorAll(".id-abbrev > span");
        for (var i = 0; i < spans.length; i++) {
          var lab = (spans[i].querySelector("h6") || {}).textContent || "";
          var val = spans[i].querySelector("strong");
          if (!val) continue;
          if (/^\s*status/i.test(lab)) {
            var k = statusKind(val.textContent);
            spans[i].classList.add("osd-status");
            if (k) spans[i].classList.add("osd-status--" + k);
          } else if (/^\s*branch/i.test(lab) && BI) {
            var key = BI.keyFrom(val.textContent, "");
            if (key) BI.decorate(val, key, "sm");
          }
        }
      });
    });
    function all() { for (var i = 0; i < grids.length; i++) layout(grids[i]); }
    all();
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { all(); });
      ro.observe(page);
    } else {
      window.addEventListener("resize", all);
    }
  }

  function run() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(run);
  if (document.documentElement.classList.contains("pts-beta")) run();
})();

/* ---------------------------------------------------------------------------
   Fill the profile Office card for OCJCS roster billets (ocjp2).
   Title and link match the live OCJCS office page exactly:
     Office of the Chairman of the Joint-Chiefs of Staff (OCJCS)
     index.php?office=OCJCS&page=office
   Runs on Beta and Old PTS. Idempotent. Does not change the site-wide
   OSEAC/OSAJCS hide (office pages, nav, OSD, etc.).

   Adjutants (NA, MCA, AA, AFA): fill only when the Office card is empty.

   Branch senior enlisted (MCPON, SgtMajMC, SMA, CMSAF): match by the
   h1 position abbrev, not the title text (CMSAF may be "Acting ...").
   If the card is empty, missing, or holds the hidden OSEAC/OSAJCS
   office, show OCJCS instead and un-hide that card only. Other offices
   on these profiles are left alone. SgtMajMC is currently vacant.

   CJCS, branch chiefs, and everyone else are untouched.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var TITLE = "Office of the Chairman of the Joint-Chiefs of Staff (OCJCS)";
  var HREF = "index.php?office=OCJCS&page=office";
  var CARD_HTML = TITLE +
    '<a class="btn btn-unset link-primary p-1 st-logs-btn ms-auto" href="' + HREF + '">' +
    '<i class="fa-solid fa-eye"></i></a>';
  var FACT_HTML = '<span class="pf-fact-val">Office of the Chairman of the Joint-Chiefs of Staff</span>' +
    '<span class="pf-fact-sub">OCJCS</span>';

  /* Full OCJCS roster abbrevs from office.php pts_ocjcs_groups(), uppercased. */
  var ABBREV = {
    "CJCS": 1, "CJCS EA": 1,
    "CNO": 1, "NA": 1, "MCPON": 1,
    "CMC": 1, "MCA": 1, "SGTMAJMC": 1,
    "CSA": 1, "AA": 1, "SMA": 1,
    "CSAF": 1, "AFA": 1, "CMSAF": 1
  };
  /* The four branch senior enlisted billets only. */
  var NCO = { "MCPON": 1, "SGTMAJMC": 1, "SMA": 1, "CMSAF": 1 };
  var OSEAC_RE = /Office of the Senior Enlisted Advisor to the Chairman|\bOSEAC\b|\bOSAJCS\b/i;
  var OSEAC_HREF_RE = /[?&]office=(OSAJCS|OSEAC)\b/i;

  function txt(el) {
    return String((el && el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function abbrevOf(root) {
    var h1 = (root || document).querySelector("section.page-sailor h1 span.normal");
    return txt(h1).toUpperCase();
  }

  function officeCard(root) {
    var cards = (root || document).querySelectorAll(".profile-info .card");
    for (var i = 0; i < cards.length; i++) {
      var t = cards[i].querySelector(".card-title");
      if (t && /^\s*Office\s*$/i.test(t.textContent || "")) return cards[i];
    }
    return null;
  }

  function isBlankOffice(body) {
    return !body || !txt(body);
  }

  function isOseacOffice(body) {
    if (!body) return false;
    if (OSEAC_RE.test(txt(body))) return true;
    var a = body.querySelector("a[href]");
    return !!(a && OSEAC_HREF_RE.test(a.getAttribute("href") || ""));
  }

  function reveal(el) {
    if (!el || el.nodeType !== 1) return;
    el.hidden = false;
    el.removeAttribute("aria-hidden");
    el.style.removeProperty("display");
  }

  function writeCard(body) {
    body.setAttribute("data-pts-ocjcs", "1");
    body.innerHTML = CARD_HTML;
  }

  function ensureCard(page) {
    var card = officeCard(page);
    if (card) return card;
    var info = page.querySelector(".profile-info");
    if (!info) return null;
    var col = document.createElement("div");
    col.className = "col col-12 col-lg-6";
    col.innerHTML = '<div class="card bg-dark"><div class="card-header"><h4 class="card-title">Office</h4></div>' +
      '<div class="card-body"></div></div>';
    info.appendChild(col);
    return officeCard(page);
  }

  function fillCard() {
    var page = document.querySelector("section.page-sailor");
    if (!page) return false;
    var ab = abbrevOf(page);
    if (!ABBREV[ab]) return false;
    var card = officeCard(page);
    if (!card && NCO[ab]) card = ensureCard(page);
    var body = card && card.querySelector(".card-body");
    if (!body) return false;
    var ok = NCO[ab] ? (isBlankOffice(body) || isOseacOffice(body)) : isBlankOffice(body);
    if (!ok) return false;
    writeCard(body);
    reveal(card);
    reveal(card.closest(".col") || card);
    return true;
  }

  function patchBeta() {
    var card = officeCard();
    var marked = card && card.querySelector(".card-body[data-pts-ocjcs]");
    if (!marked) return;

    var officeFact = null;
    var facts = document.querySelectorAll(".pf-fact");
    for (var i = 0; i < facts.length; i++) {
      var dt = facts[i].querySelector("dt");
      if (dt && /^\s*Office\s*$/i.test(dt.textContent || "")) officeFact = facts[i];
    }
    if (officeFact) {
      var dd = officeFact.querySelector("dd");
      if (dd) dd.innerHTML = FACT_HTML;
      reveal(officeFact);
    } else {
      var list = document.querySelector(".pf-facts");
      if (list) {
        officeFact = document.createElement("div");
        officeFact.className = "pf-fact";
        officeFact.innerHTML = "<dt>Office</dt><dd>" + FACT_HTML + "</dd>";
        var pos = null;
        for (var j = 0; j < list.children.length; j++) {
          var p = list.children[j].querySelector("dt");
          if (p && /^\s*Position\s*$/i.test(p.textContent || "")) pos = list.children[j];
        }
        if (pos && pos.nextSibling) list.insertBefore(officeFact, pos.nextSibling);
        else if (pos) list.appendChild(officeFact);
        else list.insertBefore(officeFact, list.firstChild);
      }
    }

    var root = document.querySelector("#pts-profile, .pf");
    if (!root) return;
    var acts = root.querySelector(".pf-actions");
    if (!acts) {
      acts = document.createElement("div");
      acts.className = "pf-actions";
      var hero = root.querySelector(".pf-hero") || root;
      var idb = hero.querySelector(".pf-id");
      if (idb && idb.nextSibling) hero.insertBefore(acts, idb.nextSibling);
      else hero.appendChild(acts);
    }
    var existing = acts.querySelector('a.pf-btn[href*="office="], a.pf-btn[href*="page=office"]');
    if (existing) {
      existing.href = HREF;
      reveal(existing);
      return;
    }
    var a = document.createElement("a");
    a.className = "pf-btn";
    a.href = HREF;
    a.innerHTML = '<i class="fa-solid fa-building-shield" aria-hidden="true"></i><span>View office</span>';
    acts.appendChild(a);
  }

  function run() {
    fillCard();
    patchBeta();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(run);
})();

/* ============================================================================
   USD-41 (hub1): Personnel hubs redesign + header search drop-down.
   Presentation only. Part A restyles the three Personnel hub pages
   (page=office, page=council, page=discharged) that the personnel-directory
   module above already builds: solid panel, solid tiles, balanced no-orphan
   grids. Every link, label, description and name is left exactly as built.
   Part B turns the header magnifier into an inline search bar (works in the
   New look and in Old PTS; without JS the link still opens the search page).
   Neither part touches the server markup, the theme, nav, .bbcode, .ocs-org
   or the class title styles.
   ============================================================================ */

/* ---------- Part A: Personnel hubs ---------------------------------------- */
(function () {
  "use strict";
  if (window.__ptsHubsV1) return;
  window.__ptsHubsV1 = true;

  var STYLE_ID = "pts-hubs-v1";

  var CSS = [
    /* Solid, opaque panel behind the whole hub (title, tabs, tiles). */
    "html.pts-beta .pd-hub {",
    "  position: relative;",
    "  margin: 0 0 1.25rem;",
    "  padding: 1.6rem 1.75rem 1.9rem;",
    "  background: var(--ui-bg-card);",
    "  border: 1px solid var(--ui-line);",
    "  border-radius: var(--ui-radius);",
    "  box-shadow: var(--ui-shadow), 0 0 0 1px var(--ui-line);",
    "}",
    "html.pts-beta main.results > .pd-hub > h1 {",
    "  margin: 0 0 0.45rem;",
    "  color: var(--ui-text-strong);",
    "  font-size: 1.85rem;",
    "  font-weight: 700;",
    "  line-height: 1.2;",
    "}",
    "html.pts-beta main.results > .pd-hub > h2 {",
    "  margin: 0 0 1.1rem;",
    "  color: var(--ui-text-muted);",
    "  font-size: 1.05rem;",
    "  font-weight: 500;",
    "  line-height: 1.45;",
    "}",
    "html.pts-beta main.results > .pd-hub > h2 a { color: var(--ui-accent); }",

    /* Section tabs: one size on all three hubs, solid pills. */
    "html.pts-beta .pd-hub .pd-switch {",
    "  gap: 0.5rem;",
    "  margin: 0 0 0.25rem;",
    "}",
    "html.pts-beta .pd-hub .pd-switch a {",
    "  gap: 0.45rem;",
    "  padding: 0.44rem 0.88rem;",
    "  font-size: 1.02rem;",
    "  background: var(--ui-bg-raised);",
    "  border-color: var(--ui-line-strong);",
    "}",
    "html.pts-beta .pd-hub .pd-switch a i { font-size: 1.05em; }",
    "html.pts-beta .pd-hub .pd-switch a:hover,",
    "html.pts-beta .pd-hub .pd-switch a:focus-visible {",
    "  border-color: var(--ui-accent);",
    "  background: var(--ui-bg-raised);",
    "}",
    "html.pts-beta .pd-hub .pd-switch a[aria-current=\"page\"] {",
    "  background: var(--ui-accent-dim);",
    "  border-color: var(--ui-accent);",
    "}",

    /* Section label with a hairline, like the Command page. */
    "html.pts-beta .pd-hub .pd-legend {",
    "  margin: 1.35rem 0 1.1rem;",
    "  padding: 0 0 0.6rem;",
    "  border-bottom: 1px solid var(--ui-line-strong);",
    "  font-size: 0.8rem;",
    "  font-weight: 650;",
    "  letter-spacing: 0.1em;",
    "}",
    "html.pts-beta .pd-hub .pd-index { margin: 0; }",

    /* Grid. Balanced lines are positioned by the module (2 x C tracks). */
    "html.pts-beta .pd-hub .pd-grid {",
    "  gap: 0.9rem;",
    "}",
    "html.pts-beta .pd-hub .pd-grid.pd-grid--bal {",
    "  display: grid;",
    "  grid-auto-rows: 1fr;",
    "  align-items: stretch;",
    "}",

    /* Tiles: solid, clearly bordered, consistent icon badge. */
    "html.pts-beta .pd-hub a.pd-card {",
    "  position: relative;",
    "  grid-template-columns: 2.75rem minmax(0, 1fr);",
    "  gap: 0 0.95rem;",
    "  align-content: center;",
    "  align-items: start;",
    "  min-height: 5.1rem;",
    "  padding: 1rem 2.5rem 1rem 1rem;",
    "  background: var(--ui-bg-raised);",
    "  border: 1px solid var(--ui-line-strong);",
    "  border-radius: var(--ui-radius);",
    "  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);",
    "  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;",
    "}",
    "html.pts-beta .pd-hub a.pd-card:hover,",
    "html.pts-beta .pd-hub a.pd-card:focus-visible {",
    "  background: var(--ui-bg-raised);",
    "  border-color: var(--ui-accent);",
    "  box-shadow: var(--ui-shadow);",
    "  transform: translateY(-2px);",
    "}",
    "html.pts-beta .pd-hub a.pd-card:focus-visible {",
    "  outline: 2px solid var(--ui-accent);",
    "  outline-offset: 2px;",
    "}",
    "html.pts-beta .pd-hub a.pd-card:active { transform: translateY(0); }",
    "html.pts-beta .pd-hub .pd-card-icon {",
    "  grid-row: 1 / span 3;",
    "  align-self: center;",
    "  width: 2.75rem;",
    "  height: 2.75rem;",
    "  border-radius: 0.65rem;",
    "  border: 1px solid var(--ui-accent-dim);",
    "  font-size: 1.1rem;",
    "}",
    "html.pts-beta .pd-hub .pd-card-kicker {",
    "  margin: 0 0 0.12rem;",
    "  font-size: 0.7rem;",
    "  letter-spacing: 0.09em;",
    "}",
    "html.pts-beta .pd-hub .pd-card-title {",
    "  font-size: 1rem;",
    "  font-weight: 650;",
    "  line-height: 1.3;",
    "}",
    "html.pts-beta .pd-hub .pd-card-blurb {",
    "  margin: 0.2rem 0 0;",
    "  font-size: 0.82rem;",
    "  line-height: 1.4;",
    "}",
    /* Chevron: purely decorative affordance. */
    "html.pts-beta .pd-hub a.pd-card::after {",
    "  content: \"\\f054\";",
    "  font-family: \"Font Awesome 6 Free\";",
    "  font-weight: 900;",
    "  position: absolute;",
    "  right: 1rem;",
    "  top: 50%;",
    "  margin-top: -0.4rem;",
    "  font-size: 0.8rem;",
    "  line-height: 1;",
    "  color: var(--ui-text-muted);",
    "  opacity: 0.75;",
    "  transition: transform 0.16s ease, color 0.16s ease, opacity 0.16s ease;",
    "}",
    "html.pts-beta .pd-hub a.pd-card:hover::after,",
    "html.pts-beta .pd-hub a.pd-card:focus-visible::after {",
    "  color: var(--ui-gold);",
    "  opacity: 1;",
    "  transform: translateX(2px);",
    "}",

    /* Branch Councils keep their big centered tiles, on the same solid look. */
    "html.pts-beta .pd-hub .pd-grid--councils a.pd-card {",
    "  display: flex;",
    "  flex-direction: column;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 0.9rem;",
    "  text-align: center;",
    "  min-height: 11rem;",
    "  padding: 1.5rem 1.15rem;",
    "}",
    "html.pts-beta .pd-hub .pd-grid--councils .pd-card-icon { grid-row: auto; align-self: center; margin: 0; }",
    "html.pts-beta .pd-hub .pd-grid--councils .pd-card-title { text-align: center; margin: 0; font-size: 1.1rem; }",
    "html.pts-beta .pd-hub .pd-grid--councils a.pd-card::after { display: none; }",
    "html.pts-beta .pd-hub .pd-grid--councils .pd-card-icon {",
    "  width: 4.5rem;",
    "  height: 4.5rem;",
    "  border: 1px solid var(--ui-line);",
    "}",

    "@media (max-width: 767.98px) {",
    "  html.pts-beta .pd-hub { padding: 1.15rem 1rem 1.35rem; }",
    "  html.pts-beta main.results > .pd-hub > h1 { font-size: 1.6rem; }",
    "  html.pts-beta .pd-hub .pd-switch a { font-size: 0.95rem; padding: 0.4rem 0.78rem; }",
    "  html.pts-beta .pd-hub .pd-grid { gap: 0.75rem; }",
    "}",
    "@media (max-width: 575.98px) {",
    "  html.pts-beta .pd-hub a.pd-card { min-height: 4.6rem; padding: 0.85rem 2.4rem 0.85rem 0.85rem; }",
    "  html.pts-beta .pd-hub .pd-grid--councils a.pd-card { min-height: 9rem; }",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  html.pts-beta .pd-hub a.pd-card,",
    "  html.pts-beta .pd-hub a.pd-card::after { transition: none; }",
    "  html.pts-beta .pd-hub a.pd-card:hover,",
    "  html.pts-beta .pd-hub a.pd-card:focus-visible { transform: none; }",
    "}"
  ].join("\n");

  /* Per-hub column rules. allowed: column counts that split the tile count
     with no lone tile; min: narrowest a tile may get (px). */
  var RULES = {
    office:     { allowed: [6, 4, 3, 2, 1], min: 240 },
    council:    { allowed: [4, 2, 1],       min: 190 },
    discharged: { allowed: [4, 3, 2, 1],    min: 260 }
  };

  /* Split n tiles into the fewest lines of at most c, as even as possible
     (7 in 4 -> 4+3; 7 in 3 -> 3+2+2; 12 in 6 -> 6+6). */
  function lineSizes(n, c) {
    var lines = Math.ceil(n / c);
    var base = Math.floor(n / lines);
    var extra = n % lines;
    var out = [];
    for (var i = 0; i < lines; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }

  function pickCols(rule, width, gap) {
    for (var i = 0; i < rule.allowed.length; i++) {
      var c = rule.allowed[i];
      var w = (width - gap * (c - 1)) / c;
      if (w >= rule.min) return c;
    }
    return 1;
  }

  function layout(grid, rule) {
    var cards = grid.children;
    var n = cards.length;
    if (!n) return;
    var gap = parseFloat(getComputedStyle(grid).columnGap) || 14;
    var width = grid.clientWidth;
    if (!width) return;
    var c = pickCols(rule, width, gap);
    var sizes = lineSizes(n, c);
    grid.style.gridTemplateColumns = "repeat(" + (2 * c) + ", minmax(0, 1fr))";
    var k = 0;
    for (var line = 0; line < sizes.length; line++) {
      var s = sizes[line];
      for (var j = 0; j < s; j++) {
        var el = cards[k++];
        el.style.gridRow = String(line + 1);
        /* A lone tile on a two-column row spans the full width. */
        if (s === 1 && c === 2) el.style.gridColumn = "1 / span 4";
        else el.style.gridColumn = (c - s + 1 + 2 * j) + " / span 2";
      }
    }
    grid.setAttribute("data-pd-cols", String(c));
    grid.setAttribute("data-pd-lines", sizes.join("+"));
  }

  function setup() {
    var index = document.querySelector(".pd-index");
    var grid = index && index.querySelector(".pd-grid");
    if (!grid || !grid.children.length) return false;
    if (index.getAttribute("data-pd-hub-ready")) return true;
    index.setAttribute("data-pd-hub-ready", "1");

    var kind = grid.classList.contains("pd-grid--councils") ? "council" :
      (index.classList.contains("pd-index--office") ? "office" : "discharged");

    if (!document.getElementById(STYLE_ID)) {
      var st = document.createElement("style");
      st.id = STYLE_ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    var panel = index.parentNode;
    if (panel && panel.classList) {
      panel.classList.add("pd-hub", "pd-hub--" + kind);
    }

    var rule = RULES[kind];
    grid.classList.add("pd-grid--bal");
    layout(grid, rule);
    var raf = 0;
    function again() {
      if (raf) return;
      raf = window.requestAnimationFrame(function () { raf = 0; layout(grid, rule); });
    }
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(again).observe(grid);
    } else {
      window.addEventListener("resize", again);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    return true;
  }

  function start() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    if (setup()) return;
    var tries = 0;
    var mo = new MutationObserver(function () {
      tries++;
      if (setup() || tries > 400) mo.disconnect();
    });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
    window.setTimeout(function () { mo.disconnect(); }, 15000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();


/* ---------- Part C: Action forms shell (ARF / GRF / FCF / PAF / DRF) -------- */
(function () {
  "use strict";
  if (window.__ptsActionFormsV1) return;
  window.__ptsActionFormsV1 = true;

  var CSS = [
    "/* Action forms (index.php?page=complaint&complaint=ARF|GRF|FCF|PAF|DRF).",
    "   This block is the Reinstate Request panel (.pd-shell, index.php?page=pardon)",
    "   copied verbatim and scoped to .af-formshell so the forms get exactly the",
    "   same opaque card panel, fields, alerts, radios/checkboxes and buttons.",
    "   Nothing else on the site matches .af-formshell. */",
    ".af-formshell {",
    "  margin: 0.15rem 0 1.5rem;",
    "  padding: 1.45rem 1.5rem 1.35rem;",
    "  background-color: var(--ui-bg-card, #2a2530);",
    "  background-image: none;",
    "  border: 1px solid var(--ui-line, rgba(255, 255, 255, 0.08));",
    "  border-radius: var(--ui-radius, 0.7rem);",
    "  box-shadow: var(--ui-shadow, 0 10px 28px rgba(0, 0, 0, 0.32));",
    "  color: var(--ui-text, #e8e0d6);",
    "}",
    "html.pts-beta .af-formshell {",
    "  background-color: var(--ui-bg-card);",
    "  border-color: var(--ui-line);",
    "  box-shadow: var(--ui-shadow), 0 0 0 1px var(--ui-line);",
    "  color: var(--ui-text);",
    "}",
    ".af-formshell > h1 {",
    "  margin: 0 0 0.9rem;",
    "  font-size: 1.65rem;",
    "  font-weight: 600;",
    "  letter-spacing: -0.02em;",
    "  line-height: 1.25;",
    "  color: inherit;",
    "}",
    "html.pts-beta .af-formshell > h1 {",
    "  color: var(--ui-text-strong);",
    "}",
    "",
    "/* Instruction / result alerts sit on the opaque panel, not a light Bootstrap slab. */",
    ".af-formshell > .alert {",
    "  margin: 0 0 1.25rem;",
    "  border-width: 1px;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  align-items: flex-start;",
    "  padding: 0.85rem 1rem;",
    "}",
    ".af-formshell > .alert p,",
    ".af-formshell > .alert span {",
    "  margin: 0;",
    "}",
    ".af-formshell > .alert.has-icon i {",
    "  margin-top: 0.2rem;",
    "  margin-right: 0.55rem;",
    "  color: inherit;",
    "  flex-shrink: 0;",
    "}",
    ".af-formshell > .alert-primary,",
    ".af-formshell > .alert.alert-primary.has-icon,",
    ".af-formshell > .alert.alert-primary {",
    "  color: #d5efe9;",
    "  background-color: rgba(90, 215, 191, 0.14);",
    "  border-color: rgba(90, 215, 191, 0.4);",
    "}",
    "html.pts-beta .af-formshell > .alert-primary,",
    "html.pts-beta .af-formshell > .alert.alert-primary.has-icon,",
    "html.pts-beta .af-formshell > .alert.alert-primary {",
    "  color: #d5efe9;",
    "  background-color: rgba(90, 215, 191, 0.14);",
    "  border-color: rgba(90, 215, 191, 0.4);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert-primary,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert.alert-primary.has-icon,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert.alert-primary {",
    "  color: #1b5c50;",
    "  background-color: rgba(90, 215, 191, 0.16);",
    "  border-color: rgba(27, 92, 80, 0.28);",
    "}",
    ".af-formshell > .alert-danger,",
    ".af-formshell > .alert.alert-danger.has-icon {",
    "  color: #f3c7c1;",
    "  background-color: rgba(201, 95, 81, 0.16);",
    "  border-color: rgba(201, 95, 81, 0.45);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert-danger,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert.alert-danger.has-icon {",
    "  color: #8a332c;",
    "  background-color: rgba(201, 95, 81, 0.12);",
    "  border-color: rgba(201, 95, 81, 0.4);",
    "}",
    ".af-formshell > .alert-success,",
    ".af-formshell > .alert.alert-success.has-icon {",
    "  color: #c8ebd8;",
    "  background-color: rgba(76, 191, 138, 0.16);",
    "  border-color: rgba(76, 191, 138, 0.45);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert-success,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert.alert-success.has-icon {",
    "  color: #1d6b48;",
    "  background-color: rgba(76, 191, 138, 0.12);",
    "  border-color: rgba(29, 107, 72, 0.35);",
    "}",
    ".af-formshell > .alert-warning,",
    ".af-formshell > .alert.alert-warning.has-icon {",
    "  color: #efe3b0;",
    "  background-color: rgba(206, 206, 83, 0.16);",
    "  border-color: rgba(206, 206, 83, 0.45);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert-warning,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell > .alert.alert-warning.has-icon {",
    "  color: #6b5d12;",
    "  background-color: rgba(206, 206, 83, 0.16);",
    "  border-color: rgba(107, 93, 18, 0.35);",
    "}",
    "",
    ".af-formshell .form-group {",
    "  margin: 0 0 1rem;",
    "}",
    ".af-formshell .form-label {",
    "  display: inline-block;",
    "  margin-bottom: 0.35rem;",
    "  font-size: 0.92rem;",
    "  font-weight: 500;",
    "  letter-spacing: 0.01rem;",
    "  color: inherit;",
    "  line-height: 1.4;",
    "}",
    "html.pts-beta .af-formshell .form-label {",
    "  color: var(--ui-text);",
    "}",
    "/* Helper text under a label (Discord ID, etc.). */",
    ".af-formshell .form-label + span,",
    ".af-formshell .form-group > span.form-text,",
    ".af-formshell .form-group > span.text-muted {",
    "  display: block;",
    "  margin: -0.15rem 0 0.45rem;",
    "  font-size: 0.82rem;",
    "  font-weight: 400;",
    "  line-height: 1.45;",
    "  color: var(--ui-text-muted, #b8aea2) !important;",
    "  opacity: 1;",
    "}",
    "html.pts-beta .af-formshell .form-label + span,",
    "html.pts-beta .af-formshell .form-group > span.form-text,",
    "html.pts-beta .af-formshell .form-group > span.text-muted {",
    "  color: var(--ui-text-muted) !important;",
    "}",
    "",
    "/* Beat main.css `input, select, textarea { box-shadow: ... !important }`. */",
    ".af-formshell .form-control,",
    ".af-formshell .form-select,",
    ".af-formshell input.form-control,",
    ".af-formshell select.form-select,",
    ".af-formshell textarea.form-control,",
    ".af-formshell input:not([type=\"radio\"]):not([type=\"checkbox\"]),",
    ".af-formshell select,",
    ".af-formshell textarea {",
    "  min-height: 2.65rem;",
    "  height: auto;",
    "  padding: 0.5rem 0.8rem;",
    "  font-size: 0.95rem;",
    "  line-height: 1.4;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.14));",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  background-image: none;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "  box-shadow: none !important;",
    "}",
    ".af-formshell textarea.form-control,",
    ".af-formshell textarea {",
    "  min-height: 7.5rem;",
    "  resize: vertical;",
    "}",
    ".af-formshell .form-control::placeholder,",
    ".af-formshell textarea.form-control::placeholder {",
    "  color: var(--ui-text-muted, #b8aea2);",
    "  opacity: 0.8;",
    "}",
    ".af-formshell .form-control:focus,",
    ".af-formshell .form-select:focus,",
    ".af-formshell textarea.form-control:focus,",
    ".af-formshell input:not([type=\"radio\"]):not([type=\"checkbox\"]):focus,",
    ".af-formshell select:focus,",
    ".af-formshell textarea:focus {",
    "  border-color: var(--ui-focus, #5ad7bf);",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22)) !important;",
    "  outline: 0;",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  color: var(--ui-text-strong, #fff8ef);",
    "}",
    "",
    "/* Account Creation Date: keep the calendar icon centered on the taller field. */",
    ".af-formshell .input-group-date {",
    "  position: relative;",
    "}",
    ".af-formshell .input-group-date > .form-control,",
    ".af-formshell .input-group-date > input {",
    "  padding-right: 2.5rem;",
    "}",
    ".af-formshell .input-group-date > label {",
    "  position: absolute;",
    "  top: 50%;",
    "  right: 0.85rem;",
    "  transform: translateY(-50%);",
    "  margin: 0;",
    "  padding: 0;",
    "  line-height: 1;",
    "  color: var(--ui-accent, #5ad7bf);",
    "  z-index: 1;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell .input-group-date > label {",
    "  color: var(--ui-accent, #1b5c50);",
    "}",
    "",
    ".af-formshell .form-text,",
    ".af-formshell p.form-text {",
    "  margin: 0.45rem 0 0;",
    "  font-size: 0.86rem;",
    "  line-height: 1.5;",
    "}",
    "",
    ".af-formshell hr {",
    "  margin: 1.35rem 0 1.25rem;",
    "  border: 0;",
    "  border-top: 1px solid var(--ui-line, rgba(255, 255, 255, 0.1));",
    "  opacity: 1;",
    "  background: none;",
    "  color: inherit;",
    "}",
    "",
    "/* Two-column field rows stay as fields, not boxed inner cards. */",
    ".af-formshell form > .row {",
    "  --bs-gutter-x: 1rem;",
    "  --bs-gutter-y: 0;",
    "  margin-left: calc(-0.5 * var(--bs-gutter-x));",
    "  margin-right: calc(-0.5 * var(--bs-gutter-x));",
    "  margin-bottom: 0;",
    "  align-items: flex-start;",
    "}",
    ".af-formshell form > .row > [class*=\"col-\"] {",
    "  padding-left: calc(var(--bs-gutter-x) * 0.5);",
    "  padding-right: calc(var(--bs-gutter-x) * 0.5);",
    "}",
    "",
    "/* Yes / No radios under the long rank question. */",
    ".af-formshell .form-check-inline {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  margin-top: 0.35rem;",
    "  margin-right: 1.15rem;",
    "  margin-bottom: 0;",
    "}",
    ".af-formshell .form-check-label {",
    "  color: inherit;",
    "  font-weight: 500;",
    "  cursor: pointer;",
    "}",
    ".af-formshell .form-check-input {",
    "  margin-top: 0;",
    "  border-color: var(--ui-line-strong, rgba(255, 255, 255, 0.25));",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  box-shadow: none;",
    "}",
    ".af-formshell input[type=\"radio\"],",
    ".af-formshell input[type=\"checkbox\"] {",
    "  width: 1.15rem;",
    "  height: 1.15rem;",
    "  min-height: 0;",
    "  padding: 0;",
    "  flex: 0 0 1.15rem;",
    "  margin: 0 0.5rem 0 0;",
    "  vertical-align: middle;",
    "}",
    ".af-formshell input[type=\"radio\"] { border-radius: 50%; }",
    ".af-formshell input[type=\"checkbox\"] { border-radius: 0.3rem; }",
    ".af-formshell .form-check-input:checked {",
    "  background-color: var(--ui-btn-bg, #5ad7bf);",
    "  border-color: var(--ui-btn-bg, #5ad7bf);",
    "}",
    ".af-formshell .form-check-input:focus {",
    "  border-color: var(--ui-focus, #5ad7bf);",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22));",
    "}",
    "",
    "/* Submit: same height/radius as the fields, auto width (not full-bleed). */",
    ".af-formshell form > .form-group:last-child {",
    "  margin: 1.15rem 0 0;",
    "}",
    ".af-formshell .btn,",
    ".af-formshell button.btn,",
    ".af-formshell button.btn-primary,",
    ".af-formshell button.btn-lg {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 0.4rem;",
    "  min-height: 2.75rem;",
    "  height: auto;",
    "  width: auto;",
    "  max-width: 100%;",
    "  padding: 0.6rem 1.2rem;",
    "  font-size: 0.95rem;",
    "  font-weight: 600;",
    "  line-height: 1.2;",
    "  letter-spacing: 0;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  border: 1px solid transparent;",
    "  box-shadow: none !important;",
    "  white-space: normal;",
    "  text-align: center;",
    "}",
    ".af-formshell button.btn-primary,",
    ".af-formshell .btn.btn-primary {",
    "  color: var(--ui-btn-text, #0a1f1b);",
    "  background-color: var(--ui-btn-bg, #5ad7bf);",
    "  background-image: none;",
    "  border-color: var(--ui-btn-bg, #5ad7bf);",
    "}",
    ".af-formshell button.btn-primary:hover,",
    ".af-formshell .btn.btn-primary:hover {",
    "  color: var(--ui-btn-text, #0a1f1b);",
    "  background-color: var(--ui-btn-hover, #7eecd6);",
    "  border-color: var(--ui-btn-hover, #7eecd6);",
    "  box-shadow: none !important;",
    "}",
    ".af-formshell button.btn-primary:focus,",
    ".af-formshell .btn.btn-primary:focus,",
    ".af-formshell button.btn-primary:focus-visible {",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22)) !important;",
    "}",
    ".af-formshell .btn i,",
    ".af-formshell button.btn i,",
    ".af-formshell .bil i {",
    "  margin-right: 0;",
    "  font-size: 0.95rem;",
    "}",
    "",
    "/* Tables, if a logged-in or result view is later wrapped in the same shell. */",
    ".af-formshell table {",
    "  width: 100%;",
    "  color: inherit;",
    "  border-color: var(--ui-line, rgba(255, 255, 255, 0.1));",
    "}",
    ".af-formshell table th,",
    ".af-formshell table td {",
    "  padding: 0.55rem 0.7rem;",
    "  vertical-align: middle;",
    "}",
    "",
    "@media (max-width: 575.98px) {",
    "  .af-formshell {",
    "    padding: 1.15rem 1.05rem 1.15rem;",
    "    margin-bottom: 1.15rem;",
    "  }",
    "  .af-formshell > h1 {",
    "    font-size: 1.45rem;",
    "  }",
    "}",
    "",
    "/* Warning alert body is a nested <div> of DB copy, not a <p>/<span>. */",
    ".af-formshell > .alert > div {",
    "  margin: 0;",
    "  flex: 1 1 auto;",
    "  min-width: 0;",
    "  color: inherit;",
    "}",
    ".af-formshell > .alert a {",
    "  color: inherit;",
    "  text-decoration: underline;",
    "  text-underline-offset: 0.12em;",
    "}",
    "",
    "/* Status line under the warning (\"If you've already submit a request...\"). */",
    ".af-formshell > p {",
    "  margin: 0 0 1.15rem;",
    "  font-size: 0.95rem;",
    "  line-height: 1.5;",
    "  color: inherit;",
    "}",
    ".af-formshell a,",
    ".af-formshell a.link-indigo {",
    "  color: var(--ui-accent, #5ad7bf);",
    "}",
    ".af-formshell a:hover,",
    ".af-formshell a.link-indigo:hover {",
    "  color: var(--ui-btn-hover, #7eecd6);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell a,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell a.link-indigo {",
    "  color: var(--ui-accent, #1b5c50);",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell a:hover {",
    "  color: var(--ui-btn-hover, #0f3f37);",
    "}",
    "",
    ".af-formshell p.form-text.text-danger {",
    "  color: #e8a39a !important;",
    "  opacity: 1;",
    "}",
    ".af-formshell p.form-text.text-warning {",
    "  color: #efe3b0 !important;",
    "  opacity: 1;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell p.form-text.text-danger {",
    "  color: #a33b33 !important;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell p.form-text.text-warning {",
    "  color: #6b5d12 !important;",
    "}",
    "",
    "/* Motto note is a <p> sibling of the two columns; keep it full width. */",
    ".af-formshell form .row > p.form-text,",
    ".af-formshell .row > p.form-text {",
    "  flex: 1 1 100%;",
    "  width: 100%;",
    "  max-width: 100%;",
    "  padding-left: calc(var(--bs-gutter-x, 1rem) * 0.5);",
    "  padding-right: calc(var(--bs-gutter-x, 1rem) * 0.5);",
    "}",
    "",
    "/* Unique Code is a readonly display field, not a disabled grey-out. */",
    ".af-formshell .form-control[readonly],",
    ".af-formshell input[readonly] {",
    "  opacity: 1;",
    "  cursor: default;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "}",
    "",
    "/* Discord agreement checkbox: don't use Bootstrap's 2em left pad, which",
    "   fights the explicit 1.15rem control size. */",
    ".af-formshell .form-check {",
    "  display: flex;",
    "  align-items: flex-start;",
    "  min-height: 0;",
    "  padding-left: 0;",
    "  margin-bottom: 0;",
    "}",
    ".af-formshell .form-check .form-check-input {",
    "  float: none;",
    "  margin-left: 0;",
    "  margin-top: 0.2rem;",
    "}",
    ".af-formshell .form-check-label {",
    "  line-height: 1.45;",
    "  font-weight: 500;",
    "}",
    "",
    "/* ---- Action forms (ARF / GRF / FCF / PAF / DRF): additions on top of the",
    "   Reinstate shell above. Presentation only. ---- */",
    ".af-formshell {",
    "  display: grid;",
    "  grid-template-columns: auto minmax(0, 1fr);",
    "  column-gap: 0.9rem;",
    "  align-items: center;",
    "  padding: 1.5rem 1.6rem 1.55rem;",
    "}",
    ".af-formshell > * {",
    "  grid-column: 1 / -1;",
    "  min-width: 0;",
    "}",
    "/* Header row: back arrow + \"Action form\" label and pill tabs. */",
    ".af-formshell > a.btn[href*=\"page=complaint\"] {",
    "  grid-column: 1;",
    "  grid-row: 1;",
    "  align-self: center;",
    "  width: 2.75rem;",
    "  height: 2.75rem;",
    "  min-height: 0;",
    "  margin: 0 !important;",
    "  padding: 0;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.18));",
    "}",
    ".af-formshell > a.btn[href*=\"page=complaint\"]:hover,",
    ".af-formshell > a.btn[href*=\"page=complaint\"]:focus-visible {",
    "  color: var(--ui-text-strong, #fff8ef);",
    "  border-color: var(--ui-accent, #5ad7bf);",
    "}",
    ".af-formshell > .af-switcher {",
    "  grid-column: 2;",
    "  grid-row: 1;",
    "  align-self: center;",
    "  margin: 0;",
    "  gap: 0.4rem 0.45rem;",
    "}",
    ".af-formshell > .af-switcher .af-switcher-label {",
    "  margin: 0 0 0.1rem;",
    "  font-size: 0.7rem;",
    "  letter-spacing: 0.12em;",
    "  color: var(--ui-gold, #e4b85c);",
    "}",
    "html.pts-beta .af-formshell .af-chip {",
    "  gap: 0.4rem;",
    "  padding: 0.38rem 0.85rem;",
    "  font-size: 0.86rem;",
    "  background: var(--ui-bg-raised);",
    "  border-color: var(--ui-line-strong);",
    "  color: var(--ui-text);",
    "}",
    "html.pts-beta .af-formshell .af-chip:hover,",
    "html.pts-beta .af-formshell .af-chip:focus-visible {",
    "  border-color: var(--ui-accent);",
    "  color: var(--ui-text-strong);",
    "}",
    "html.pts-beta .af-formshell .af-chip.is-current {",
    "  background: var(--ui-accent-dim);",
    "  border-color: var(--ui-accent);",
    "  color: var(--ui-text-strong);",
    "}",
    "html.pts-beta .af-formshell .af-chip-all { color: var(--ui-accent); font-weight: 600; }",
    "",
    "/* Title under a hairline. */",
    ".af-formshell > h1 {",
    "  margin: 1.1rem 0 1rem;",
    "  padding-top: 1.1rem;",
    "  border-top: 1px solid var(--ui-line, rgba(255, 255, 255, 0.12));",
    "}",
    ".af-formshell > h1 .text-muted {",
    "  color: var(--ui-text-muted, #b8aea2) !important;",
    "  font-weight: 500;",
    "}",
    ".af-formshell > .alert + .alert { margin-top: -0.55rem; }",
    "",
    "/* Helper copy that is red in the original stays red (a readable red). */",
    ".af-formshell form .text-danger,",
    ".af-formshell form .form-label + span.text-danger,",
    ".af-formshell form .form-group > span.text-danger {",
    "  color: #e8a39a !important;",
    "}",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell form .text-danger,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell form .form-label + span.text-danger,",
    "html.pts-beta[data-theme=\"dress-whites\"] .af-formshell form .form-group > span.text-danger {",
    "  color: #a33b33 !important;",
    "}",
    ".af-formshell form .form-label + span {",
    "  display: block;",
    "}",
    ".af-formshell form .form-label + span.text-muted {",
    "  display: inline-block;",
    "  margin-left: 0.35rem;",
    "}",
    "",
    "/* Required marker: same glyph, a little more present and aligned. */",
    ".af-formshell .form-label.req::after {",
    "  font-size: 0.55rem;",
    "  padding-left: 0.3rem;",
    "  vertical-align: 0.2em;",
    "}",
    "",
    "/* HPARF-style checkbox row. */",
    ".af-formshell form .form-check {",
    "  gap: 0.15rem;",
    "  padding: 0.85rem 1rem;",
    "  background: var(--ui-bg-raised, #221e28);",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.18));",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "}",
    ".af-formshell form .form-check:hover { border-color: var(--ui-accent, #5ad7bf); }",
    ".af-formshell form .form-check .form-check-input { margin-top: 0.15rem; }",
    ".af-formshell form .form-check .form-check-label { flex: 1 1 auto; cursor: pointer; }",
    "",
    "/* Spacing between fields; balanced pairs. */",
    ".af-formshell .form-group { margin: 0 0 1.15rem; }",
    ".af-formshell form > .row > .form-group { margin-bottom: 1.15rem; }",
    ".af-formshell textarea.form-control { line-height: 1.5; }",
    "",
    "/* Submit area. */",
    ".af-formshell form > .form-group:last-child {",
    "  margin: 1.5rem 0 0;",
    "  padding-top: 1.3rem;",
    "  border-top: 1px solid var(--ui-line, rgba(255, 255, 255, 0.12));",
    "}",
    ".af-formshell form > .form-group:last-child .btn { min-width: 11rem; }",
    "",
    "@media (max-width: 575.98px) {",
    "  .af-formshell { padding: 1.15rem 1rem 1.2rem; column-gap: 0.7rem; }",
    "  .af-formshell > a.btn[href*=\"page=complaint\"] { width: 2.5rem; height: 2.5rem; }",
    "  .af-formshell > h1 { font-size: 1.45rem; margin-top: 0.95rem; padding-top: 0.95rem; }",
    "  .af-formshell form > .form-group:last-child .btn { width: 100%; }",
    "}",
    ""
  ].join("\n");

  function start() {
    var form = document.querySelector("form#arf, form#grf, form#fcf, form#paf, form#drf");
    if (!form) return;
    var host = form.closest(".container-fluid") || form.parentNode;
    if (!host || !host.classList || host.classList.contains("af-formshell")) return;
    if (!document.getElementById("pts-af-formshell")) {
      var st = document.createElement("style");
      st.id = "pts-af-formshell";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    host.classList.add("af-formshell");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* ---------------------------------------------------------------------------
   Beta: Request Training page (index.php?page=training, nav: "Request L & W").
   Presentation + client-side flow only. The original form stays in the DOM
   and posts the same fields to the same action. Other pages that also use
   form#transfer (Transfer, Reinstate, Request FEAT X) are not touched.

   Official course names used on the cards (not invented; not used as POST
   values) come from the FEATs pages:
     L = "SNCO Leadership Course"  (index.php?page=feats&feat=L, h1)
     W = "WO Leadership Course"    (index.php?page=feats&feat=W, h1)
   The form options themselves remain "L" and "W".

   Opt-out ("Old PTS") never runs it.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  var COURSE_NAMES = {
    L: "SNCO Leadership Course",
    W: "WO Leadership Course"
  };

  var CSS = [
    ".rt-shell {",
    "  margin: 0.15rem 0 1.5rem;",
    "  padding: 1.45rem 1.5rem 1.35rem;",
    "  background-color: var(--ui-bg-card, #2a2530);",
    "  background-image: none;",
    "  border: 1px solid var(--ui-line, rgba(255, 255, 255, 0.08));",
    "  border-radius: var(--ui-radius, 0.7rem);",
    "  box-shadow: var(--ui-shadow, 0 10px 28px rgba(0, 0, 0, 0.32));",
    "  color: var(--ui-text, #e8e0d6);",
    "  position: relative;",
    "}",
    "html.pts-beta .rt-shell {",
    "  background-color: var(--ui-bg-card);",
    "  border-color: var(--ui-line);",
    "  box-shadow: var(--ui-shadow), 0 0 0 1px var(--ui-line);",
    "  color: var(--ui-text);",
    "}",
    ".rt-shell > h1 {",
    "  margin: 0 0 0.9rem;",
    "  font-size: 1.65rem;",
    "  font-weight: 600;",
    "  letter-spacing: -0.02em;",
    "  line-height: 1.25;",
    "  color: inherit;",
    "}",
    "html.pts-beta .rt-shell > h1 { color: var(--ui-text-strong); }",
    ".rt-shell > .alert {",
    "  margin: 0 0 1.25rem;",
    "  border-width: 1px;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  align-items: flex-start;",
    "  padding: 0.85rem 1rem;",
    "}",
    ".rt-shell > .alert p,",
    ".rt-shell > .alert span { margin: 0; }",
    ".rt-shell > .alert.has-icon i {",
    "  margin-top: 0.2rem;",
    "  margin-right: 0.55rem;",
    "  color: inherit;",
    "  flex-shrink: 0;",
    "}",
    ".rt-shell > .alert-info,",
    ".rt-shell > .alert.alert-info.has-icon,",
    ".rt-shell > .alert-primary,",
    ".rt-shell > .alert.alert-primary.has-icon {",
    "  color: #d5efe9;",
    "  background-color: rgba(90, 215, 191, 0.14);",
    "  border-color: rgba(90, 215, 191, 0.4);",
    "}",
    'html.pts-beta[data-theme="dress-whites"] .rt-shell > .alert-info,',
    'html.pts-beta[data-theme="dress-whites"] .rt-shell > .alert.alert-info.has-icon,',
    'html.pts-beta[data-theme="dress-whites"] .rt-shell > .alert-primary,',
    'html.pts-beta[data-theme="dress-whites"] .rt-shell > .alert.alert-primary.has-icon {',
    "  color: #1b5c50;",
    "  background-color: rgba(90, 215, 191, 0.16);",
    "  border-color: rgba(27, 92, 80, 0.28);",
    "}",
    ".rt-shell .form-group { margin: 0 0 1rem; }",
    ".rt-shell .form-label {",
    "  display: inline-block;",
    "  margin-bottom: 0.55rem;",
    "  font-size: 0.92rem;",
    "  font-weight: 500;",
    "  letter-spacing: 0.01rem;",
    "  color: inherit;",
    "  line-height: 1.4;",
    "}",
    "html.pts-beta .rt-shell .form-label { color: var(--ui-text); }",
    ".rt-shell .rt-courses {",
    "  display: grid;",
    "  grid-template-columns: 1fr 1fr;",
    "  gap: 0.9rem;",
    "  margin: 0 0 0.15rem;",
    "}",
    ".rt-shell .rt-course {",
    "  display: flex;",
    "  flex-direction: row;",
    "  align-items: center;",
    "  justify-content: flex-start;",
    "  gap: 0.75rem;",
    "  width: 100%;",
    "  min-height: 6.5rem;",
    "  margin: 0;",
    "  padding: 1.05rem 1.15rem;",
    "  text-align: left;",
    "  cursor: pointer;",
    "  appearance: none;",
    "  -webkit-appearance: none;",
    "  color: inherit;",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  background-image: none;",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.14));",
    "  border-radius: var(--ui-radius, 0.7rem);",
    "  box-shadow: none;",
    "  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;",
    "}",
    ".rt-shell .rt-course:hover {",
    "  border-color: var(--ui-focus, #5ad7bf);",
    "  transform: translateY(-1px);",
    "}",
    ".rt-shell .rt-course:focus,",
    ".rt-shell .rt-course:focus-visible {",
    "  outline: 0;",
    "  border-color: var(--ui-focus, #5ad7bf);",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22));",
    "}",
    ".rt-shell .rt-course.is-selected {",
    "  border-color: var(--ui-focus, #5ad7bf);",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22));",
    "  background-color: rgba(90, 215, 191, 0.08);",
    "}",
    'html.pts-beta[data-theme="dress-whites"] .rt-shell .rt-course.is-selected {',
    "  background-color: rgba(90, 215, 191, 0.12);",
    "}",
    ".rt-shell .rt-course-code {",
    "  font-size: 1.45rem;",
    "  font-weight: 700;",
    "  letter-spacing: 0.02em;",
    "  line-height: 1.1;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "}",
    ".rt-shell .rt-course-name {",
    "  font-size: 0.92rem;",
    "  font-weight: 500;",
    "  line-height: 1.3;",
    "  color: var(--ui-text, #e8e0d6);",
    "  min-width: 0;",
    "  flex: 1 1 auto;",
    "  overflow-wrap: normal;",
    "  hyphens: none;",
    "}",
    ".rt-shell .rt-course-code { flex: 0 0 auto; }",
    ".rt-shell .rt-sr-only,",
    ".rt-shell .rt-native-select,",
    ".rt-shell .rt-native-submit,",
    ".rt-shell .rt-native-wrap {",
    "  position: absolute !important;",
    "  width: 1px !important;",
    "  height: 1px !important;",
    "  padding: 0 !important;",
    "  margin: -1px !important;",
    "  overflow: hidden !important;",
    "  clip: rect(0, 0, 0, 0) !important;",
    "  clip-path: inset(50%) !important;",
    "  white-space: nowrap !important;",
    "  border: 0 !important;",
    "}",
    ".rt-shell form { position: relative; }",
    ".rt-shell .rt-actions { margin: 1.15rem 0 0; }",
    ".rt-shell .rt-request,",
    ".rt-shell button.rt-request {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 0.4rem;",
    "  min-height: 2.75rem;",
    "  height: auto;",
    "  width: auto;",
    "  max-width: 100%;",
    "  padding: 0.6rem 1.2rem;",
    "  font-size: 0.95rem;",
    "  font-weight: 600;",
    "  line-height: 1.2;",
    "  letter-spacing: 0;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  border: 1px solid transparent;",
    "  box-shadow: none !important;",
    "  color: var(--ui-btn-text, #0a1f1b);",
    "  background-color: var(--ui-btn-bg, #5ad7bf);",
    "  background-image: none;",
    "  border-color: var(--ui-btn-bg, #5ad7bf);",
    "  cursor: pointer;",
    "}",
    ".rt-shell .rt-request:hover:not(:disabled) {",
    "  color: var(--ui-btn-text, #0a1f1b);",
    "  background-color: var(--ui-btn-hover, #7eecd6);",
    "  border-color: var(--ui-btn-hover, #7eecd6);",
    "}",
    ".rt-shell .rt-request:focus,",
    ".rt-shell .rt-request:focus-visible {",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.22)) !important;",
    "  outline: 0;",
    "}",
    ".rt-shell .rt-request:disabled,",
    ".rt-shell .rt-request[aria-disabled='true'] {",
    "  opacity: 1;",
    "  cursor: not-allowed;",
    "  pointer-events: none;",
    "  color: var(--ui-text-muted, #b8aea2) !important;",
    "  background-color: var(--ui-bg-raised, #221e28) !important;",
    "  border-color: var(--ui-line-strong, rgba(255, 255, 255, 0.14)) !important;",
    "  filter: none;",
    "}",
    ".rt-confirm-backdrop {",
    "  position: fixed;",
    "  inset: 0;",
    "  z-index: 1080;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  padding: 1.25rem;",
    "  background: rgba(10, 8, 12, 0.62);",
    "}",
    ".rt-confirm-backdrop[hidden] { display: none !important; }",
    ".rt-confirm {",
    "  width: 100%;",
    "  max-width: 28rem;",
    "  padding: 1.35rem 1.4rem 1.25rem;",
    "  background-color: var(--ui-bg-card, #2a2530);",
    "  color: var(--ui-text, #e8e0d6);",
    "  border: 1px solid var(--ui-line, rgba(255, 255, 255, 0.08));",
    "  border-radius: var(--ui-radius, 0.7rem);",
    "  box-shadow: var(--ui-shadow, 0 16px 40px rgba(0, 0, 0, 0.45));",
    "}",
    "html.pts-beta .rt-confirm {",
    "  background-color: var(--ui-bg-card);",
    "  border-color: var(--ui-line);",
    "  color: var(--ui-text);",
    "}",
    ".rt-confirm h2 {",
    "  margin: 0 0 0.85rem;",
    "  font-size: 1.25rem;",
    "  font-weight: 600;",
    "  letter-spacing: -0.02em;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "}",
    ".rt-confirm-course {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 0.2rem;",
    "  margin: 0 0 1.2rem;",
    "  padding: 0.9rem 1rem;",
    "  background-color: var(--ui-bg-raised, #221e28);",
    "  border: 1px solid var(--ui-line, rgba(255, 255, 255, 0.08));",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "}",
    ".rt-confirm-course strong {",
    "  font-size: 1.35rem;",
    "  font-weight: 700;",
    "  line-height: 1.15;",
    "  color: var(--ui-text-strong, #fff8ef);",
    "}",
    ".rt-confirm-course span {",
    "  font-size: 0.95rem;",
    "  font-weight: 500;",
    "  color: var(--ui-text, #e8e0d6);",
    "}",
    ".rt-confirm-actions {",
    "  display: flex;",
    "  flex-wrap: wrap;",
    "  gap: 0.6rem;",
    "  justify-content: flex-end;",
    "}",
    ".rt-confirm-actions .btn {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  min-height: 2.75rem;",
    "  padding: 0.55rem 1.1rem;",
    "  font-size: 0.95rem;",
    "  font-weight: 600;",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  box-shadow: none !important;",
    "  cursor: pointer;",
    "}",
    ".rt-confirm-actions .rt-confirm-back {",
    "  color: var(--ui-text, #e8e0d6);",
    "  background: transparent;",
    "  background-image: none;",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.14));",
    "}",
    ".rt-confirm-actions .rt-confirm-go {",
    "  color: var(--ui-btn-text, #0a1f1b);",
    "  background-color: var(--ui-btn-bg, #5ad7bf);",
    "  background-image: none;",
    "  border: 1px solid var(--ui-btn-bg, #5ad7bf);",
    "}",
    ".rt-confirm-actions .rt-confirm-go:hover {",
    "  background-color: var(--ui-btn-hover, #7eecd6);",
    "  border-color: var(--ui-btn-hover, #7eecd6);",
    "}",
    'html.pts-beta[data-theme="dress-whites"] .rt-confirm-actions .rt-confirm-back {',
    "  color: var(--ui-text);",
    "}",
    ".rt-shell .rt-course-col,",
    ".rt-shell form > .row > .form-group.col-lg-6 {",
    "  flex: 1 1 100%;",
    "  width: 100%;",
    "  max-width: 100%;",
    "}",
    "@media (max-width: 575.98px) {",
    "  .rt-shell { padding: 1.15rem 1.05rem 1.15rem; margin-bottom: 1.15rem; }",
    "  .rt-shell > h1 { font-size: 1.45rem; }",
    "  .rt-shell .rt-courses { grid-template-columns: 1fr; }",
    "  .rt-shell .rt-course { min-height: 6.5rem; }",
    "  .rt-confirm-actions { flex-direction: column-reverse; }",
    "  .rt-confirm-actions .btn { width: 100%; }",
    "}"
  ].join("\n");

  function ensureStyles() {
    if (document.getElementById("rt-module-css")) return;
    var style = document.createElement("style");
    style.id = "rt-module-css";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function isTrainingForm(form) {
    if (!form || form.tagName !== "FORM") return false;
    var action = (form.getAttribute("action") || "").replace(/&amp;/g, "&");
    if (!/(?:[?&]|^page=|page=)training(?:&|$)/.test(action) &&
        action.indexOf("page=training") === -1) {
      return false;
    }
    return !!form.querySelector('select[name="course"]');
  }

  function findForm() {
    var forms = document.querySelectorAll("form#transfer, form[name='transfer']");
    for (var i = 0; i < forms.length; i++) {
      if (isTrainingForm(forms[i])) return forms[i];
    }
    return null;
  }

  function optionList(select) {
    var out = [];
    for (var i = 0; i < select.options.length; i++) {
      var opt = select.options[i];
      if (opt.disabled || !opt.value) continue;
      out.push({ value: opt.value, label: (opt.textContent || opt.value).trim() });
    }
    return out;
  }

  function displayName(value, label) {
    return COURSE_NAMES[value] || label || value;
  }

  function setNativeValue(select, value) {
    select.value = value;
    try {
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {}
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    if (document.querySelector(".rt-shell.rt-ready")) return;
    var form = findForm();
    if (!form) return;
    var select = form.querySelector('select[name="course"]');
    if (!select) return;
    var courses = optionList(select);
    if (!courses.length) return;

    var h1 = document.querySelector("main h1, .results > .container-fluid > h1, h1");
    var alertEl = null;
    if (h1 && h1.nextElementSibling && h1.nextElementSibling.classList.contains("alert")) {
      alertEl = h1.nextElementSibling;
    } else {
      alertEl = document.querySelector("main .alert, .results .alert");
    }

    ensureStyles();

    var shell = document.createElement("div");
    shell.className = "rt-shell rt-ready";
    var parent = (h1 && h1.parentNode) || form.parentNode;
    parent.insertBefore(shell, h1 || form);
    if (h1) shell.appendChild(h1);
    if (alertEl) shell.appendChild(alertEl);
    shell.appendChild(form);

    if (!select.id) select.id = "course";
    select.classList.add("rt-native-select");
    select.setAttribute("tabindex", "-1");
    select.setAttribute("aria-hidden", "true");

    var label = form.querySelector('label[for="course"], label.form-label');
    var group = (label && label.parentNode) || select.parentNode;
    if (group && group.classList) group.classList.add("rt-course-col");
    var cards = document.createElement("div");
    cards.className = "rt-courses";
    cards.setAttribute("role", "radiogroup");
    if (label) {
      if (!label.id) label.id = "rt-course-label";
      cards.setAttribute("aria-labelledby", label.id);
    }

    var requestBtn = document.createElement("button");
    requestBtn.type = "button";
    requestBtn.className = "btn btn-primary btn-lg rt-request";
    requestBtn.textContent = "Request";
    requestBtn.disabled = true;
    requestBtn.setAttribute("aria-disabled", "true");

    var cardBtns = [];

    function currentValue() {
      return select.value || "";
    }

    function syncCards() {
      var val = currentValue();
      var has = false;
      for (var i = 0; i < cardBtns.length; i++) {
        var on = cardBtns[i].getAttribute("data-course") === val && val !== "";
        cardBtns[i].classList.toggle("is-selected", on);
        cardBtns[i].setAttribute("aria-checked", on ? "true" : "false");
        if (on) has = true;
      }
      requestBtn.disabled = !has;
      requestBtn.setAttribute("aria-disabled", has ? "false" : "true");
    }

    function choose(value, focusCard) {
      setNativeValue(select, value);
      syncCards();
      if (focusCard) {
        for (var i = 0; i < cardBtns.length; i++) {
          if (cardBtns[i].getAttribute("data-course") === value) {
            cardBtns[i].focus();
            break;
          }
        }
      }
    }

    courses.forEach(function (c, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rt-course";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", "false");
      btn.setAttribute("data-course", c.value);
      btn.setAttribute("tabindex", idx === 0 ? "0" : "-1");
      var longName = displayName(c.value, c.label);
      var code = document.createElement("span");
      code.className = "rt-course-code";
      code.textContent = c.label;
      btn.appendChild(code);
      if (longName !== c.label) {
        btn.setAttribute("aria-label", c.label + ", " + longName);
        btn.appendChild(document.createTextNode(" "));
        var name = document.createElement("span");
        name.className = "rt-course-name";
        name.textContent = longName;
        btn.appendChild(name);
      } else {
        btn.setAttribute("aria-label", c.label);
      }
      btn.addEventListener("click", function () { choose(c.value, false); });
      btn.addEventListener("keydown", function (ev) {
        var key = ev.key;
        var next = null;
        if (key === "ArrowRight" || key === "ArrowDown") next = (idx + 1) % courses.length;
        else if (key === "ArrowLeft" || key === "ArrowUp") next = (idx - 1 + courses.length) % courses.length;
        else if (key === " " || key === "Enter") { ev.preventDefault(); choose(c.value, false); return; }
        if (next === null) return;
        ev.preventDefault();
        cardBtns[idx].setAttribute("tabindex", "-1");
        cardBtns[next].setAttribute("tabindex", "0");
        choose(courses[next].value, true);
      });
      cards.appendChild(btn);
      cardBtns.push(btn);
    });

    if (label && label.nextSibling) group.insertBefore(cards, label.nextSibling);
    else group.insertBefore(cards, select);
    /* Keep the native select in the form, visually hidden, after the cards. */

    var nativeBtn = form.querySelector('button[name="transfer_submit"], button.g-recaptcha[type="submit"]');
    var actions = (nativeBtn && nativeBtn.parentNode) || form;
    if (nativeBtn) {
      nativeBtn.classList.add("rt-native-submit");
      nativeBtn.setAttribute("tabindex", "-1");
      nativeBtn.setAttribute("aria-hidden", "true");
      actions.insertBefore(requestBtn, nativeBtn);
    } else {
      var wrap = document.createElement("div");
      wrap.className = "form-group rt-actions";
      wrap.appendChild(requestBtn);
      form.appendChild(wrap);
      actions = wrap;
    }
    actions.classList.add("rt-actions");

    /* Confirm dialog. Title reuses the page h1 "Request Training".
       Primary control reuses the live button label "Submit Training Request".
       "Back" dismisses without posting. */
    var backdrop = document.createElement("div");
    backdrop.className = "rt-confirm-backdrop";
    backdrop.hidden = true;
    backdrop.setAttribute("hidden", "");
    var dialog = document.createElement("div");
    dialog.className = "rt-confirm";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "rt-confirm-title");
    var dh = document.createElement("h2");
    dh.id = "rt-confirm-title";
    dh.textContent = (h1 && h1.textContent.trim()) || "Request Training";
    var summary = document.createElement("div");
    summary.className = "rt-confirm-course";
    var sumCode = document.createElement("strong");
    var sumName = document.createElement("span");
    summary.appendChild(sumCode);
    summary.appendChild(sumName);
    var acts = document.createElement("div");
    acts.className = "rt-confirm-actions";
    var backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "btn rt-confirm-back";
    backBtn.textContent = "Back";
    var goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.className = "btn btn-primary rt-confirm-go";
    goBtn.textContent = nativeBtn
      ? (nativeBtn.textContent || "").replace(/\s+/g, " ").trim()
      : "Submit Training Request";
    acts.appendChild(backBtn);
    acts.appendChild(goBtn);
    dialog.appendChild(dh);
    dialog.appendChild(summary);
    dialog.appendChild(acts);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    var lastFocus = null;

    function closeConfirm() {
      backdrop.hidden = true;
      backdrop.setAttribute("hidden", "");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function openConfirm() {
      var val = currentValue();
      if (!val) return;
      var labelText = val;
      for (var i = 0; i < courses.length; i++) {
        if (courses[i].value === val) { labelText = courses[i].label; break; }
      }
      sumCode.textContent = labelText;
      var longName = displayName(val, labelText);
      sumName.textContent = longName !== labelText ? longName : "";
      sumName.style.display = longName !== labelText ? "" : "none";
      lastFocus = document.activeElement;
      backdrop.hidden = false;
      backdrop.removeAttribute("hidden");
      goBtn.focus();
    }

    function postViaOriginalPath() {
      /* Match the live recaptcha callback: form.submit() after the token
         dance. Do not use requestSubmit(), which would also send
         transfer_submit (the live onSubmit path does not). */
      if (nativeBtn && window.grecaptcha && typeof window.grecaptcha.execute === "function") {
        try { nativeBtn.click(); return; } catch (e) {}
      }
      if (typeof window.onSubmit === "function" && window.grecaptcha) {
        try { window.onSubmit(""); return; } catch (e) {}
      }
      if (typeof form.submit === "function") form.submit();
    }

    requestBtn.addEventListener("click", function () {
      if (requestBtn.disabled) return;
      openConfirm();
    });
    backBtn.addEventListener("click", function () { closeConfirm(); });
    goBtn.addEventListener("click", function () {
      if (!currentValue()) { closeConfirm(); return; }
      closeConfirm();
      postViaOriginalPath();
    });
    backdrop.addEventListener("click", function (ev) {
      if (ev.target === backdrop) closeConfirm();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !backdrop.hidden) {
        ev.preventDefault();
        closeConfirm();
      }
    });

    /* Never auto-submit when a course is picked. */
    select.addEventListener("change", function (ev) {
      ev.stopPropagation();
      syncCards();
    });

    form.addEventListener("submit", function (ev) {
      /* Block a bare submit with no course, or a submit that skipped the
         confirm (the original button is only clicked from the confirm path). */
      if (!currentValue()) ev.preventDefault();
    });

    syncCards();
  }

  function run() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(run);
  if (document.documentElement.classList.contains("pts-beta")) run();
})();

/* ---------- Part B: header search drop-down -------------------------------- */
(function () {
  "use strict";
  if (window.__ptsHeaderSearchV1) return;
  window.__ptsHeaderSearchV1 = true;

  var MIN_SUGGEST = 3;   /* same as the Search Personnel page (suggestions start at 3) */
  var MIN_SUBMIT = 4;    /* the field's own hint: "at least 4 characters" */
  var DELAY = 250;
  var PLACEHOLDER = "Enter at least 4 characters of the Habbo name to search";

  var CSS = [
    ".pts-sbar {",
    "  position: fixed;",
    "  top: 68px;",
    "  left: 0;",
    "  right: 0;",
    "  z-index: 98;",
    "  box-sizing: border-box;",
    "  padding: 0.85rem 1rem 1rem;",
    "  background: var(--ui-bg-raised, #1d2026);",
    "  border-bottom: 1px solid var(--ui-line-strong, rgba(228, 184, 92, 0.3));",
    "  border-top: 2px solid var(--ui-gold, #e4b85c);",
    "  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.45);",
    "  color: var(--ui-text, #d6dde1);",
    "  transform: translateY(-115%);",
    "  opacity: 0;",
    "  visibility: hidden;",
    "  transition: transform 0.22s ease, opacity 0.18s ease, visibility 0s linear 0.22s;",
    "}",
    ".pts-sbar.is-open {",
    "  transform: translateY(0);",
    "  opacity: 1;",
    "  visibility: visible;",
    "  transition: transform 0.22s ease, opacity 0.18s ease, visibility 0s;",
    "}",
    ".pts-sbar-form {",
    "  display: flex;",
    "  flex-wrap: wrap;",
    "  align-items: flex-end;",
    "  gap: 0.35rem 0.75rem;",
    "  max-width: 54rem;",
    "  margin: 0 auto;",
    "}",
    ".pts-sbar-label {",
    "  flex: 0 0 100%;",
    "  margin: 0;",
    "  color: var(--ui-text-muted, #a9b3b8);",
    "  font-size: 0.82rem;",
    "  font-weight: 600;",
    "}",
    ".pts-sbar-field { position: relative; flex: 1 1 14rem; min-width: 0; }",
    ".pts-sbar-input {",
    "  display: block;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  height: 2.75rem;",
    "  padding: 0 0.85rem;",
    "  background: var(--ui-bg, #12141a);",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.22));",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  color: var(--ui-text-strong, #fff);",
    "  font: inherit;",
    "  font-size: 1rem;",
    "}",
    ".pts-sbar-input::placeholder { color: var(--ui-text-muted, #8d979c); opacity: 0.9; }",
    ".pts-sbar-input:focus {",
    "  outline: none;",
    "  border-color: var(--ui-accent, #5ad7bf);",
    "  box-shadow: 0 0 0 3px var(--ui-accent-dim, rgba(90, 215, 191, 0.25));",
    "}",
    ".pts-sbar .pts-sbar-go {",
    "  flex: 0 0 auto;",
    "  height: 2.75rem;",
    "  padding: 0 1.2rem;",
    "  margin: 0;",
    "  font-weight: 600;",
    "  white-space: nowrap;",
    "}",
    ".pts-sbar-list {",
    "  position: absolute;",
    "  left: 0;",
    "  right: 0;",
    "  top: calc(100% + 4px);",
    "  z-index: 2;",
    "  max-height: 15rem;",
    "  overflow-y: auto;",
    "  margin: 0;",
    "  padding: 0.25rem;",
    "  list-style: none;",
    "  background: var(--ui-bg-card, #262a31);",
    "  border: 1px solid var(--ui-line-strong, rgba(255, 255, 255, 0.22));",
    "  border-radius: var(--ui-radius-sm, 0.5rem);",
    "  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.45);",
    "}",
    ".pts-sbar-list[hidden] { display: none; }",
    ".pts-sbar-opt {",
    "  display: block;",
    "  padding: 0.5rem 0.65rem;",
    "  border-radius: 0.35rem;",
    "  color: var(--ui-text-strong, #fff);",
    "  cursor: pointer;",
    "  overflow: hidden;",
    "  text-overflow: ellipsis;",
    "  white-space: nowrap;",
    "}",
    ".pts-sbar-opt.is-active,",
    ".pts-sbar-opt:hover { background: var(--ui-accent-dim, rgba(90, 215, 191, 0.25)); }",
    ".pts-sbar-status {",
    "  flex: 0 0 100%;",
    "  min-height: 0;",
    "  margin: 0;",
    "  color: var(--ui-gold, #e4b85c);",
    "  font-size: 0.85rem;",
    "}",
    ".pts-sbar-status:empty { display: none; }",
    ".top-nav li.nav-icon.search a[aria-expanded=\"true\"] { color: var(--ui-accent, #5ad7bf); }",
    "@media (max-width: 767.98px) { .pts-sbar { top: 60px; padding: 0.75rem 0.75rem 0.9rem; } }",
    "@media (max-width: 480px) {",
    "  .pts-sbar .pts-sbar-go { flex: 1 1 100%; }",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  .pts-sbar, .pts-sbar.is-open { transition: none; }",
    "}"
  ].join("\n");

  var link, bar, form, input, sid, list, status, goBtn;
  var isOpen = false;
  var timer = 0, seq = 0, results = [], active = -1, lastQuery = "";

  function ensureStyle() {
    if (document.getElementById("pts-sbar-style")) return;
    var st = document.createElement("style");
    st.id = "pts-sbar-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function place() {
    var header = document.getElementById("header");
    var top = header ? Math.round(header.getBoundingClientRect().bottom) : 52;
    bar.style.top = Math.max(top, 0) + "px";
    /* Keep clear of the New look sidebar on wide screens. */
    var left = 0;
    var sb = document.querySelector(".sidebar-navbar");
    if (sb && document.documentElement.classList.contains("pts-beta") && window.innerWidth >= 768) {
      var r = sb.getBoundingClientRect();
      if (r.width > 0 && r.right > 0) left = Math.round(r.right);
    }
    bar.style.left = left + "px";
  }

  function build() {
    bar = document.createElement("div");
    bar.id = "pts-search-bar";
    bar.className = "pts-sbar";
    bar.setAttribute("role", "search");
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML =
      '<form class="pts-sbar-form" id="pts-sbar-form" name="getSoldier" action="index.php?page=sailor" method="get" autocomplete="off">' +
        '<label class="pts-sbar-label" for="pts-sbar-input">Username</label>' +
        '<div class="pts-sbar-field">' +
          '<input type="text" class="pts-sbar-input" id="pts-sbar-input" name="soldier_name" minlength="' + MIN_SUBMIT + '" required ' +
            'placeholder="' + PLACEHOLDER + '" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pts-sbar-list" autocomplete="off" autocapitalize="off" spellcheck="false" tabindex="-1">' +
          '<ul class="pts-sbar-list" id="pts-sbar-list" role="listbox" hidden></ul>' +
        '</div>' +
        '<input type="hidden" name="s_id" id="pts-sbar-sid">' +
        '<input type="hidden" name="page" value="sailor">' +
        '<button type="submit" class="btn btn-primary pts-sbar-go" tabindex="-1"><i class="fa-solid fa-search"></i> Search</button>' +
        '<p class="pts-sbar-status" role="status" aria-live="polite"></p>' +
      '</form>';
    document.body.appendChild(bar);
    form = bar.querySelector("form");
    input = bar.querySelector("#pts-sbar-input");
    sid = bar.querySelector("#pts-sbar-sid");
    list = bar.querySelector("#pts-sbar-list");
    status = bar.querySelector(".pts-sbar-status");
    goBtn = bar.querySelector(".pts-sbar-go");

    input.addEventListener("input", onInput);
    input.addEventListener("keydown", onKey);
    form.addEventListener("submit", onSubmit);
    list.addEventListener("mousedown", function (e) { e.preventDefault(); });
    list.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== list && !(t.getAttribute && t.getAttribute("data-i"))) t = t.parentNode;
      if (t && t !== list) choose(parseInt(t.getAttribute("data-i"), 10));
    });
  }

  function setTabbable(on) {
    var v = on ? "0" : "-1";
    input.setAttribute("tabindex", v);
    goBtn.setAttribute("tabindex", v);
  }

  function open() {
    if (isOpen) return;
    var scrim = document.getElementById("nav-scrim");
    if (scrim && document.body.classList.contains("show-nav")) scrim.click();
    place();
    isOpen = true;
    bar.classList.add("is-open");
    bar.setAttribute("aria-hidden", "false");
    link.setAttribute("aria-expanded", "true");
    setTabbable(true);
    window.setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
  }

  function close(returnFocus) {
    if (!isOpen) return;
    isOpen = false;
    hideList();
    setStatus("");
    bar.classList.remove("is-open");
    bar.setAttribute("aria-hidden", "true");
    link.setAttribute("aria-expanded", "false");
    setTabbable(false);
    if (returnFocus) { try { link.focus(); } catch (e) {} }
  }

  function setStatus(t) { status.textContent = t || ""; }

  function hideList() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function render(items) {
    list.innerHTML = "";
    var max = Math.min(items.length, 40);
    for (var i = 0; i < max; i++) {
      var li = document.createElement("li");
      li.className = "pts-sbar-opt";
      li.id = "pts-sbar-opt-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("data-i", String(i));
      li.textContent = items[i].label;
      list.appendChild(li);
    }
    if (max) {
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    } else {
      hideList();
    }
    active = -1;
  }

  function highlight(i) {
    var opts = list.children;
    if (!opts.length) return;
    if (i < 0) i = opts.length - 1;
    if (i >= opts.length) i = 0;
    if (active >= 0 && opts[active]) { opts[active].classList.remove("is-active"); opts[active].removeAttribute("aria-selected"); }
    active = i;
    opts[i].classList.add("is-active");
    opts[i].setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", opts[i].id);
    if (opts[i].scrollIntoView) opts[i].scrollIntoView({ block: "nearest" });
  }

  function lookup(q, cb, always) {
    var mine = always ? seq : ++seq;
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "search.php?status=all&term=" + encodeURIComponent(q), true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || (!always && mine !== seq)) return;
      var data = [], failed = false;
      if (xhr.status === 200) { try { data = JSON.parse(xhr.responseText); } catch (e) { failed = true; } }
      else failed = true;   /* 429 / 5xx / challenge page: not a real "no match" */
      if (!Array.isArray(data)) { data = []; failed = true; }
      cb(data, mine, failed);
    };
    xhr.send();
  }

  function onInput() {
    sid.value = "";
    setStatus("");
    var q = input.value.trim();
    window.clearTimeout(timer);
    seq++; results = []; hideList();   /* never leave stale suggestions clickable */
    if (q.length < MIN_SUGGEST) return;
    timer = window.setTimeout(function () {
      lastQuery = q;
      lookup(q, function (data, n, failed) {
        if (input.value.trim() !== q || failed) return;   /* suggestions fail silently */
        results = data;
        render(results);
      });
    }, DELAY);
  }

  function go(item) {
    sid.value = String(item.value);
    input.value = item.label;
    hideList();
    form.submit();   /* native submit: index.php?soldier_name=..&s_id=..&page=sailor */
  }

  function choose(i) {
    if (results[i]) go(results[i]);
  }

  function onKey(e) {
    var k = e.key;
    if (k === "ArrowDown") {
      if (!list.hidden) { e.preventDefault(); highlight(active + 1); }
      else if (results.length) { e.preventDefault(); render(results); highlight(0); }
    } else if (k === "ArrowUp") {
      if (!list.hidden) { e.preventDefault(); highlight(active - 1); }
    } else if (k === "Enter") {
      if (!list.hidden && active >= 0) { e.preventDefault(); choose(active); }
    } else if (k === "Escape") {
      if (!list.hidden) { e.preventDefault(); e.stopPropagation(); hideList(); }
    }
  }

  /* Lookup unavailable (non-200 or not JSON): old behavior, open the Search Personnel page with the typed term. */
  function fallback(q) {
    var base = link.getAttribute("href") || "index.php?page=sailor";
    window.location.href = base + (base.indexOf("?") < 0 ? "?" : "&") + "soldier_name=" + encodeURIComponent(q);
  }

  function onSubmit(e) {
    e.preventDefault();   /* native minlength validation already ran */
    var q = input.value.trim();
    if (q.length < MIN_SUBMIT) return;
    if (sid.value) { form.submit(); return; }
    window.clearTimeout(timer);
    setStatus("");
    lookup(q, function (data, n, failed) {
      if (failed) { fallback(q); return; }
      results = data;
      var lower = q.toLowerCase(), pick = null;
      for (var i = 0; i < data.length; i++) {
        if (String(data[i].label).toLowerCase() === lower) { pick = data[i]; break; }
      }
      if (!pick && data.length) pick = data[0];
      if (pick) go(pick);
      else setStatus("No matching personnel.");
    }, true);
  }

  function init() {
    link = document.querySelector(".top-nav li.nav-icon.search a");
    if (!link || link.getAttribute("data-pts-sbar")) return;
    link.setAttribute("data-pts-sbar", "1");
    ensureStyle();
    build();
    link.setAttribute("role", "button");
    link.setAttribute("aria-expanded", "false");
    link.setAttribute("aria-controls", "pts-search-bar");
    link.setAttribute("aria-haspopup", "true");
    setTabbable(false);

    link.addEventListener("click", function (e) {
      /* Plain left click only; ctrl/cmd/shift/alt/middle keep the real link. */
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (isOpen) close(false); else open();
    });
    link.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        if (isOpen) close(false); else open();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen) { e.preventDefault(); close(true); }
    });
    document.addEventListener("pointerdown", function (e) {
      if (!isOpen) return;
      if (bar.contains(e.target) || link.contains(e.target)) return;
      close(false);
    });
    window.addEventListener("resize", function () { if (isOpen) place(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();


/* ---------------------------------------------------------------------------
   Work Tracker: the profile + href is built by the server
   (includes/sailor/_sailor_info_blocks.php) using the same submit checks
   as work-tracker.php. This IIFE does not rewrite that href. If the
   add-records first step (a GET "Load Forms") still appears and the URL
   already has soldier / soldier_name, prefills it and auto-advances that
   GET once. No-param visits are unchanged. POST or other write forms are
   never submitted.
   --------------------------------------------------------------------------- */
(function () {
  "use strict";

  function qsParam(name, search) {
    var m = new RegExp("[?&]" + name + "=([^&#]*)", "i").exec(search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function isGetForm(form) {
    var method = String(form.getAttribute("method") || "get").toLowerCase();
    return method === "get" || method === "";
  }

  function isAddInitForm(form) {
    if (!form) return false;
    var tracker = form.querySelector("input[name='tracker']");
    var action = form.getAttribute("action") || "";
    if (tracker && String(tracker.value || "").toLowerCase() === "add_records") return true;
    return /[?&]tracker=add_records/i.test(action);
  }

  function prefillAddRecords() {
    if (qsParam("tracker", location.search).toLowerCase() !== "add_records") return;
    var soldierId = qsParam("soldier", location.search);
    var soldierName = qsParam("soldier_name", location.search);
    if (!soldierId && !soldierName) return;

    var forms = document.querySelectorAll("form#load_forms, form[name='load_forms']");
    var form = null;
    for (var i = 0; i < forms.length; i++) {
      if (isAddInitForm(forms[i]) && isGetForm(forms[i])) { form = forms[i]; break; }
    }
    if (!form) return;

    var nameInput = form.querySelector("#soldier-autocomplete, input[name='soldier_name']");
    var idInput = form.querySelector("input[name='soldier']");
    if (soldierName && nameInput && !nameInput.value) nameInput.value = soldierName;
    if (soldierId && idInput && !idInput.value) idInput.value = soldierId;

    /* Auto-advance only the GET name step, and only once per soldier, so a
       PHP page that still shows this form cannot loop. Never submit without
       an id, and never submit if the guard cannot be stored. */
    if (!soldierId || !idInput || !idInput.value) return;
    var guardKey = "pts-add-prefill";
    var guardVal = String(soldierId);
    var canGuard = false;
    try {
      if (sessionStorage.getItem(guardKey) === guardVal) return;
      sessionStorage.setItem(guardKey, guardVal);
      canGuard = true;
    } catch (e) {}
    if (!canGuard) return;
    if (typeof form.requestSubmit === "function") form.requestSubmit();
    else form.submit();
  }

  function init() {
    try { prefillAddRecords(); } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* === pts-hnco1: unclip HNCO flags on office member cards === */
/* New-look office badges set overflow:hidden (cleanup.css, .pd-ready .id-badge)
   so the rounded radius clips children. The HNCO pill (.id-flag) is
   position:absolute; top:-1.8rem, so its top hangs over the card edge and
   gets cut off. Restore overflow:visible only on badges that carry a flag.
   Look, position, and typography of the pill are unchanged. */
(function () {
  "use strict";
  var ID = "pts-hnco1-flags";
  if (document.getElementById(ID)) return;
  var s = document.createElement("style");
  s.id = ID;
  s.textContent = [
    "html.pts-beta .pd-ready .id-badge:has(.id-flag) {",
    "  overflow: visible;",
    "}"
  ].join("\n");
  (document.head || document.documentElement).appendChild(s);
})();
/* === end pts-hnco1 === */

/* === pts-brico1-logo: sidebar logo goes to PTS home, not site root === */
/* nav.php leaves href="/" on .main_nav .nav_logo > a, which on
   www.habbousdf.com/pts leaves PTS and opens the main habbousdf.com site.
   Point it at index.php (relative) so both hosts stay on PTS home.
   nav.php is not edited. Idempotent. */
(function () {
  "use strict";
  function fixLogo() {
    var a = document.querySelector(".main_nav .nav_logo > a");
    if (!a) return;
    a.setAttribute("href", "index.php");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fixLogo);
  else fixLogo();
})();
/* === end pts-brico1-logo === */

/* === pts-brico1-founder: Sycron (s_id=1) "Founder of USDF" milestone === */
/* Only on index.php?page=sailor&s_id=1, matched by the s_id query param
   (not by display name). Adds a gold .pf-trophy row on the new-look
   Milestones card, same look as the longest-serving rows, with the
   DE61K Habbo badge at 40px and image-rendering:pixelated.
   Text is exactly "Founder of USDF". Sits above any longest-serving
   rows and coexists with them. Styles are injected here so the row
   still appears if the longest-serving fetch never runs. */
(function () {
  "use strict";
  var ICON = "https://cdn.habboassets.com/images.habbo.com/c_images/album1584/DE61K.gif";
  var STYLE_ID = "pts-brico1-founder-style";

  function isFounderProfile() {
    var q = location.search || "";
    if (!/(?:^|[?&])page=sailor(?:&|$)/i.test(q)) return false;
    var m = /(?:^|[?&])s_id=([^&]*)/i.exec(q);
    if (!m) return false;
    var id = m[1];
    try { id = decodeURIComponent(id); } catch (e) {}
    return String(id) === "1";
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "html.pts-beta .pf-trophies { list-style: none; margin: -0.35rem 0 0; padding: 0 1.1rem 1rem; display: flex; flex-direction: column; gap: 0.4rem; }",
      "html.pts-beta .pf-trophy { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem 0.75rem 0.5rem 0.5rem; border-radius: var(--ui-radius-sm); border: 1px solid var(--ui-line-strong); background: var(--ui-gold-dim); color: var(--ui-text-strong); font-size: 0.82rem; line-height: 1.35; }",
      "html.pts-beta .pf-trophy i { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 1.7rem; height: 1.7rem; border-radius: 50%; font-size: 0.78rem; background: var(--ui-gold); color: var(--ui-btn-text); }",
      "html.pts-beta .pf-trophy strong { font-weight: 700; }",
      "html.pts-beta .pf-trophy .pf-trophy-ico { flex: 0 0 auto; width: 40px; height: 40px; image-rendering: pixelated !important; margin: -0.3rem 0; }",
      "@media (max-width: 767.98px) { html.pts-beta .pf-trophies { padding-left: 0.9rem; padding-right: 0.9rem; } }"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function addFounder(ms) {
    if (!ms || ms.querySelector(".pf-trophy-founder")) return false;
    ensureStyles();
    var ul = ms.querySelector("ul.pf-trophies");
    if (!ul) {
      ul = document.createElement("ul");
      ul.className = "pf-trophies";
      var chips = ms.querySelector(".pf-chips");
      if (chips && chips.nextSibling) ms.insertBefore(ul, chips.nextSibling);
      else if (chips) ms.appendChild(ul);
      else ms.appendChild(ul);
    }
    var li = document.createElement("li");
    li.className = "pf-trophy pf-trophy-founder";
    li.innerHTML = '<img class="pf-trophy-ico" src="' + ICON + '" width="40" height="40" alt="" aria-hidden="true" style="image-rendering:pixelated"><span>Founder of USDF</span>';
    ul.insertBefore(li, ul.firstChild);
    return true;
  }

  function scan() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    var cards = document.querySelectorAll(".pf-miles");
    for (var i = 0; i < cards.length; i++) addFounder(cards[i]);
  }

  function init() {
    if (!isFounderProfile()) return;
    scan();
    var obs = new MutationObserver(function () { scan(); });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
/* === end pts-brico1-founder === */

/* === pts-ret1: Watch4Me (s_id=2765) and TekD. (s_id=369) Status = Retired === */
/* OSD/Command cards set Status from osd.php:
     reserve_status "L" -> On Leave, else reserve_status;
     if rankName contains "Retired" -> Retired;
     otherwise Active Duty.
   Sycron (s_id=1) already shows Retired because his rankName is
   "RET - President & Founder (Retired)". Watch4Me and TekD. have
   rankName "RET - Military Advisory Council (MAC)", so the server
   leaves them on Active Duty. This patch changes only the Status
   label (and the beta grey status dot) on their id-badges, to match
   Sycron. Rank names, pay grade, and every other person (including
   Controllable, also RET/ADV) are left alone. Idempotent. */
(function () {
  "use strict";
  var IDS = { "2765": 1, "369": 1 };
  var LABEL = "Retired";

  function cardSid(card) {
    var a = card.querySelector('a[href*="s_id="]');
    if (!a) return "";
    var m = /[?&]s_id=(\d+)/i.exec(a.getAttribute("href") || "");
    return m ? m[1] : "";
  }

  function applyCard(card) {
    if (!IDS[cardSid(card)]) return false;
    var spans = card.querySelectorAll(".id-abbrev > span");
    var changed = false;
    for (var i = 0; i < spans.length; i++) {
      var lab = ((spans[i].querySelector("h6") || {}).textContent || "");
      if (!/^\s*status/i.test(lab)) continue;
      var val = spans[i].querySelector("strong");
      if (!val) continue;
      if (String(val.textContent).trim() !== LABEL) {
        val.textContent = LABEL;
        changed = true;
      }
      if (!spans[i].classList.contains("osd-status")) {
        spans[i].classList.add("osd-status");
        changed = true;
      }
      if (spans[i].classList.contains("osd-status--active") ||
          spans[i].classList.contains("osd-status--leave") ||
          !spans[i].classList.contains("osd-status--retired")) {
        spans[i].classList.remove("osd-status--active", "osd-status--leave");
        spans[i].classList.add("osd-status--retired");
        changed = true;
      }
    }
    return changed;
  }

  function scan() {
    var cards = document.querySelectorAll(".id-badge");
    for (var i = 0; i < cards.length; i++) applyCard(cards[i]);
  }

  function init() {
    scan();
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
/* === end pts-ret1 === */

/* === pts-hist1: Administration / personnel log row colors =================
   Bootstrap table-success / danger / info / warning / adjustment fills are
   solid pastels with black text, and Retired / Discharge / Honorable
   Discharge all share table-success. Restyle those profile log tables:
   dark readable rows, a left accent bar + faint tint, and a TYPE pill.
   The Promotions (rank history) list uses the same kinds and pill style.
   ======================================================================== */
(function () {
  "use strict";

  var STYLE_ID = "pts-hist1-log";

  function kindFromLabel(type, className) {
    var t = String(type || "");
    if (/\bawol\b/i.test(t)) return "awol";
    if (/never\s*rehire/i.test(t)) return "never";
    if (/dishonou?rable/i.test(t)) return "dd";
    if (/executive/i.test(t) && /discharg/i.test(t)) return "exec";
    if (/honou?rable/i.test(t) && /discharg/i.test(t)) return "good";
    if (/\bretir(?:ed|ement)\b/i.test(t)) return "retire";
    if (/\badjust/i.test(t)) return "adjust";
    if (/demot/i.test(t)) return "demote";
    if (/promot/i.test(t)) return "up";
    if (/discharg|revok|strip/i.test(t)) return "down";
    var c = " " + (className || "") + " ";
    if (c.indexOf(" table-warning ") >= 0) return "demote";
    if (c.indexOf(" table-adjustment ") >= 0) return "adjust";
    if (c.indexOf(" table-neverrehire ") >= 0) return "never";
    if (c.indexOf(" table-info ") >= 0) return "awol";
    if (c.indexOf(" table-danger ") >= 0) return "dd";
    if (c.indexOf(" table-success ") >= 0) return "good";
    return "other";
  }

  function iconFor(kind) {
    return {
      up: "fa-solid fa-angles-up",
      demote: "fa-solid fa-angles-down",
      adjust: "fa-solid fa-arrow-right-arrow-left",
      retire: "fa-solid fa-star",
      good: "fa-solid fa-circle-check",
      down: "fa-solid fa-right-from-bracket",
      dd: "fa-solid fa-ban",
      exec: "fa-solid fa-gavel",
      awol: "fa-solid fa-user-clock",
      never: "fa-solid fa-ban"
    }[kind] || "";
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = [
      /* Tokens: dark theme defaults, then Dress Whites overrides. */
      "#logData table.table tbody tr.pts-log-row,",
      "section.page-sailor #logData table.table tbody tr.pts-log-row {",
      "  --bs-table-bg: transparent;",
      "  --bs-table-accent-bg: transparent;",
      "  --bs-table-striped-bg: transparent;",
      "  --bs-table-hover-bg: rgba(255,255,255,.04);",
      "  --bs-table-striped-color: var(--ui-text, #e8e0d6);",
      "  --bs-table-hover-color: var(--ui-text-strong, #fff8ef);",
      "  --bs-table-color: var(--ui-text, #e8e0d6);",
      "  --bs-table-active-bg: transparent;",
      "  --bs-table-active-color: var(--ui-text-strong, #fff8ef);",
      "  color: var(--ui-text, #e8e0d6) !important;",
      "  background-color: var(--pts-log-tint, transparent) !important;",
      "  background-image: none !important;",
      "  box-shadow: inset 4px 0 0 var(--pts-log-bar, transparent);",
      "}",
      "#logData table.table tbody tr.pts-log-row > td,",
      "section.page-sailor #logData table.table tbody tr.pts-log-row > * {",
      "  color: inherit !important;",
      "  background-color: transparent !important;",
      "  border-color: var(--ui-line, rgba(228,184,92,.16)) !important;",
      "}",
      "#logData table.table tbody tr.pts-log-row a {",
      "  color: var(--ui-accent, #5ad7bf) !important;",
      "}",
      /* Promotion: no bar, no tint — only a subtle pill. */
      "tr.pts-log-row.pts-log--up { --pts-log-bar: transparent; --pts-log-tint: transparent; --pts-log-text: #8ee8d6; --pts-log-border: rgba(90,215,191,.4); }",
      "tr.pts-log-row.pts-log--demote { --pts-log-bar: #f0a13a; --pts-log-tint: rgba(240,161,58,.16); --pts-log-text: #ffc36a; --pts-log-border: rgba(240,161,58,.5); }",
      "tr.pts-log-row.pts-log--adjust { --pts-log-bar: #8b7cf5; --pts-log-tint: rgba(139,124,245,.16); --pts-log-text: #c9b8ff; --pts-log-border: rgba(139,124,245,.5); }",
      "tr.pts-log-row.pts-log--retire { --pts-log-bar: #9ccf63; --pts-log-tint: rgba(156,207,99,.14); --pts-log-text: #c6e6a0; --pts-log-border: rgba(156,207,99,.5); }",
      "tr.pts-log-row.pts-log--good { --pts-log-bar: #3dd68c; --pts-log-tint: rgba(61,214,140,.14); --pts-log-text: #8cf0b8; --pts-log-border: rgba(61,214,140,.5); }",
      "tr.pts-log-row.pts-log--down { --pts-log-bar: #e0786a; --pts-log-tint: rgba(224,120,106,.16); --pts-log-text: #f0a093; --pts-log-border: rgba(224,120,106,.5); }",
      "tr.pts-log-row.pts-log--dd,",
      "tr.pts-log-row.pts-log--exec { --pts-log-bar: #e4453a; --pts-log-tint: rgba(228,69,58,.2); --pts-log-text: #ff8b80; --pts-log-border: rgba(228,69,58,.6); box-shadow: inset 5px 0 0 #e4453a; }",
      "tr.pts-log-row.pts-log--awol { --pts-log-bar: #3b82f6; --pts-log-tint: rgba(59,130,246,.16); --pts-log-text: #8bb8ff; --pts-log-border: rgba(59,130,246,.5); }",
      "tr.pts-log-row.pts-log--never { --pts-log-bar: #c4473c; --pts-log-tint: rgba(196,71,60,.2); --pts-log-text: #ff8b80; --pts-log-border: rgba(196,71,60,.6); box-shadow: inset 5px 0 0 #c4473c; }",
      "tr.pts-log-row.pts-log--other { --pts-log-bar: transparent; --pts-log-tint: transparent; --pts-log-text: var(--ui-text-muted, #b8aea2); --pts-log-border: var(--ui-line, rgba(228,184,92,.16)); }",
      ".pts-log-pill {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.35rem;",
      "  max-width: 100%;",
      "  padding: 0.18rem 0.6rem;",
      "  border-radius: 999px;",
      "  font-size: 0.72rem;",
      "  font-weight: 700;",
      "  letter-spacing: 0.02em;",
      "  line-height: 1.35;",
      "  white-space: nowrap;",
      "  color: var(--pts-log-text);",
      "  background: var(--pts-log-tint);",
      "  border: 1px solid var(--pts-log-border);",
      "}",
      ".pts-log-pill i { font-size: 0.78em; opacity: 0.95; }",
      /* Rank-history (Promotions tab) pills: same bubble treatment. */
      "html.pts-beta .pf-type {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 0.3rem;",
      "  vertical-align: 0.12em;",
      "  padding: 0.14rem 0.55rem;",
      "  border-radius: 999px;",
      "  font-size: 0.68rem;",
      "}",
      "html.pts-beta .pf-type i { font-size: 0.78em; }",
      "html.pts-beta .pf-type--demote { color: #ffc36a; border-color: rgba(240,161,58,.55); background: rgba(240,161,58,.18); }",
      "html.pts-beta .pf-type--retire { color: #c6e6a0; border-color: rgba(156,207,99,.5); background: rgba(156,207,99,.16); }",
      "html.pts-beta .pf-type--exec,",
      "html.pts-beta .pf-type--never { color: #ff8b80; border-color: rgba(228,69,58,.6); background: rgba(228,69,58,.2); }",
      "html.pts-beta .pf-tl--retire .pf-tl-dot { border-color: #9ccf63; background: #9ccf63; box-shadow: 0 0 0 4px rgba(156,207,99,.18); }",
      "html.pts-beta .pf-tl--exec .pf-tl-dot,",
      "html.pts-beta .pf-tl--never .pf-tl-dot { border-color: #e4453a; background: #e4453a; box-shadow: 0 0 0 4px rgba(228,69,58,.2); }",
      /* Dress Whites: darker inks, still a faint tint + strong bar. */
      "html.pts-beta[data-theme=\"dress-whites\"] #logData table.table tbody tr.pts-log-row {",
      "  --bs-table-hover-bg: rgba(20,16,12,.04);",
      "  color: var(--ui-text) !important;",
      "}",
      "html.pts-beta[data-theme=\"dress-whites\"] #logData table.table tbody tr.pts-log-row a { color: var(--ui-accent) !important; }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--up { --pts-log-text: #0e7f6d; --pts-log-border: rgba(14,127,109,.4); --pts-log-tint: rgba(14,127,109,.08); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--demote { --pts-log-bar: #b45309; --pts-log-tint: rgba(180,83,9,.14); --pts-log-text: #9a4a08; --pts-log-border: rgba(180,83,9,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--adjust { --pts-log-bar: #5b21b6; --pts-log-tint: rgba(91,33,182,.12); --pts-log-text: #4c1d95; --pts-log-border: rgba(91,33,182,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--retire { --pts-log-bar: #4f7a1e; --pts-log-tint: rgba(79,122,30,.14); --pts-log-text: #3d5f16; --pts-log-border: rgba(79,122,30,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--good { --pts-log-bar: #15803d; --pts-log-tint: rgba(21,128,61,.14); --pts-log-text: #0e6239; --pts-log-border: rgba(21,128,61,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--down { --pts-log-bar: #b44438; --pts-log-tint: rgba(180,68,56,.14); --pts-log-text: #8f2f26; --pts-log-border: rgba(180,68,56,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--dd,",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--exec { --pts-log-bar: #9b1612; --pts-log-tint: rgba(155,22,18,.16); --pts-log-text: #9b1612; --pts-log-border: rgba(155,22,18,.45); box-shadow: inset 5px 0 0 #9b1612; }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--awol { --pts-log-bar: #1d4ed8; --pts-log-tint: rgba(29,78,216,.12); --pts-log-text: #1e3a8a; --pts-log-border: rgba(29,78,216,.4); }",
      "html.pts-beta[data-theme=\"dress-whites\"] tr.pts-log-row.pts-log--never { --pts-log-bar: #7f1d1d; --pts-log-tint: rgba(127,29,29,.16); --pts-log-text: #7f1d1d; --pts-log-border: rgba(127,29,29,.45); box-shadow: inset 5px 0 0 #7f1d1d; }",
      "html.pts-beta[data-theme=\"dress-whites\"] .pf-type--demote { color: #9a4a08; border-color: rgba(180,83,9,.4); background: rgba(180,83,9,.14); }",
      "html.pts-beta[data-theme=\"dress-whites\"] .pf-type--retire { color: #3d5f16; border-color: rgba(79,122,30,.4); background: rgba(79,122,30,.14); }",
      "html.pts-beta[data-theme=\"dress-whites\"] .pf-type--exec,",
      "html.pts-beta[data-theme=\"dress-whites\"] .pf-type--never { color: #9b1612; border-color: rgba(155,22,18,.45); background: rgba(155,22,18,.14); }"
    ].join("\n");
    document.head.appendChild(s);
  }

  function isRankLogTable(table) {
    var ths = table.querySelectorAll("thead th");
    if (!ths.length) return false;
    var labels = [];
    for (var i = 0; i < ths.length; i++) {
      labels.push(String(ths[i].textContent || "").replace(/\s+/g, " ").trim().toLowerCase());
    }
    return labels.indexOf("type") >= 0 &&
      (labels.indexOf("former rank") >= 0 || labels.indexOf("new rank") >= 0);
  }

  function decorateTable(table) {
    if (!isRankLogTable(table)) return;
    var rows = table.querySelectorAll("tbody tr");
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      if (tr.querySelector(".pts-log-pill")) continue;
      var tds = tr.querySelectorAll("td");
      if (tds.length < 2) continue;
      var typeCell = tds[1];
      var label = String(typeCell.textContent || "").replace(/\s+/g, " ").trim();
      var kind = kindFromLabel(label, tr.className);
      tr.classList.add("pts-log-row", "pts-log--" + kind);
      if (!label) continue;
      var ic = iconFor(kind);
      var pill = document.createElement("span");
      pill.className = "pts-log-pill pts-log-pill--" + kind;
      if (ic) {
        var icon = document.createElement("i");
        icon.className = ic;
        icon.setAttribute("aria-hidden", "true");
        pill.appendChild(icon);
        pill.appendChild(document.createTextNode(" " + label));
      } else {
        pill.textContent = label;
      }
      typeCell.textContent = "";
      typeCell.appendChild(pill);
    }
  }

  function scan(root) {
    ensureStyles();
    var scope = root && root.querySelectorAll ? root : document;
    var tables = [];
    if (scope.matches && scope.matches("#logData table, section.page-sailor table")) {
      tables.push(scope);
    }
    var found = scope.querySelectorAll ? scope.querySelectorAll("#logData table, section.page-sailor #logData table") : [];
    for (var i = 0; i < found.length; i++) tables.push(found[i]);
    for (var j = 0; j < tables.length; j++) decorateTable(tables[j]);
  }

  function init() {
    ensureStyles();
    scan(document);
    if (!window.MutationObserver) return;
    var t = 0;
    var obs = new MutationObserver(function (muts) {
      var hit = false;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        var n = m.target;
        if (!n) continue;
        if ((n.id === "logData") || (n.closest && n.closest("#logData")) ||
            (m.addedNodes && m.addedNodes.length && /logData/.test(n.id || ""))) {
          hit = true;
          break;
        }
        if (n.querySelector && n.querySelector("#logData table")) { hit = true; break; }
      }
      if (!hit) return;
      clearTimeout(t);
      t = setTimeout(function () { scan(document); }, 40);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
/* === end pts-hist1 === */

/* === pts-disc1: office seal on the profile facts-strip Office cell ========
   Same file keys as the Offices index (data-seal / images/seals/{code}.png).
   Display abbrevs such as OISA map to those file keys. No seal = untouched.
   ======================================================================== */
(function () {
  "use strict";

  /* Shared map lives on window.__ptsOfficeSeals (defined once above). */
  function fileKey(code) {
    var S = window.__ptsOfficeSeals;
    return S ? S.fileKey(code) : "";
  }

  function officeFromHref(href) {
    var m = /[?&]office=([^&#]+)/i.exec(String(href || ""));
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function sealSrc(code) {
    var S = window.__ptsOfficeSeals;
    return S ? S.sealSrc(code) : "";
  }

  function ensureStyles() {
    if (document.getElementById("pts-disc-office-seal")) return;
    var s = document.createElement("style");
    s.id = "pts-disc-office-seal";
    s.textContent = [
      "html.pts-beta .pf-fact--office-seal {",
      "  display: grid;",
      "  grid-template-columns: 2.6rem minmax(0, 1fr);",
      "  grid-template-rows: auto auto;",
      "  column-gap: 0.55rem;",
      "  align-items: center;",
      "}",
      "html.pts-beta .pf-fact--office-seal dt {",
      "  grid-column: 2;",
      "  grid-row: 1;",
      "  margin: 0;",
      "}",
      "html.pts-beta .pf-fact--office-seal dd {",
      "  grid-column: 2;",
      "  grid-row: 2;",
      "  min-width: 0;",
      "  padding-right: 0;",
      "}",
      "html.pts-beta .pf-fact-seal {",
      "  grid-column: 1;",
      "  grid-row: 1 / span 2;",
      "  width: 2.6rem;",
      "  height: 2.6rem;",
      "  object-fit: contain;",
      "  display: block;",
      "  background: none;",
      "  border: 0;",
      "  box-shadow: none;",
      "  align-self: center;",
      "}",
      "html.pts-beta .pf-fact--office-seal .pf-fact-val,",
      "html.pts-beta .pf-fact--office-seal .pf-fact-sub {",
      "  min-width: 0;",
      "}",
      "html.pts-beta .pf-fact--office-seal .pf-fact-sub { white-space: nowrap; }",
      "@media (max-width: 767.98px) {",
      "  html.pts-beta .pf-fact--office-seal { grid-template-columns: 2.5rem minmax(0, 1fr); column-gap: 0.45rem; }",
      "  html.pts-beta .pf-fact-seal { width: 2.5rem; height: 2.5rem; }",
      "}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function codesFromFact(fact) {
    var out = [];
    var sub = fact.querySelector(".pf-fact-sub");
    var val = fact.querySelector(".pf-fact-val");
    if (sub && sub.textContent) out.push(sub.textContent.replace(/\s+/g, " ").trim());
    if (val && val.textContent) {
      var m = /\(([^)]+)\)\s*$/.exec(val.textContent.replace(/\s+/g, " ").trim());
      if (m) out.push(m[1].trim());
    }
    var root = fact.closest(".pf, #pts-profile, section.page-sailor") || document;
    var link = root.querySelector(".pf-actions a.pf-btn[href*='office='], a.pf-btn[href*='office=']");
    if (link) out.push(officeFromHref(link.getAttribute("href")));
    return out;
  }

  function enhanceFact(fact) {
    if (!fact || fact.querySelector(".pf-fact-seal")) return;
    var dt = fact.querySelector("dt");
    if (!dt || !/^\s*Office\s*$/i.test(dt.textContent || "")) return;
    var src = "";
    var codes = codesFromFact(fact);
    for (var i = 0; i < codes.length; i++) {
      src = sealSrc(codes[i]);
      if (src) break;
    }
    if (!src) return;
    ensureStyles();
    fact.classList.add("pf-fact--office-seal");
    var img = document.createElement("img");
    img.className = "pf-fact-seal";
    img.src = src;
    img.alt = "";
    img.width = 42;
    img.height = 42;
    img.setAttribute("decoding", "async");
    img.onerror = function () {
      if (img.parentNode) img.parentNode.removeChild(img);
      fact.classList.remove("pf-fact--office-seal");
    };
    fact.insertBefore(img, fact.firstChild);
  }

  function scan(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var facts = scope.querySelectorAll ? scope.querySelectorAll(".pf-fact") : [];
    for (var i = 0; i < facts.length; i++) enhanceFact(facts[i]);
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    scan(document);
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
  if (document.documentElement.classList.contains("pts-beta")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
/* === end pts-disc1 office seal === */

/* === pts-insig3 rank-header + profile insignia === */
(function () {
  "use strict";

  var BASE = "static/img/insignia/";
  var STYLE_ID = "pts-insig3-style";

  var MAP = {
    E2: [
      { src: "army-e2.png", alt: "Army E-2 insignia" },
      { src: "navy-e2.png", alt: "Navy E-2 insignia" }
    ],
    E3: [
      { src: "army-e3.png", alt: "Army E-3 insignia" },
      { src: "navy-e3.png", alt: "Navy E-3 insignia" }
    ],
    E4: [
      { src: "army-e4.png", alt: "Army E-4 insignia" },
      { src: "navy-e4.png", alt: "Navy E-4 insignia" }
    ],
    E5: [
      { src: "army-e5.png", alt: "Army E-5 insignia" },
      { src: "navy-e5.png", alt: "Navy E-5 insignia" }
    ],
    E6: [
      { src: "army-e6.png", alt: "Army E-6 insignia" },
      { src: "navy-e6.png", alt: "Navy E-6 insignia" }
    ],
    E7: [
      { src: "army-e7.png", alt: "Army E-7 insignia" },
      { src: "navy-e7.png", alt: "Navy E-7 insignia" }
    ],
    E8: [
      { src: "army-e8.png", alt: "Army E-8 insignia" },
      { src: "navy-e8.png", alt: "Navy E-8 insignia" }
    ],
    E9: [
      { src: "army-e9.png", alt: "Army E-9 insignia" },
      { src: "navy-e9.png", alt: "Navy E-9 insignia" }
    ],
    W1: [
      { src: "army-w1.png", alt: "Army W-1 insignia" }
    ],
    W2: [
      { src: "army-w2.png", alt: "Army W-2 insignia" },
      { src: "navy-w2.png", alt: "Navy W-2 insignia" }
    ],
    W3: [
      { src: "army-w3.png", alt: "Army W-3 insignia" },
      { src: "navy-w3.png", alt: "Navy W-3 insignia" }
    ],
    W4: [
      { src: "army-w4.png", alt: "Army W-4 insignia" },
      { src: "navy-w4.png", alt: "Navy W-4 insignia" }
    ],
    W5: [
      { src: "army-w5.png", alt: "Army W-5 insignia" },
      { src: "navy-w5.png", alt: "Navy W-5 insignia" }
    ],
    O1: [{ src: "o1.png", alt: "O-1 insignia" }],
    O2: [{ src: "o2.png", alt: "O-2 insignia" }],
    O3: [{ src: "o3.png", alt: "O-3 insignia" }],
    O4: [{ src: "o4.png", alt: "O-4 insignia" }],
    O5: [{ src: "o5.png", alt: "O-5 insignia" }],
    O6: [{ src: "o6.png", alt: "O-6 insignia" }],
    O7: [{ src: "o7.png", alt: "O-7 insignia" }],
    O8: [{ src: "o8.png", alt: "O-8 insignia" }],
    O9: [{ src: "o9.png", alt: "O-9 insignia" }],
    O10: [{ src: "o10.png", alt: "O-10 insignia" }],
    O11: [{ src: "o11.png", alt: "O-11 insignia" }],
    O12: [{ src: "o12.png", alt: "O-12 insignia" }]
  };

  var CLUSTER = { O11: true, O12: true };

  var BRANCH_FILES = {
    army: {
      E2: "army-e2.png", E3: "army-e3.png", E4: "army-e4.png", E5: "army-e5.png",
      E6: "army-e6.png", E7: "army-e7.png", E8: "army-e8.png", E9: "army-e9.png",
      W1: "army-w1.png", W2: "army-w2.png", W3: "army-w3.png", W4: "army-w4.png", W5: "army-w5.png"
    },
    navy: {
      E2: "navy-e2.png", E3: "navy-e3.png", E4: "navy-e4.png", E5: "navy-e5.png",
      E6: "navy-e6.png", E7: "navy-e7.png", E8: "navy-e8.png", E9: "navy-e9.png",
      W2: "navy-w2.png", W3: "navy-w3.png", W4: "navy-w4.png", W5: "navy-w5.png"
    },
    usmc: {
      E2: "usmc-e2.png", E3: "usmc-e3.png", E4: "usmc-e4.png", E5: "usmc-e5.png",
      E6: "usmc-e6.png", E7: "usmc-e7.png", E8: "usmc-e8.png", E9: "usmc-e9.png",
      W1: "usmc-w1.png", W2: "usmc-w2.png", W3: "usmc-w3.png", W4: "usmc-w4.png", W5: "usmc-w5.png"
    },
    usaf: {
      E2: "usaf-e2.png", E3: "usaf-e3.png", E4: "usaf-e4.png", E5: "usaf-e5.png",
      E6: "usaf-e6.png", E7: "usaf-e7.png", E8: "usaf-e8.png", E9: "usaf-e9.png",
      W1: "usaf-w1.png", W2: "usaf-w2.png", W3: "usaf-w3.png", W4: "usaf-w4.png", W5: "usaf-w5.png"
    }
  };

  var BRANCH_LABEL = { army: "Army", navy: "Navy", usmc: "Marine Corps", usaf: "Air Force" };

  var CSS = [
    "html.pts-beta .rank-title .r-title-main {",
    "  display: flex; align-items: center; flex-wrap: wrap;",
    "  gap: 0.45rem 0.7rem; min-width: 0;",
    "}",
    "html.pts-beta .rank-title .r-insig {",
    "  display: inline-flex; align-items: center; gap: 0.3rem;",
    "  flex: 0 0 auto; line-height: 0;",
    "}",
    "html.pts-beta .rank-title .r-insig img {",
    "  height: 1.85rem; width: auto; display: block; object-fit: contain;",
    "}",
    "html.pts-beta .rank-title .r-insig--cluster img { height: 3.5rem; }",
    "html.pts-beta .rank-title .r-insig--flag img { border-radius: 2px; }",
    "html.pts-beta .rank-title .r-insig .r-insig-sep {",
    "  color: var(--ui-text-muted, rgba(228, 184, 92, 0.55));",
    "  font-weight: 500; font-size: 0.95rem; line-height: 1; padding: 0 0.05rem;",
    "}",
    "html.pts-beta .pf-rankline .pf-insig {",
    "  display: inline-flex; align-items: center; flex: 0 0 auto;",
    "  margin-right: 0.4rem; line-height: 0; vertical-align: middle;",
    "}",
    "html.pts-beta .pf-rankline .pf-insig img {",
    "  height: 1.35rem; width: auto; display: block; object-fit: contain;",
    "}",
    "html.pts-beta .pf-rankline .pf-insig--cluster img { height: 1.85rem; }",
    "html.pts-beta .pf-rankline .pf-insig--flag img { border-radius: 2px; }",
    "html.pts-beta .pf-rankline .pf-insig-group {",
    "  display: inline-flex; align-items: center; gap: 6px;",
    "  flex: 0 0 auto; line-height: 0; margin-right: 0.4rem;",
    "}",
    "html.pts-beta .pf-rankline .pf-insig-group > .pf-insig { margin-right: 0; }",
    "html.pts-beta .profile-block .card .card-header .card-title,",
    "html.pts-beta .profile-block .card .card-header .card-title a {",
    "  overflow-wrap: normal; word-break: normal; hyphens: manual;",
    "}",
    "html.pts-beta .profile-block .card .card-header .r-card-badges {",
    "  display: flex; flex-direction: column; align-items: center;",
    "  justify-content: flex-start; gap: 8px;",
    "  margin-left: auto; flex: 0 0 auto; align-self: flex-start;",
    "}",
    "html.pts-beta .profile-block .card .r-card-badges .r-card-insig {",
    "  display: block; margin: 0; line-height: 0;",
    "}",
    "html.pts-beta .profile-block .card .r-card-badges .r-card-insig img {",
    "  height: 28px; width: auto; max-width: 4em; display: block; object-fit: contain;",
    "  border-radius: 2px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);",
    "}",
    "html.pts-beta .profile-block .card .r-card-badges .user-medal,",
    "html.pts-beta .profile-block .card .r-card-badges .user-bio {",
    "  margin: 0; top: 0; right: 0;",
    "}",
    "@media (max-width: 767.98px) {",
    "  html.pts-beta .rank-title .r-insig img { height: 1.6rem; }",
    "  html.pts-beta .rank-title .r-insig--cluster img { height: 2.85rem; }",
    "  html.pts-beta .rank-title .r-title-main { gap: 0.35rem 0.5rem; }",
    "  html.pts-beta .pf-rankline .pf-insig img { height: 1.25rem; }",
    "  html.pts-beta .pf-rankline .pf-insig--cluster img { height: 1.7rem; }",
    "  html.pts-beta .profile-block .card .r-card-badges { gap: 6px; }",
    "  html.pts-beta .profile-block .card .r-card-badges .r-card-insig img { height: 24px; }",
    "}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  function normText(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }

  /* DepSecDef first: "DepSecDef" contains the letters of "SecDef" as a
     substring in some abbreviations, so order matters. Skip "SecDef EA". */
  function matchExecTitle(text) {
    var t = normText(text);
    if (!t) return null;
    if (/deputy\s+secretary\s+of\s+defense/i.test(t) ||
        /\bdepsecdef\b/i.test(t) ||
        /deputy\s+secdef\b/i.test(t)) {
      return "depsecdef";
    }
    if (/\bsecdef\s*e\.?a\.?\b/i.test(t) ||
        /secretary\s+of\s+defense\s+e\.?a/i.test(t)) {
      return null;
    }
    /* Under/Assistant/Principal secretaries are not the SecDef (pts-concept7). */
    if (/(under|assistant|principal)[\s-]+secretary\s+of\s+defense/i.test(t) ||
        /\b(usd|asd)\b/i.test(t)) {
      return null;
    }
    if (/secretary\s+of\s+defense/i.test(t) ||
        /(^|[^a-z])secdef([^a-z]|$)/i.test(t)) {
      return "secdef";
    }
    return null;
  }

  function execSpec(kind) {
    if (kind === "depsecdef") {
      return { parts: [{ src: "depsecdef.png", alt: "Flag of the Deputy Secretary of Defense" }], cluster: false, flag: true };
    }
    if (kind === "secdef") {
      return { parts: [{ src: "secdef.png", alt: "Flag of the Secretary of Defense" }], cluster: false, flag: true };
    }
    return null;
  }

  /* Special Habbo usernames (case-insensitive; keep TekD.'s trailing dot). */
  var SPECIAL_USERS = {
    "watch4me": { src: "seal.png", alt: "Flag of the Military Advisory Council", flag: false },
    "tekd.": { src: "seal.png", alt: "Flag of the Military Advisory Council", flag: false },
    "sycron": { src: "president.png", alt: "Flag of the President", flag: true }
  };

  function specialUserSpec(s) {
    var n = normText(s).toLowerCase();
    var rec = SPECIAL_USERS[n] || SPECIAL_USERS[n.split(" ")[0]];
    if (!rec) return null;
    return { parts: [{ src: rec.src, alt: rec.alt }], cluster: false, flag: !!rec.flag };
  }

  /* Extra marks for a username (case-insensitive; keep the trailing dot).
     Roster card: under the title-matched flag, above the medals.
     Beta profile: right after the primary insignia, before the pay-grade pill.
     controllable. gets the MAC seal in addition to the SecDef flag. */
  var EXTRA_ROSTER_MARKS = {
    "controllable.": { src: "seal.png", alt: "Flag of the Military Advisory Council", flag: false }
  };

  function extraRosterMark(s) {
    var n = normText(s).toLowerCase();
    var rec = EXTRA_ROSTER_MARKS[n] || EXTRA_ROSTER_MARKS[n.split(" ")[0]];
    if (!rec) return null;
    return { parts: [{ src: rec.src, alt: rec.alt }], cluster: false, flag: !!rec.flag };
  }

  function profileHabboNames() {
    var names = [];
    var img = document.querySelector("#pts-profile .pf-avatar img[src*='user='], .pf .pf-avatar img[src*='user=']");
    if (img) {
      var um = /[?&]user=([^&]+)/i.exec(img.getAttribute("src") || "");
      if (um) {
        try { names.push(decodeURIComponent(um[1].replace(/\+/g, " "))); }
        catch (e) { names.push(um[1]); }
      }
    }
    var nameEl = document.querySelector("#pf-name");
    if (nameEl) names.push(nameEl.textContent);
    var m = /(?:^|[?&])soldier_name=([^&]*)/i.exec(location.search || "");
    if (m) {
      try { names.push(decodeURIComponent(m[1].replace(/\+/g, " "))); }
      catch (e) { names.push(m[1]); }
    }
    return names;
  }

  function profileSpecialSpec() {
    var names = profileHabboNames();
    for (var i = 0; i < names.length; i++) {
      var spec = specialUserSpec(names[i]);
      if (spec) return spec;
    }
    return null;
  }

  function branchKeyFromText(text) {
    var t = normText(text).toLowerCase();
    if (/marine/.test(t)) return "usmc";
    if (/\bnavy\b/.test(t)) return "navy";
    if (/air\s*force/.test(t)) return "usaf";
    if (/\barmy\b/.test(t)) return "army";
    return "army";
  }

  function branchFromChip(scope) {
    var chip = scope && scope.querySelector ? scope.querySelector(".pf-branch") : null;
    if (!chip) return "army";
    return branchKeyFromText(chip.textContent);
  }

  function gradeSpec(grade, branch, single) {
    if (!grade) return null;
    if (CLUSTER[grade] || /^O([1-9]|1[0-2])$/.test(grade)) {
      var parts = MAP[grade];
      if (!parts || !parts.length) return null;
      return { parts: parts, cluster: !!CLUSTER[grade], flag: false };
    }
    if (grade.indexOf("ES") === 0) {
      return { parts: [{ src: "es.png", alt: "ES insignia" }], cluster: false, flag: false };
    }
    if (grade === "E1" || grade === "RET") return null;
    var set = BRANCH_FILES[branch] || BRANCH_FILES.army;
    var src = set[grade] || BRANCH_FILES.army[grade];
    if (!src) return null;
    if (single) {
      var label = BRANCH_LABEL[src.indexOf("usmc") === 0 ? "usmc" :
        src.indexOf("usaf") === 0 ? "usaf" :
        src.indexOf("navy") === 0 ? "navy" : "army"];
      var gLabel = grade.charAt(0) + "-" + grade.slice(1);
      return { parts: [{ src: src, alt: label + " " + gLabel + " insignia" }], cluster: false, flag: false };
    }
    var roster = MAP[grade];
    if (!roster || !roster.length) return null;
    return { parts: roster, cluster: false, flag: false };
  }

  function resolveSpec(grade, titleText, branch, single) {
    var exec = matchExecTitle(titleText);
    if (exec) return execSpec(exec);
    return gradeSpec(grade, branch, single);
  }

  function makeInsig(spec, cls) {
    var span = document.createElement("span");
    span.className = cls;
    if (spec.cluster) span.className += " " + cls + "--cluster";
    if (spec.flag) span.className += " " + cls + "--flag";
    for (var i = 0; i < spec.parts.length; i++) {
      if (i) {
        var sep = document.createElement("span");
        sep.className = "r-insig-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "/";
        span.appendChild(sep);
      }
      var img = document.createElement("img");
      var src = spec.parts[i].src;
      var tip = spec.parts[i].alt;
      img.src = BASE + src;
      img.alt = tip;
      img.decoding = "async";
      if (src === "president.png" || src === "seal.png" ||
          src === "secdef.png" || src === "depsecdef.png") {
        img.title = tip;
        img.setAttribute("aria-label", tip);
        if (i === 0) span.setAttribute("data-tip", tip);
      }
      span.appendChild(img);
    }
    return span;
  }

  function headerTitleText(title, rid) {
    var bits = [];
    var node = rid ? rid.nextSibling : title.firstChild;
    while (node) {
      if (node.nodeType === 3) bits.push(node.textContent);
      else if (node.nodeType === 1 && !/\br-insig\b|\br-id\b/.test(node.className || "")) {
        bits.push(node.textContent);
      }
      node = node.nextSibling;
    }
    return bits.join(" ");
  }

  function enhanceHeader(title) {
    if (!title || title.querySelector(".r-insig")) return;
    var rid = title.querySelector(".r-id");
    if (!rid) return;
    var grade = String(rid.textContent || "").replace(/\s+/g, "").toUpperCase();
    var spec = resolveSpec(grade, headerTitleText(title, rid), "army", false);
    if (!spec || !spec.parts || !spec.parts.length) return;

    var wrap = document.createElement("span");
    wrap.className = "r-title-main";
    var node = rid.nextSibling;
    while (node) {
      var next = node.nextSibling;
      wrap.appendChild(node);
      node = next;
    }
    wrap.insertBefore(makeInsig(spec, "r-insig"), wrap.firstChild);
    title.appendChild(wrap);
  }

  function hiddenPositionText() {
    var cards = document.querySelectorAll("section.page-sailor .card-title, section.page-sailor h4.card-title");
    for (var i = 0; i < cards.length; i++) {
      var label = normText(cards[i].textContent).toLowerCase();
      if (label !== "position") continue;
      var body = cards[i].parentNode && cards[i].parentNode.nextElementSibling;
      if (!body) {
        var card = cards[i].closest ? cards[i].closest(".card") : null;
        body = card && card.querySelector(".card-body");
      }
      if (body) {
        var clone = body.cloneNode(true);
        var mods = clone.querySelectorAll(".modal, script, style");
        for (var j = 0; j < mods.length; j++) {
          if (mods[j].parentNode) mods[j].parentNode.removeChild(mods[j]);
        }
        return normText(clone.textContent);
      }
    }
    return "";
  }

  function enhanceProfile() {
    var line = document.querySelector("#pts-profile .pf-rankline, .pf .pf-rankline");
    if (!line || line.querySelector(".pf-insig")) return;
    var gradeEl = line.querySelector(".pf-grade");
    var spec;
    spec = profileSpecialSpec();
    if (!spec) {
      var rankEl = line.querySelector(".pf-rank");
      var kicker = document.querySelector("#pts-profile .pf-kicker, .pf .pf-kicker");
      var grade = gradeEl ? String(gradeEl.textContent || "").replace(/\s+/g, "").toUpperCase() : "";
      var titleText = [kicker && kicker.textContent, rankEl && rankEl.textContent, hiddenPositionText()].join(" ");
      spec = resolveSpec(grade, titleText, branchFromChip(line), true);
    }
    if (!spec || !spec.parts || !spec.parts.length) return;
    var el = makeInsig(spec, "pf-insig");
    if (gradeEl) line.insertBefore(el, gradeEl);
    else line.insertBefore(el, line.firstChild);
    var extra = profileExtraMark();
    if (extra) {
      var ex = makeInsig(extra, "pf-insig");
      if (el.nextSibling) line.insertBefore(ex, el.nextSibling);
      else line.appendChild(ex);
      groupProfileInsig(el, ex);
    }
  }

  function profileExtraMark() {
    var names = profileHabboNames();
    for (var i = 0; i < names.length; i++) {
      var spec = extraRosterMark(names[i]);
      if (spec) return spec;
    }
    return null;
  }

  /* Put the primary + extra profile marks in one inline-flex group with a
     6px gap, so the rankline's flex gap does not add to the margin. */
  function groupProfileInsig(primary, extra) {
    var parent = primary.parentNode;
    if (!parent) return;
    var g = document.createElement("span");
    g.className = "pf-insig-group";
    parent.insertBefore(g, primary);
    g.appendChild(primary);
    g.appendChild(extra);
  }

  function enhanceRosterCard(block) {
    if (!block || block.querySelector(".r-card-insig")) return;
    var a = block.querySelector(".card-title a");
    var spec = null;
    spec = specialUserSpec(a && a.textContent);
    if (!spec) {
      var sub = block.querySelector(".card-subtitle");
      var kind = matchExecTitle(sub && sub.textContent);
      if (kind) spec = execSpec(kind);
    }
    if (!spec) return;
    var header = block.querySelector(".card-header");
    if (!header) return;
    var col = document.createElement("div");
    col.className = "r-card-badges";
    col.appendChild(makeInsig(spec, "r-card-insig"));
    var extra = extraRosterMark(a && a.textContent);
    if (extra) col.appendChild(makeInsig(extra, "r-card-insig"));
    var kids = header.children;
    var move = [];
    for (var i = 0; i < kids.length; i++) {
      var cl = kids[i].classList;
      if (cl && (cl.contains("user-medal") || cl.contains("user-bio"))) move.push(kids[i]);
    }
    for (var j = 0; j < move.length; j++) col.appendChild(move[j]);
    header.appendChild(col);
  }

  function scan(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var titles = scope.querySelectorAll ? scope.querySelectorAll(".rank-title") : [];
    for (var i = 0; i < titles.length; i++) enhanceHeader(titles[i]);
    enhanceProfile();
    var cards = scope.querySelectorAll ? scope.querySelectorAll(".profile-block") : [];
    for (var j = 0; j < cards.length; j++) enhanceRosterCard(cards[j]);
  }

  function init() {
    if (!document.documentElement.classList.contains("pts-beta")) return;
    injectStyle();
    scan(document);
  }

  (window.__ptsBetaFeatures = window.__ptsBetaFeatures || []).push(init);
  if (document.documentElement.classList.contains("pts-beta")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
/* === end pts-insig3 rank-header + profile insignia === */


/* === pts-medal1: uniform-medal ribbon scale, homepage leaderboard column
   headers, Controllable. profile rank line ==============================
   1) Beta profile facts-strip "Uniform medal" image (img.pf-fact-medal):
      uniform ribbons are tiny pixel art (e.g. JSCM 12x9). cleanup.css sets
      height:22px and the Christmas rule forces image-rendering:auto, so the
      ribbon was scaled 2.44x and smoothed (blurry). Show each at 1x or 2x
      its natural pixel size (2x when 2x is at most 36px tall) with
      image-rendering: pixelated.
   2) Homepage leaderboards column headers (.lb-board-head): the h3 title
      kept margin-bottom:1rem from "html.pts-beta .donations h3"
      (specificity 0,2,2 beats "html.pts-beta .lb-board-title" 0,2,1), so the
      header box was 38px tall with the text at the top and the icon
      centered. Zero the margin so icon and title share one centered line.
   3) Controllable. (s_id=858) Beta profile only: hide the gold RET
      .pf-grade chip and the .pf-rank text "Military Advisory Council (MAC)"
      in the hero rank line. The SecDef flag + MAC seal (.pf-insig-group)
      and the branch pill stay.
   ====================================================================== */
(function () {
  "use strict";

  var STYLE_ID = "pts-medal1-style";
  var MAX_2X_HEIGHT = 36;
  var OWNER_SID = "858";
  var OWNER_NAME = "controllable.";

  var CSS = [
    "html.pts-beta .pf-facts img.pf-fact-medal,",
    "html.pts-beta.pts-beta[data-xmas=\"on\"] body#body-pd .pf-facts img.pf-fact-medal {",
    "  image-rendering: pixelated !important;",
    "}",
    "html.pts-beta .donations .lb-boards .lb-board-head {",
    "  align-items: center;",
    "}",
    "html.pts-beta .donations .lb-boards .lb-board-head > h3.lb-board-title {",
    "  margin: 0;",
    "}",
    "html.pts-beta .pf-rankline > .pts-medal1-hide {",
    "  display: none !important;",
    "}",
    "html.pts-beta .pf-tags .pts-medal2-hide,",
    "html.pts-beta .pf-tags.pts-medal2-empty {",
    "  display: none !important;",
    "}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---- 1) uniform medal ribbon ------------------------------------- */
  function sizeUniformMedal(img) {
    var nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh) return;
    var k = (nh * 2 <= MAX_2X_HEIGHT) ? 2 : 1;
    var w = (nw * k) + "px", h = (nh * k) + "px";
    if (img.style.getPropertyValue("width") !== w || img.style.getPropertyPriority("width") !== "important") {
      img.style.setProperty("width", w, "important");
    }
    if (img.style.getPropertyValue("height") !== h || img.style.getPropertyPriority("height") !== "important") {
      img.style.setProperty("height", h, "important");
    }
    img.setAttribute("data-pts-medal1-scale", String(k));
  }

  function fixUniformMedals(scope) {
    var imgs = (scope || document).querySelectorAll(".pf-facts img.pf-fact-medal");
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (img.complete && img.naturalWidth) { sizeUniformMedal(img); return; }
        if (img.getAttribute("data-pts-medal1-wait")) return;
        img.setAttribute("data-pts-medal1-wait", "1");
        img.addEventListener("load", function () { sizeUniformMedal(img); });
      })(imgs[i]);
    }
  }

  /* ---- 3) Controllable. profile rank line -------------------------- */
  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); }

  function isOwnerProfile() {
    var m = /[?&]s_id=(\d+)/.exec(location.search || "");
    if (m && m[1] === OWNER_SID) return true;
    var nm = /[?&]name=([^&]*)/i.exec(location.search || "");
    if (nm) {
      try { if (norm(decodeURIComponent(nm[1].replace(/\+/g, " "))) === OWNER_NAME) return true; }
      catch (e) { /* ignore */ }
    }
    var img = document.querySelector("#pts-profile .pf-avatar img[src*='user='], .pf .pf-avatar img[src*='user=']");
    if (img) {
      var um = /[?&]user=([^&]+)/i.exec(img.getAttribute("src") || "");
      if (um) {
        try { if (norm(decodeURIComponent(um[1].replace(/\+/g, " "))) === OWNER_NAME) return true; }
        catch (e) { /* ignore */ }
      }
    }
    return false;
  }

  function hideOwnerRankBits() {
    var line = document.querySelector("#pts-profile .pf-rankline, .pf .pf-rankline");
    if (!line || !isOwnerProfile()) return;
    var grade = line.querySelector(":scope > .pf-grade");
    if (grade && /^ret$/i.test(norm(grade.textContent))) grade.classList.add("pts-medal1-hide");
    var rank = line.querySelector(":scope > .pf-rank");
    if (rank && norm(rank.textContent) === "military advisory council (mac)") rank.classList.add("pts-medal1-hide");
  }

  var queued = false;
  /* ---- medal2: Controllable. hero badges + motto --------------------- */
  function bgOf(el) {
    try { return String(getComputedStyle(el).backgroundImage || ""); } catch (e) { return ""; }
  }

  function isABadge(tag) {
    return tag.classList.contains("tag-grade") && norm(tag.textContent) === "a";
  }

  function isBlackBeltBadge(tag) {
    if (!tag.classList.contains("tag-belts")) return false;
    if (tag.classList.contains("belts--black")) return true;
    if (/belts\/black\.(png|gif|webp)/i.test(bgOf(tag))) return true;
    var img = tag.querySelector("img");
    if (img && (/belts\/black\.(png|gif|webp)/i.test(img.getAttribute("src") || "") ||
                /black\s*belt/i.test(img.getAttribute("alt") || ""))) return true;
    return false;
  }

  function ownerHeroBadgesAndMotto() {
    if (!isOwnerProfile()) return;
    var idb = document.querySelector("#pts-profile .pf-id, .pf .pf-id");
    if (!idb) return;

    var wraps = idb.querySelectorAll(".pf-tags");
    for (var w = 0; w < wraps.length; w++) {
      var wrap = wraps[w];
      var tags = wrap.querySelectorAll(".tag");
      var visible = 0;
      for (var i = 0; i < tags.length; i++) {
        var tag = tags[i];
        if (isABadge(tag) || isBlackBeltBadge(tag)) tag.classList.add("pts-medal2-hide");
        if (!tag.classList.contains("pts-medal2-hide")) visible++;
      }
      wrap.classList.toggle("pts-medal2-empty", visible === 0);
    }

    /* Motto: exact "[USDF] SecDef" -> "[USDF] Secretary of Defense".
       Only text nodes are rewritten, so the screen-reader "Motto:" label
       stays. The SecDef flag/kicker matching reads the kicker, .pf-rank and
       the Position card, never the motto. */
    var motto = idb.querySelector(".pf-motto");
    if (motto && !motto.getAttribute("data-pts-medal2-motto")) {
      var walker = document.createTreeWalker(motto, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      var full = nodes.filter(function (x) {
        return !(x.parentNode && x.parentNode.closest && x.parentNode.closest(".pf-sr"));
      }).map(function (x) { return x.nodeValue; }).join("").replace(/\s+/g, " ").trim();
      if (full === "[USDF] SecDef") {
        for (var k = 0; k < nodes.length; k++) {
          if (/\[USDF\]\s*SecDef/.test(nodes[k].nodeValue)) {
            nodes[k].nodeValue = nodes[k].nodeValue.replace(/\[USDF\]\s*SecDef/, "[USDF] Secretary of Defense");
          }
        }
        motto.setAttribute("data-pts-medal2-motto", "1");
      }
    }
  }

  function run() {
    queued = false;
    injectStyle();
    fixUniformMedals(document);
    hideOwnerRankBits();
    ownerHeroBadgesAndMotto();
  }
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(run, 30);
  }

  function start() {
    run();
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
/* === end pts-medal1 === */


/* === pts-concept2: opt-in preview of the profile-header and roster mini-card
   redesign concepts (rebuild of concept1). Off unless ?concept=1 / &concept=1;
   remembered in localStorage "usdf-pts-concept"; concept=0 turns it off.
   When on: html.pts-concept is added and static/css/concept-preview.css loads.
   JS builds a fresh DOM in the mockup structure (.c2-rc roster cards,
   .c2-pf profile hero) from data already on the page and hides the original
   element (.c2-orig-hide). Existing nodes that carry tooltips (badges,
   insignia/flags, medal tiles, action buttons) are MOVED, not cloned. === */
(function () {
  "use strict";

  var KEY = "usdf-pts-concept2"; /* new key: concept1 "on" does not carry over */
  var CLS = "pts-concept";
  var CSS_HREF = "static/css/concept-preview.css?v=20261207concept9";
  var root = document.documentElement;

  function param() {
    var m = /[?&]concept=([^&#]*)/.exec(location.search || "");
    return m ? m[1] : null;
  }
  var p = param();
  try {
    if (p === "1") localStorage.setItem(KEY, "on");
    else if (p === "0") localStorage.setItem(KEY, "off");
  } catch (e) {}
  var on = p === "1";
  if (p !== "1" && p !== "0") {
    try { on = localStorage.getItem(KEY) === "on"; } catch (e2) { on = false; }
  }
  if (!on) return;
  root.classList.add(CLS);

  function loadCss() {
    if (document.getElementById("pts-concept-css")) return;
    var l = document.createElement("link");
    l.id = "pts-concept-css";
    l.rel = "stylesheet";
    l.href = CSS_HREF;
    (document.head || root).appendChild(l);
  }
  loadCss();

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function low(s) { return norm(s).toLowerCase(); }
  function mk(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function kids(el) { return el ? Array.prototype.slice.call(el.children) : []; }

  /* ---------------- roster mini-cards ---------------- */
  function buildRosterCard(block) {
    if (block.querySelector(":scope > .c2-rc")) return;
    var card = block.querySelector(":scope > .card");
    if (!card) return;
    var header = card.querySelector(".card-header");
    var title = header && header.querySelector(".card-title");
    var link = title && title.querySelector("a[href]");
    if (!header || !link) return;
    var avImg = header.querySelector("img.habbo-avatar");
    if (!avImg && !header.querySelector(".habbo-avatar-wrap.is-missing")) return; /* avatar not injected yet */

    var href = link.getAttribute("href");
    var full = norm(link.textContent);
    var m = /^(.*\S)\s+(\([^()]*\))$/.exec(full);
    var uname = m ? m[1] : full;
    var habbo = m ? m[2] : "";
    var sub = header.querySelector(".card-subtitle");

    var neo = mk("div", "c2-rc");
    var top = mk("div", "c2-rc-top");

    /* avatar circle */
    var ava = mk("a", "c2-rc-ava");
    ava.href = href;
    ava.setAttribute("tabindex", "-1");
    ava.setAttribute("aria-hidden", "true");
    if (avImg) {
      var ai = mk("img", "c2-rc-ava-img");
      ai.src = avImg.getAttribute("src");
      ai.alt = "";
      ai.decoding = "async";
      /* crisp: the size=l head (108x124) is size=m pixel-doubled, so draw it at
         54x62 (1:1 art pixels, no fractional scale) and centre it in the 70px circle
         (3px ring -> 64px inner): offsets -27 / -31. */
      var fitHead = function () {
        var w = ai.naturalWidth, h = ai.naturalHeight;
        if (!w || !h) return;
        if (w > 80) { w = Math.round(w / 2); h = Math.round(h / 2); }
        ai.style.setProperty("width", w + "px", "important");
        ai.style.setProperty("height", h + "px", "important");
        ai.style.setProperty("margin", (-Math.round(h / 2)) + "px 0 0 " + (-Math.round(w / 2)) + "px", "important");
      };
      ai.addEventListener("load", fitHead);
      if (ai.complete) fitHead();
      ava.appendChild(ai);
    } else {
      ava.classList.add("c2-rc-ava--none");
    }
    top.appendChild(ava);

    /* text column */
    var txt = mk("div", "c2-rc-txt");
    var na = mk("a", "c2-rc-name");
    na.href = href;
    na.textContent = uname;
    txt.appendChild(na);
    if (sub && norm(sub.textContent)) {
      var mo = mk("div", "c2-rc-motto");
      mo.textContent = norm(sub.textContent);
      txt.appendChild(mo);
    }
    if (habbo) {
      var hb = mk("a", "c2-rc-habbo");
      hb.href = href;
      hb.setAttribute("tabindex", "-1");
      hb.textContent = habbo;
      txt.appendChild(hb);
    }
    top.appendChild(txt);

    /* right column: #ID, flag(s), medal */
    var right = mk("div", "c2-rc-right");
    var uid = title.querySelector(".u-id");
    if (uid) {
      var id = mk("div", "c2-rc-id");
      id.textContent = norm(uid.textContent);
      right.appendChild(id);
    }
    var marks = mk("div", "c2-rc-marks");
    var insig = card.querySelectorAll(".r-card-insig");
    for (var i = 0; i < insig.length; i++) marks.appendChild(insig[i]);
    var hk = kids(header);
    for (var h = 0; h < hk.length; h++) {
      if (hk[h].classList.contains("user-medal") || hk[h].classList.contains("user-bio")) marks.appendChild(hk[h]);
    }
    right.appendChild(marks);
    top.appendChild(right);
    neo.appendChild(top);

    /* badges row (moved, tooltips stay bound) */
    var tags = card.querySelector(".card-body .user-tags");
    if (tags && tags.querySelector(".tag")) {
      var bd = mk("div", "c2-rc-badges");
      var tk = kids(tags);
      for (var t = 0; t < tk.length; t++) bd.appendChild(tk[t]);
      neo.appendChild(bd);
    }

    /* footer */
    var lp = card.querySelector(".card-footer .last-promo");
    if (lp && norm(lp.textContent)) {
      var ft = mk("div", "c2-rc-foot");
      var left = mk("div", "c2-rc-promo");
      var date = null;
      var nodes = Array.prototype.slice.call(lp.childNodes);
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n];
        if (!date && node.nodeType === 3) {
          var dm = /^(\s*)on\s+(.*\S)\s*$/.exec(node.nodeValue);
          if (dm) {
            date = mk("div", "c2-rc-date");
            date.textContent = "on " + dm[2];
            continue;
          }
        }
        left.appendChild(node);
      }
      ft.appendChild(left);
      if (date) ft.appendChild(date);
      neo.appendChild(ft);
    }

    card.classList.add("c2-orig-hide");
    block.appendChild(neo);
  }

  function enhanceRoster() {
    var blocks = document.querySelectorAll(".profile-block");
    for (var i = 0; i < blocks.length; i++) buildRosterCard(blocks[i]);
  }

  /* ---------------- profile header ---------------- */
  function origCard(label) {
    var cards = document.querySelectorAll("section.page-sailor .profile-info .card");
    for (var i = 0; i < cards.length; i++) {
      var t = cards[i].querySelector(".card-title");
      if (t && low(t.textContent) === label) return cards[i].querySelector(".card-body");
    }
    return null;
  }
  function bodyText(body) {
    if (!body) return "";
    var c = body.cloneNode(true);
    var junk = c.querySelectorAll(".modal, a, button, .rst-data");
    for (var i = 0; i < junk.length; i++) if (junk[i].parentNode) junk[i].parentNode.removeChild(junk[i]);
    return norm(c.textContent);
  }
  function factByLabel(scope, label) {
    var fs = scope.querySelectorAll(".pf-fact");
    for (var i = 0; i < fs.length; i++) {
      var dt = fs[i].querySelector("dt");
      if (dt && low(dt.textContent) === label) return fs[i];
    }
    return null;
  }
  function isOwner() {
    var m = /[?&]s_id=(\d+)/.exec(location.search || "");
    if (m && m[1] === "858") return true;
    var img = document.querySelector(".pf-avatar img[src*='user='], .user-img img[src*='user=']");
    var um = img && /[?&]user=([^&]+)/i.exec(img.getAttribute("src") || "");
    if (um) {
      try { return decodeURIComponent(um[1].replace(/\+/g, " ")).trim().toLowerCase() === "controllable."; }
      catch (e) { return false; }
    }
    return false;
  }
  /* text of a motto without the screen-reader label */
  function mottoText(mo) {
    if (!mo) return "";
    var c = mo.cloneNode(true);
    var sr = c.querySelectorAll(".pf-sr");
    for (var i = 0; i < sr.length; i++) sr[i].parentNode.removeChild(sr[i]);
    return norm(c.textContent);
  }

  function buildProfile() {
    var root2 = document.querySelector("#pts-profile");
    if (!root2) return;
    var hero = root2.querySelector(":scope > .pf-hero");
    if (!hero) return;
    var neo = root2.querySelector(":scope > .c2-pf");
    if (neo) { syncProfile(neo, hero); return; }
    var idb = hero.querySelector(".pf-id");
    var name = idb && idb.querySelector("#pf-name");
    if (!idb || !name) return;

    neo = mk("section", "c2-pf");
    var top = mk("div", "c2-pf-top");

    /* avatar frame (move the existing avatar box) */
    var av = hero.querySelector(":scope > .pf-avatar");
    if (av) {
      var avw = mk("div", "c2-pf-ava");
      avw.appendChild(av);
      top.appendChild(avw);
    }

    /* middle column */
    var mid = mk("div", "c2-pf-mid");
    var nl = mk("div", "c2-pf-nameline");
    nl.appendChild(name);
    var rankline = idb.querySelector(".pf-rankline");
    var grade = rankline && rankline.querySelector(":scope > .pf-grade");
    if (grade) nl.appendChild(grade);
    mid.appendChild(nl);

    var facts = hero.querySelector(".pf-facts");
    var posText = bodyText(origCard("position"));
    if (!posText && facts) {
      var pf = factByLabel(facts, "position");
      posText = pf ? norm((pf.querySelector(".pf-fact-val") || {}).textContent) : "";
    }
    if (posText) {
      var pos = mk("div", "c2-pf-pos");
      pos.textContent = posText;
      mid.appendChild(pos);
    }

    var officeBody = origCard("office");
    var officeText = bodyText(officeBody);
    var officeLink = officeBody && officeBody.querySelector("a[href*='office=']");
    if (!officeLink) officeLink = hero.querySelector(".pf-actions a.pf-btn[href*='office=']");
    var insigs = rankline ? rankline.querySelectorAll(":scope > .pf-insig-group, :scope > .pf-insig") : [];
    if (officeText || insigs.length) {
      var off = mk("div", "c2-pf-office");
      var seal = facts && facts.querySelector(".pf-fact-seal");
      if (seal) off.appendChild(seal); /* office seal from the Office fact */
      for (var s = 0; s < insigs.length; s++) off.appendChild(insigs[s]); /* insignia/flags: moved, tips stay */
      if (officeText) {
        var oa = mk(officeLink ? "a" : "span", "c2-pf-office-link");
        if (officeLink) oa.href = officeLink.getAttribute("href");
        var ot = mk("span", "c2-pf-office-name");
        ot.textContent = officeText;
        oa.appendChild(ot);
        if (officeLink) {
          var ch = mk("span", "c2-pf-chev");
          ch.setAttribute("aria-hidden", "true");
          ch.textContent = "\u203A";
          oa.appendChild(ch);
        }
        off.appendChild(oa);
      }
      mid.appendChild(off);
    }

    var motto = idb.querySelector(".pf-motto");
    if (motto) mid.appendChild(motto);
    top.appendChild(mid);

    /* right column: Reach out (existing action only) + Badges */
    var side = mk("div", "c2-pf-side");
    var reach = hero.querySelector(".pf-actions .pf-btn--primary");
    if (reach) {
      var rw = mk("div", "c2-pf-reach");
      rw.appendChild(reach);
      side.appendChild(rw);
    }
    var tags = idb.querySelector(".pf-tags");
    if (tags) {
      var bw = mk("div", "c2-pf-badges");
      var bl = mk("div", "c2-pf-badges-label");
      bl.textContent = "Badges";
      bw.appendChild(bl);
      bw.appendChild(tags);
      side.appendChild(bw);
    }
    top.appendChild(side);
    neo.appendChild(top);

    /* facts row */
    if (facts) {
      var row = mk("div", "c2-pf-facts");
      var branch = rankline && rankline.querySelector(".pf-branch");
      if (branch) {
        var bf = mk("div", "c2-pf-fact c2-pf-fact--branch");
        var bdt = mk("div", "c2-pf-flabel");
        bdt.textContent = "Branch";
        var bdd = mk("div", "c2-pf-fval");
        bdd.appendChild(branch);
        bf.appendChild(bdt);
        bf.appendChild(bdd);
        row.appendChild(bf);
      }
      var order = [["joined", "c2-pf-fact--joined"], ["service time", "c2-pf-fact--service"], ["uniform medal", "c2-pf-fact--medal"]];
      for (var o = 0; o < order.length; o++) {
        var f = factByLabel(facts, order[o][0]);
        if (!f) continue;
        var cell = mk("div", "c2-pf-fact " + order[o][1]);
        var dt = f.querySelector("dt");
        var lab = mk("div", "c2-pf-flabel");
        lab.textContent = dt ? norm(dt.textContent) : "";
        cell.appendChild(lab);
        var dd = f.querySelector("dd");
        if (dd) cell.appendChild(dd);
        row.appendChild(cell);
      }
      var mf = row.querySelector(".c2-pf-fact--medal");
      var medBody = origCard("uniform medal");
      var sub = mf && mf.querySelector(".pf-fact-sub");
      var fullName = sub ? norm(sub.textContent) : "";
      if (!fullName && medBody) fullName = norm((medBody.querySelector(".medal-name") || {}).textContent) || bodyText(medBody);
      fullName = fullName.replace(/\s*\([^()]*\)\s*$/, ""); /* mockup shows the medal name without its abbreviation */
      if (mf && fullName) {
        var mn = mk("span", "c2-pf-medal-name");
        mn.textContent = fullName;
        var mdd = mf.querySelector("dd");
        if (mdd) mdd.appendChild(mn);
      }
      if (row.children.length) neo.appendChild(row);
    }

    hero.classList.add("c2-orig-hide");
    root2.insertBefore(neo, hero);
    syncProfile(neo, hero);
  }

  /* Fit the full-body avatar inside the portrait frame like the mockup:
     character height ~87% of frame, top gap ~9%, horizontally centred on the character.
     Bounds come from the image's alpha channel (CORS-readable); falls back to CSS defaults. */
  var fitCache = {};
  function fitAvatar(frame) {
    var img = frame.querySelector("img");
    if (!img || frame.getAttribute("data-c2-fit") === "1") return;
    function measure(src, cb) {
      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function () {
        try {
          var nw = im.naturalWidth, nh = im.naturalHeight;
          var c = document.createElement("canvas");
          c.width = nw; c.height = nh;
          var ctx = c.getContext("2d");
          ctx.drawImage(im, 0, 0);
          var d = ctx.getImageData(0, 0, nw, nh).data;
          var x0 = nw, y0 = nh, x1 = -1, y1 = -1;
          for (var y = 0; y < nh; y++) for (var x = 0; x < nw; x++) {
            if (d[(y * nw + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
          if (x1 < 0) { cb(null); return; }
          cb([x0, y0, x1 + 1, y1 + 1], nw, nh);
        } catch (e) { cb(null); }
      };
      im.onerror = function () { cb(null); };
      im.src = src;
    }
    function apply() {
      var nw = img.naturalWidth, nh = img.naturalHeight;
      if (!nw || !nh) return;
      var key = img.src, bb = fitCache[key];
      if (bb === undefined) {
        fitCache[key] = null;
        measure(key, function (b) { fitCache[key] = b || null; if (b) apply(); });
        return;
      }
      if (!bb) return;
      var fw = frame.clientWidth, fh = frame.clientHeight;
      if (!fw || !fh) return;
      var cw = bb[2] - bb[0], ch = bb[3] - bb[1];
      var s = (0.87 * fh) / ch;
      if (cw * s > 0.84 * fw) s = (0.84 * fw) / cw;
      var ax = -(((bb[0] + bb[2]) / 2) - nw / 2) * s;
      var ay = 0.09 * fh - fh / 2 + (nh / 2) * s - bb[1] * s;
      img.style.setProperty("width", (nw * s).toFixed(1) + "px", "important");
      img.style.setProperty("height", (nh * s).toFixed(1) + "px", "important");
      frame.style.setProperty("--c2-ax", ax.toFixed(1) + "px");
      frame.style.setProperty("--c2-ay", ay.toFixed(1) + "px");
      frame.setAttribute("data-c2-fit", "1");
    }
    if (img.complete && img.naturalWidth) apply();
    else img.addEventListener("load", apply);
  }

  /* keep owner (s_id=858) hides/rename applied on moved nodes, and HCC badge placed */
  function syncProfile(neo, hero) {
    var fr = neo.querySelector(".c2-pf-ava");
    if (fr) fitAvatar(fr);
    var bw = neo.querySelector(".c2-pf-badges");
    if (bw) {
      var vis = false, bt = bw.querySelectorAll(".pf-tags .tag");
      for (var b = 0; b < bt.length; b++) {
        if (bt[b].offsetWidth > 0 && bt[b].offsetHeight > 0 && getComputedStyle(bt[b]).visibility !== "hidden") { vis = true; break; }
      }
      bw.classList.toggle("c2-empty", !vis);
    }
    if (isOwner()) {
      var g = neo.querySelector(".c2-pf-nameline > .pf-grade");
      if (g && /^ret$/i.test(norm(g.textContent))) g.classList.add("c2-owner-hide");
      var tg = neo.querySelectorAll(".c2-pf-badges .pf-tags .tag");
      for (var i = 0; i < tg.length; i++) {
        var tag = tg[i];
        var isA = tag.classList.contains("tag-grade") && low(tag.textContent) === "a";
        var isBlack = tag.classList.contains("tag-belts") &&
          (tag.classList.contains("belts--black") || /belts\/black\./i.test(String(tag.getAttribute("style") || "")));
        if (!isBlack && tag.classList.contains("tag-belts")) {
          try { isBlack = /belts\/black\./i.test(getComputedStyle(tag).backgroundImage || ""); } catch (e) {}
        }
        if (isA || isBlack) tag.classList.add("c2-owner-hide");
      }
      var mo = neo.querySelector(".pf-motto");
      if (mo && mottoText(mo) === "[USDF] SecDef") {
        var w = document.createTreeWalker(mo, NodeFilter.SHOW_TEXT, null), n;
        while ((n = w.nextNode())) {
          if (n.parentNode && n.parentNode.closest && n.parentNode.closest(".pf-sr")) continue;
          if (/\[USDF\]\s*SecDef/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\[USDF\]\s*SecDef/, "[USDF] Secretary of Defense");
        }
      }
    }
  }

  var queued = false;
  function run() {
    queued = false;
    if (!root.classList.contains("pts-beta")) return;
    try { enhanceRoster(); } catch (e) { if (window.console) console.error(e); }
    try { buildProfile(); } catch (e2) { if (window.console) console.error(e2); }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(run, 40);
  }
  function start() {
    run();
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
/* === end pts-concept2 === */


/* === pts-concept6: small "Test" toggle in the site footer for the concept
   preview. Off by default; reflects usdf-pts-concept2 in localStorage. === */
(function () {
  "use strict";
  var KEY = "usdf-pts-concept2";
  function isOn() {
    var m = /[?&]concept=([^&#]*)/.exec(location.search || "");
    if (m && (m[1] === "1" || m[1] === "0")) return m[1] === "1";
    try { return localStorage.getItem(KEY) === "on"; } catch (e) { return false; }
  }
  function add() {
    if (document.getElementById("pts-concept-test")) return;
    var host = document.querySelector("footer .container-fluid");
    if (!host) return;
    var on = isOn();
    var wrap = document.createElement("div");
    wrap.style.cssText = "text-align:center;margin:6px 0 2px;";
    var b = document.createElement("button");
    b.id = "pts-concept-test";
    b.type = "button";
    b.textContent = on ? "Test: ON" : "Test: OFF";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.title = "Try the new profile and roster card design";
    b.style.cssText = "font:600 11px/1 Inter,system-ui,sans-serif;padding:5px 10px;border-radius:999px;cursor:pointer;" +
      (on ? "background:#3c6b58;color:#fff;border:1px solid #4f8a72;" : "background:transparent;color:#9aa4ae;border:1px solid #4a525b;");
    b.addEventListener("click", function () {
      var next = !isOn();
      try { localStorage.setItem(KEY, next ? "on" : "off"); } catch (e) {}
      var s = (location.search || "").replace(/([?&])concept=[^&#]*&?/, "$1").replace(/[?&]$/, "");
      s += (s ? "&" : "?") + "concept=" + (next ? "1" : "0");
      location.href = location.pathname + s + (location.hash || "");
    });
    wrap.appendChild(b);
    host.appendChild(wrap);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add);
  else add();
})();
/* === end pts-concept6 === */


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
