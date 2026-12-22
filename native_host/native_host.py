import json
import os
import shutil
import struct
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse


def read_message():
    raw_length = sys.stdin.buffer.read(4)
    if len(raw_length) != 4:
        return None

    message_length = struct.unpack("<I", raw_length)[0]
    raw_message = sys.stdin.buffer.read(message_length)

    if len(raw_message) != message_length:
        return None

    return json.loads(raw_message.decode("utf-8"))


def send_message(message):
    encoded = json.dumps(message, ensure_ascii=False).encode("utf-8")
    sys.stdout.buffer.write(struct.pack("<I", len(encoded)))
    sys.stdout.buffer.write(encoded)
    sys.stdout.buffer.flush()


def is_allowed_youtube_url(url):
    try:
        parsed = urlparse(url)
        return (
            parsed.scheme in {"http", "https"}
            and parsed.hostname in {
                "youtube.com",
                "www.youtube.com",
                "m.youtube.com",
                "music.youtube.com",
                "youtu.be",
            }
        )
    except Exception:
        return False


def find_program(name):
    value = shutil.which(name)
    if value:
        return value

    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        candidate = (
            Path(local_app_data)
            / "Programs"
            / "Python"
        )
        if candidate.exists():
            matches = list(candidate.glob(f"Python*/Scripts/{name}.exe"))
            if matches:
                return str(sorted(matches)[-1])

    return None


QUALITY_CAPS = {"360", "480", "720", "1080", "1440", "2160"}


def start_download(url, quality="best"):
    if not is_allowed_youtube_url(url):
        return {"ok": False, "error": "Некорректная ссылка YouTube."}

    if not isinstance(quality, str) or (quality != "best" and quality not in QUALITY_CAPS):
        return {"ok": False, "error": "Выберите одно из предложенных качеств видео."}

    yt_dlp = find_program("yt-dlp")
    if not yt_dlp:
        return {
            "ok": False,
            "error": "yt-dlp не найден. Выполни: py -m pip install -U yt-dlp"
        }

    download_folder = Path.home() / "Downloads" / "YouTube"
    download_folder.mkdir(parents=True, exist_ok=True)

    if quality == "best":
        selector = "bv*+ba/b"
        filename = "%(title)s [%(id)s].%(ext)s"
    else:
        selector = f"bv*[height<={quality}]+ba/b[height<={quality}]"
        filename = "%(title)s [%(id)s] [%(height)sp].%(ext)s"
    output_template = str(download_folder / filename)

    command = [
        yt_dlp,
        "--no-playlist",
        "-f", selector,
        "--merge-output-format", "mp4",
        "--windows-filenames",
        "-o", output_template,
        url,
    ]

    creation_flags = 0
    if os.name == "nt":
        creation_flags = (
            subprocess.CREATE_NEW_PROCESS_GROUP
            | subprocess.DETACHED_PROCESS
            | subprocess.CREATE_NO_WINDOW
        )

    subprocess.Popen(
        command,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=creation_flags,
        close_fds=True,
    )

    return {
        "ok": True,
        "folder": str(download_folder),
    }


def main():
    try:
        message = read_message()
        if not message:
            return

        action = message.get("action")
        if action not in ("download", "download_with_quality"):
            send_message({"ok": False, "error": "Неизвестная команда."})
            return

        quality = message.get("quality", "best" if action == "download" else None)
        send_message(start_download(str(message.get("url", "")).strip(), quality))
    except Exception as error:
        send_message({"ok": False, "error": str(error)})


if __name__ == "__main__":
    main()
