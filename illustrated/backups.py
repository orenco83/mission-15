"""Create lossless iOS sheets directly from the original vector poses."""
from pathlib import Path
from PIL import Image
from render import base_frame
from movements import moves, frame

for name in [*moves, "push-ups", "squats"]:
    draw = frame if name in moves else base_frame
    sheet = Image.new("RGB", (384*5, 240*8))
    for i in range(40):
        pose = draw(name, i/40).resize((384,240), Image.Resampling.BOX)
        sheet.paste(pose, (384*(i%5),240*(i//5)))
    sheet.save(Path(__file__).with_name(name+".webp"), lossless=True, method=2)
