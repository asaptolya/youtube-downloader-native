# YouTube Downloader — Chrome + Native Messaging

A lightweight Chrome extension that adds a collapsible **Download** panel to the right edge of YouTube and downloads videos using **yt-dlp** through Chrome Native Messaging.

> **Disclaimer**
>
> This project is intended for downloading your own videos or content that you have permission to download. Please respect YouTube's Terms of Service and copyright laws in your country.

---

## Features

- 🎥 Download YouTube videos from a compact, collapsible side panel
- ⚡ Uses the powerful `yt-dlp` backend
- 🖥️ No background server required
- 🚀 Native Messaging integration
- 🔒 No external APIs
- 📂 Automatically saves videos to your Downloads folder

---

## Requirements

- Python 3.10+
- Google Chrome
- yt-dlp
- FFmpeg

Install the required tools:

```bash
py -m pip install -U yt-dlp
winget install Gyan.FFmpeg
```

---

## Installation

### 1. Load the extension

Open:

```
chrome://extensions
```

Enable **Developer mode**.

Click **Load unpacked** and select the `extension` folder.

Chrome will generate an **Extension ID**. Copy it.

---

### 2. Install the Native Host

Open the `native_host` folder and run:

```
install_host.bat
```

Paste your Extension ID when prompted.

The installer will:

- build `native_host.exe`
- register it with Windows
- connect it to your Chrome extension

---

### 3. Restart Chrome

Close **all** Chrome windows and open Chrome again.

---

## Usage

1. Open any YouTube video.
2. Click the small **‹** tab at the right edge of the page to open the download panel.
3. Click **⬇ Скачать видео** (Download Video) to start the download.
4. Click the tab again (or click outside the panel) to close it. The tab is hidden in fullscreen.

Videos are saved to:

```
Downloads/YouTube
```

---

## How It Works

```
YouTube
      │
      ▼
Chrome Extension
      │
      ▼
Native Messaging Host
      │
      ▼
yt-dlp
      │
      ▼
Downloads/YouTube
```

Unlike HTTP-based solutions, this project **does not run a permanent local server**.

The Native Host is launched **only when the download button is pressed**, then exits automatically after starting the download.

---

## Uninstall

Run:

```
native_host/uninstall_host.bat
```

Then remove the extension from:

```
chrome://extensions
```

---

## License

MIT License