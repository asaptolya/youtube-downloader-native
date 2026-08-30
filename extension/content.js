(() => {
  "use strict";

  const BUTTON_ID = "local-ytdlp-native-button";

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

  function removeButton() {
    document.getElementById(BUTTON_ID)?.remove();
  }

  function createButton() {
    if (!isVideoPage()) {
      removeButton();
      return;
    }

    if (document.getElementById(BUTTON_ID) || !document.body) return;

    const button = document.createElement("button");
    button.id = BUTTON_ID;
    button.type = "button";
    button.textContent = "⬇ Скачать видео";

    Object.assign(button.style, {
      position: "fixed",
      right: "24px",
      bottom: "24px",
      zIndex: "2147483647",
      padding: "12px 18px",
      border: "none",
      borderRadius: "12px",
      background: "#ff0033",
      color: "#fff",
      font: "700 14px Arial, sans-serif",
      cursor: "pointer",
      boxShadow: "0 6px 24px rgba(0,0,0,.4)"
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

    document.body.appendChild(button);
  }

  createButton();
  setInterval(createButton, 1200);
  window.addEventListener("yt-navigate-finish", () => setTimeout(createButton, 400));
  window.addEventListener("popstate", () => setTimeout(createButton, 400));
})();
