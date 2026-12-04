"""Encode displayed browser frames and preserve their original transport timestamps."""

from base64 import b64decode
from contextlib import contextmanager
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory


@contextmanager
def record(page, path):
    frames = []
    cdp = page.context.new_cdp_session(page)

    def receive(event):
        cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})
        frames.append((event["metadata"]["timestamp"], b64decode(event["data"])))

    cdp.on("Page.screencastFrame", receive)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92})
    try:
        yield
    finally:
        cdp.send("Page.stopScreencast")
        cdp.detach()
        if len(frames) >= 3:
            encode(path, frames)
    if len(frames) < 3:
        raise RuntimeError(f"Only {len(frames)} displayed frames received for {path.name}")


def encode(path, frames):
    frames.sort(key=lambda frame: frame[0])
    started_at, _ = frames[0]
    with TemporaryDirectory(prefix="seolo-v31-cast-") as temporary:
        folder = Path(temporary)
        index = []
        for i, (instant, image) in enumerate(frames):
            file = f"{i:05d}.jpg"
            (folder / file).write_bytes(image)
            index.extend([f"file '{file}'", "option framerate 1000"])
            if i + 1 < len(frames):
                index.append(f"duration {max(.001, frames[i + 1][0] - instant):.6f}")
        (folder / "frames.txt").write_text("\n".join(index) + "\n", encoding="utf-8")
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(folder / "frames.txt"),
            "-vf", "fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2", "-c:v", "libx264", "-threads", "2", "-preset", "fast",
            "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "faststart", str(path),
        ], check=True)
    frames_metadata = {
        "clock": "Chromium Page.screencastFrame metadata, UNIX seconds",
        "firstUnixSeconds": started_at,
        "movieFrameRate": 30,
        "receivedFrames": len(frames),
        "relativeSeconds": [round(instant - started_at, 6) for instant, _ in frames],
    }
    path.with_suffix(".timing.json").write_text(json.dumps(frames_metadata, indent=2) + "\n", encoding="utf-8")
