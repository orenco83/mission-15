"""Build 40-frame WebP sheets from the original review loops with FFmpeg."""
from pathlib import Path
import subprocess

for video in sorted(Path(__file__).parent.glob("*.mp4")):
    if video.stem == "jumping-jacks":
        continue
    duration = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "csv=p=0", str(video)], text=True).strip()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(video),
                    "-vf", f"fps=40/{duration},scale=384:240,tile=5x8",
                    "-frames:v", "1", "-quality", "76", str(video.with_suffix(".webp"))],
                   check=True)
    print(video.stem, duration)
