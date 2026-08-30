const HOST_NAME = "com.asaptolya.youtube_downloader";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "DOWNLOAD_VIDEO") return;

  chrome.runtime.sendNativeMessage(
    HOST_NAME,
    { action: "download", url: message.url },
    (response) => {
      if (chrome.runtime.lastError) {
        sendResponse({
          ok: false,
          error: chrome.runtime.lastError.message
        });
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
