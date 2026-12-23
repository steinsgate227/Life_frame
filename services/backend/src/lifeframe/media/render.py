"""Render a short silent montage from ordered local assets."""
import subprocess
from pathlib import Path

from imageio_ffmpeg import get_ffmpeg_exe

from lifeframe.core.config import settings
from lifeframe.modules.assets.models import Asset
from lifeframe.modules.projects.schemas import Studio


def render(clips: list[Asset], studio: Studio, output: Path):
    width, height = {"16:9": (1280, 720), "9:16": (720, 1280), "1:1": (720, 720)}[studio.ratio]
    args = [get_ffmpeg_exe(), "-nostdin", "-loglevel", "error", "-filter_complex_threads", "2"]
    filters = []
    total = studio.duration * 24
    for i, asset in enumerate(clips):
        path = settings.storage_root / asset.storage_key
        frames = (i + 1) * total // len(clips) - i * total // len(clips)
        fmt = {".mp4": "mov", ".mov": "mov", ".webm": "matroska"}.get(path.suffix, "image2")
        args.extend(["-threads", "1", "-protocol_whitelist", "file", "-f", fmt, "-i", str(path)])
        filters.append(
            f"[{i}:v:0]setpts=PTS-STARTPTS,fps=24,"
            f"scale={width}:{height}:force_original_aspect_ratio=decrease,"
            f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,"
            f"tpad=stop_mode=clone:stop={frames},trim=end_frame={frames},setpts=N/(24*TB)[v{i}]"
        )
    inputs = "".join(f"[v{i}]" for i in range(len(clips)))
    filters.append(f"{inputs}concat=n={len(clips)}:v=1:a=0[out]")
    subprocess.run(args + ["-filter_complex", ";".join(filters), "-map", "[out]", "-an",
                    "-c:v", "libx264", "-threads", "3", "-preset", "veryfast",
                    "-movflags", "+faststart", "-y", str(output)], check=True, timeout=180)
