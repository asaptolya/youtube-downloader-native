(() => {
  "use strict";

  const id = "local-ytdlp-inline-action";
  const groupSelector = [
    "segmented-like-dislike-button-view-model",
    "yt-segmented-like-dislike-button-view-model",
    "ytd-segmented-like-dislike-button-renderer",
    ".ytSegmentedLikeDislikeButtonViewModelHost",
    ".YtSegmentedLikeDislikeButtonViewModelHost"
  ].join(",");
  const menuLabel = "Выбрать качество скачивания";
  const heights = ["2160", "1440", "1080", "720", "480", "360"];
  let boundVideo = "";
  let compact = false;
  let open = false;
  let sending = false;
  let generation = 0;
  let syncTimer = 0;

  const host = document.createElement("div");
  host.id = id;
  const root = host.attachShadow({mode: "open"});
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host { all: initial; display: inline-flex !important; flex: 0 0 auto; align-self: center; margin-inline-end: 8px; vertical-align: middle; }
    :host([data-short]) { display:flex !important; justify-content:center; margin:0 auto 6px; }
    *, *::before, *::after { box-sizing:border-box; }
    button, select, label, p { font:500 14px/1.35 Roboto, Arial, sans-serif; }
    button { cursor:pointer; }
    #trigger { display:inline-flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; height:36px; padding:0 14px; border:0; border-radius:999px; background:linear-gradient(180deg,#ef3447,#ce1232); color:#fff; font-weight:650; box-shadow:inset 0 1px 0 rgba(255,255,255,.24),0 2px 5px rgba(0,0,0,.28); }
    #trigger:hover, #trigger[aria-expanded="true"] { background:linear-gradient(180deg,#ff4257,#dc143a); }
    #trigger:active { transform:translateY(1px); box-shadow:inset 0 1px 3px rgba(0,0,0,.24); }
    :host([data-short]) #trigger { width:36px; padding:0; }
    :host([data-short]) .caption { display:none; }
    @media (max-width:900px) { #trigger { width:36px; padding:0; } .caption {display:none;} }
    #menu { position:fixed; inset:auto; z-index:2147483647; margin:0; padding:13px; width:min(212px,calc(100vw - 16px)); max-height:calc(100vh - 16px); overflow:auto; border:1px solid #48484a; border-radius:15px; background:#202124; color:#f5f5f5; box-shadow:0 8px 24px #0005; color-scheme:dark; }
    #menu[hidden] { display:none; }
    label { display:block; margin-bottom:6px; color:#eeeeef; }
    select, #download { display:block; width:100%; min-height:36px; padding:6px 10px; border-radius:9px; }
    select { background:#323235; color:white; border:1px solid #67676b; }
    #download { margin-top:10px; border:0; background:#cd1632; color:white; font-weight:650; }
    #download:disabled { opacity:.65; cursor:default; }
    button:focus-visible,select:focus-visible { outline:2px solid #68aeff; outline-offset:2px; }
    p { margin:8px 0 0; font-size:12px; overflow-wrap:anywhere; }
    p:empty { display:none; }
  `);
  root.adoptedStyleSheets = [sheet];
  function elem(tag, text) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  }
  const trigger = elem("button");
  trigger.type = "button";
  trigger.id = "trigger";
  trigger.title = menuLabel;
  trigger.setAttribute("aria-label", menuLabel);
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-controls", "menu");
  trigger.setAttribute("aria-expanded", "false");
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  icon.setAttribute("width","18");
  icon.setAttribute("height","18");
  icon.setAttribute("viewBox","0 0 24 24");
  icon.setAttribute("aria-hidden","true");
  const path = document.createElementNS(ns,"path");
  path.setAttribute("d","M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4");
  path.setAttribute("fill","none");
  path.setAttribute("stroke","currentColor");
  path.setAttribute("stroke-width","2");
  path.setAttribute("stroke-linecap","round");
  path.setAttribute("stroke-linejoin","round");
  icon.append(path);
  const caption = elem("span", "Скачать");
  caption.className = "caption";
  trigger.append(icon, caption);

  const menu = elem("div");
  menu.id = "menu";
  menu.setAttribute("popover", "manual");
  menu.setAttribute("role", "dialog");
  menu.setAttribute("aria-label", menuLabel);
  menu.hidden = true;
  const label = elem("label", "Качество");
  label.htmlFor = "quality";
  const select = elem("select");
  select.id = "quality";
  for (const value of ["best", ...heights]) {
    const option = elem("option", value === "best" ? "Лучшее доступное" : "До " + value + "p");
    option.value = value;
    select.append(option);
  }
  const download = elem("button", "Скачать видео");
  download.type = "button";
  download.id = "download";
  const status = elem("p");
  status.setAttribute("role","status");
  menu.append(label, select, download, status);
  root.append(trigger, menu);

  function video() {
    const short = location.pathname.match(/^\/shorts\/([^/?#]+)/);
    const videoId = short ? short[1] : location.pathname === "/watch"
      ? new URLSearchParams(location.search).get("v") : null;
    if (!videoId || !/^[A-Za-z0-9_-]+$/.test(videoId)) return null;
    return {url: "https://www.youtube.com/watch?v=" + videoId, short: Boolean(short)};
  }
  function shown(el) {
    return el && !el.closest("[hidden], [aria-hidden='true']") && el.getClientRects().length > 0;
  }
  function watchTarget() {
    const selectors = [
      "ytd-watch-metadata #top-level-buttons-computed",
      "ytd-video-primary-info-renderer #top-level-buttons-computed",
      "ytd-watch-metadata #actions", "ytd-watch-metadata #actions-inner",
      "ytd-video-primary-info-renderer #menu"
    ];
    for (const sel of selectors) {
      for (const row of document.querySelectorAll(sel)) {
        if (!shown(row)) continue;
        let group = row.querySelector(groupSelector);
        if (!group) {
          const like = row.querySelector("like-button-view-model, #like-button, ytd-toggle-button-renderer, button[aria-label^='Like' i], button[aria-label*='нравится' i]");
          if (like) group = like.closest(groupSelector) || like.closest("ytd-toggle-button-renderer, like-button-view-model, yt-button-view-model") || like;
        }
        if (!group || !row.contains(group) || !shown(group)) continue;
        // Insert before the whole pill, never between its like and dislike halves.
        if (row.id === "top-level-buttons-computed") {
          let wrapper = group;
          while (wrapper.parentElement && wrapper.parentElement !== row && wrapper.parentElement.children.length === 1) wrapper = wrapper.parentElement;
          group = wrapper;
        }
        return {parent: group.parentElement, before: group};
      }
    }
    return null;
  }
  function shortsTarget() {
    const active = Array.from(document.querySelectorAll("ytd-reel-video-renderer[is-active], ytd-reel-video-renderer[active]")).find(shown);
    if (!active) return null;
    for (const sel of ["#actions", "#shorts-action-buttons", "reel-action-bar-view-model", "#metadata-container"]) {
      const parent = active.querySelector(sel);
      if (shown(parent)) return {parent, before: Array.from(parent.children).find(el => el !== host) || null};
    }
    return null;
  }

  function placeMenu() {
    if (!open || !host.isConnected) return;
    const r = trigger.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) { closeMenu(); return; }
    const m = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left, innerWidth - m.width - 8));
    const top = r.bottom + 6 + m.height <= innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - m.height - 6);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
  }
  function closeMenu(focus = false) {
    if (!open) return;
    open = false;
    if (menu.hidePopover && menu.matches(":popover-open")) menu.hidePopover();
    menu.hidden = true;
    trigger.setAttribute("aria-expanded","false");
    if (focus && host.isConnected) trigger.focus({preventScroll:true});
  }
  function openMenu() {
    if (open) { closeMenu(true); return; }
    if (!video() || document.fullscreenElement || !host.isConnected) return;
    open = true;
    menu.hidden = false;
    if (menu.showPopover) menu.showPopover();
    trigger.setAttribute("aria-expanded","true");
    placeMenu();
    select.focus({preventScroll:true});
  }
  function resetState() {
    generation++;
    sending = false;
    download.disabled = false;
    download.textContent = "Скачать видео";
    status.textContent = "";
    closeMenu();
  }
  function sync() {
    const info = video();
    if (!info || document.fullscreenElement) {
      if (boundVideo || host.isConnected) {
        resetState(); host.remove(); boundVideo = "";
      }
      return;
    }
    if (boundVideo !== info.url || compact !== info.short) {
      resetState(); boundVideo = info.url; compact = info.short;
      host.toggleAttribute("data-short", compact);
    }
    const at = compact ? shortsTarget() : watchTarget();
    if (!at) { if (host.isConnected) { closeMenu(); host.remove(); } return; }
    if (host.parentElement !== at.parent || host.nextElementSibling !== at.before) {
      closeMenu();
      at.parent.insertBefore(host, at.before);
    }
  }
  function schedule() {
    if (syncTimer) return;
    syncTimer = setTimeout(() => { syncTimer = 0; sync(); }, 0);
  }
  trigger.addEventListener("click", openMenu);
  download.addEventListener("click", async () => {
    const info = video();
    if (sending || !info || info.url !== boundVideo || !open) return;
    const token = generation;
    sending = true;
    download.disabled = true;
    download.textContent = "Запускаю…";
    status.textContent = "";
    try {
      const result = await chrome.runtime.sendMessage({ type: "DOWNLOAD_VIDEO", url: info.url, quality: select.value });
      if (token !== generation) return;
      if (!result?.ok) throw new Error(result?.error || "Не удалось запустить загрузку.");
      status.textContent = result.folder ? "Сохраняется в: " + result.folder : "Загрузка началась.";
    } catch (error) {
      if (token === generation) status.textContent = error?.message || String(error);
    } finally {
      if (token === generation) {
        sending = false; download.disabled = false; download.textContent = "Скачать видео";
        placeMenu();
      }
    }
  });
  select.addEventListener("change", () => { status.textContent = ""; placeMenu(); });
  document.addEventListener("pointerdown", e => {
    if (open && !e.composedPath().includes(host)) closeMenu();
  }, true);
  document.addEventListener("keydown", e => {
    if (open && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
  }, true);
  window.addEventListener("resize", placeMenu);
  document.addEventListener("scroll", placeMenu, {capture:true,passive:true});
  window.addEventListener("yt-navigate-finish", schedule);
  window.addEventListener("popstate", schedule);
  document.addEventListener("fullscreenchange", sync);
  sync();
  setInterval(sync, 1250);
})();
