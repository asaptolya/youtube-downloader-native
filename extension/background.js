const HOST_NAME = "com.asaptolya.youtube_downloader";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "DOWNLOAD_VIDEO") return;

  const quality = message.quality === undefined ? "best" : message.quality;
  const action = quality === "best" ? "download" : "download_with_quality";
  chrome.runtime.sendNativeMessage(
    HOST_NAME,
    { action, url: message.url, quality },
    (response) => {
      if (chrome.runtime.lastError) {
        sendResponse({
          ok: false,
          error: chrome.runtime.lastError.message
        });
        return;
      }

      if (action === "download_with_quality" && response?.error === "Неизвестная команда.") {
        sendResponse({ ok: false, error: "Обновите локальную программу загрузки, чтобы выбрать качество." });
        return;
      }

      sendResponse(response ?? {
        ok: false,
        error: "Локальная программа не ответила."
      });
    }
  );

  return true;
});
