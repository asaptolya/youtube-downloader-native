(() => {
  "use strict";

  const BUTTON_ID = "local-ytdlp-native-button";
  const PANEL_ID = "local-ytdlp-native-panel";
  let currentUrl = "";
  let closePanel = null;

  function isVideoPage() {
    return (
      (location.pathname === "/watch" &&
       new URLSearchParams(location.search).has("v")) ||
      location.pathname.startsWith("/shorts/")
    );
  }

  function getVideoUrl() {
    if (location.pathname.startsWith("/shorts/")) {
      const videoId = location.pathname.split("/")[2];
      if (!videoId) throw new Error("Не удалось определить Shorts.");
      return `https://www.youtube.com/watch?v=${videoId}`;
    }

    const videoId = new URLSearchParams(location.search).get("v");
    if (!videoId) throw new Error("Не удалось определить видео.");
    return `https://www.youtube.com/watch?v=${videoId}`;
  }

  function notify(text) {
    const old = document.getElementById("local-ytdlp-native-toast");
    old?.remove();

    const toast = document.createElement("div");
    toast.id = "local-ytdlp-native-toast";
    toast.textContent = text;

    Object.assign(toast.style, {
      position: "fixed",
      right: "24px",
      bottom: "82px",
      zIndex: "2147483647",
      maxWidth: "360px",
      padding: "12px 16px",
      borderRadius: "12px",
      background: "#202124",
      color: "#fff",
      font: "14px Arial, sans-serif",
      boxShadow: "0 8px 30px rgba(0,0,0,.45)"
    });

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  function removePanel() {
    document.getElementById(PANEL_ID)?.remove();
    document.getElementById(BUTTON_ID)?.remove();
    currentUrl = "";
    closePanel = null;
  }

  function createPanel() {
    if (!isVideoPage() || document.fullscreenElement) {
      removePanel();
      return;
    }

    if (!document.body) return;
    if (document.getElementById(PANEL_ID) && currentUrl !== location.href) {
      closePanel?.();
      currentUrl = location.href;
    }
    if (document.getElementById(PANEL_ID)) return;
    document.getElementById(BUTTON_ID)?.remove();
    currentUrl = location.href;

    const host = document.createElement("div");
    host.id = PANEL_ID;
    Object.assign(host.style, {
      position: "fixed",
      right: "0",
      top: "42%",
      transform: "translateY(-50%)",
      zIndex: "2147483646",
      maxWidth: "calc(100vw - 8px)"
    });
    const root = host.attachShadow({ mode: "open" });
    const shell = document.createElement("div");
    Object.assign(shell.style, {
      display: "flex",
      alignItems: "center",
      font: "14px Arial, sans-serif",
      color: "#f1f1f1"
    });

    const tab = document.createElement("button");
    tab.type = "button";
    tab.title = "Открыть панель скачивания";
    tab.setAttribute("aria-label", tab.title);
    tab.setAttribute("aria-expanded", "false");
    tab.textContent = "‹";
    Object.assign(tab.style, {
      boxSizing: "border-box",
      flex: "0 0 28px",
      width: "28px",
      height: "56px",
      padding: "0",
      border: "1px solid #515151",
      borderRight: "0",
      borderRadius: "10px 0 0 10px",
      background: "#252525",
      color: "#f1f1f1",
      font: "700 26px Arial, sans-serif",
      cursor: "pointer",
      boxShadow: "-2px 2px 12px rgba(0,0,0,.24)"
    });

    const card = document.createElement("div");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Панель скачивания видео");
    Object.assign(card.style, {
      boxSizing: "border-box",
      display: "none",
      width: "min(240px, calc(100vw - 40px))",
      padding: "14px",
      border: "1px solid #515151",
      borderRight: "0",
      borderRadius: "12px 0 0 12px",
      background: "#202124",
      boxShadow: "-6px 6px 24px rgba(0,0,0,.35)"
    });
    const heading = document.createElement("div");
    heading.textContent = "YouTube Downloader";
    Object.assign(heading.style, {
      font: "700 13px Arial, sans-serif",
      marginBottom: "12px",
      color: "#f1f1f1"
    });

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "⬇ Скачать видео";
    Object.assign(button.style, {
      boxSizing: "border-box",
      width: "100%",
      padding: "11px 8px",
      border: "none",
      borderRadius: "8px",
      background: "#ff0033",
      color: "#fff",
      font: "700 14px Arial, sans-serif",
      cursor: "pointer"
    });

    let expanded = false;
    function setExpanded(value) {
      expanded = value;
      card.style.display = value ? "block" : "none";
      tab.textContent = value ? "›" : "‹";
      tab.title = value ? "Закрыть панель скачивания" : "Открыть панель скачивания";
      tab.setAttribute("aria-label", tab.title);
      tab.setAttribute("aria-expanded", String(value));
      if (!value && root.activeElement === button) tab.focus();
    }
    closePanel = () => setExpanded(false);
    tab.addEventListener("click", () => setExpanded(!expanded));
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && expanded) {
        event.preventDefault();
        event.stopPropagation();
        setExpanded(false);
        tab.focus();
      }
    });

    button.addEventListener("click", async () => {
      const originalText = button.textContent;

      try {
        button.disabled = true;
        button.textContent = "Запускаю…";
        button.style.opacity = "0.7";

        const response = await chrome.runtime.sendMessage({
          type: "DOWNLOAD_VIDEO",
          url: getVideoUrl()
        });

        if (!response?.ok) {
          throw new Error(response?.error || "Неизвестная ошибка.");
        }

        button.textContent = "✓ Загрузка началась";
        notify(`Сохраняется в: ${response.folder}`);
      } catch (error) {
        button.textContent = "Ошибка";
        notify(error?.message || String(error));
      } finally {
        setTimeout(() => {
          button.disabled = false;
          button.textContent = originalText;
          button.style.opacity = "1";
        }, 2500);
      }
    });

    card.append(heading, button);
    shell.append(tab, card);
    root.append(shell);
    document.body.appendChild(host);
  }

  document.addEventListener("pointerdown", (event) => {
    const host = document.getElementById(PANEL_ID);
    if (host && !event.composedPath().includes(host)) closePanel?.();
  }, true);
  document.addEventListener("fullscreenchange", createPanel);
  createPanel();
  setInterval(createPanel, 1200);
  window.addEventListener("yt-navigate-finish", createPanel);
  window.addEventListener("popstate", createPanel);
})();
