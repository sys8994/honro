"""Register the complete cliff and its separate water curtain in their common camera."""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parents[1] / 'assets'
for name, source in [('fall_gate','fall-gate'),('fall_veil','fall-curtain')]:
    part=Image.open(assets/'source/act1'/f'{source}.webp').convert('RGBA')
    part.thumbnail((1080,1080) if name=='fall_gate' else (800,400),Image.Resampling.LANCZOS)
    target=assets/'props'/f'{name}.webp'
    temp=target.with_suffix('.tmp.webp')
    part.save(temp,quality=88,method=6)
    temp.replace(target)
