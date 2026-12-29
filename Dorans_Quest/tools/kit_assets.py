"""Prepare the DORAN Level Kit art for the game: run with the unzipped kit's stages/ folder.
far.png -> assets/kit/<w>/far.jpg ; midground.png -> mid.webp ; tiles.png -> tiles.png (normalised:
top tiles cropped to their opaque area and stretched to 64x64 so rows join without seams)."""
import sys, os, numpy as np
from PIL import Image, ImageEnhance
TONE = {'frost': (0.8, 1.12, 1.1)}  # brightness, contrast, saturation per world (glacier art is very bright under bloom)
src, out = sys.argv[1], sys.argv[2]
for w in sorted(os.listdir(src)):
    d = os.path.join(src, w)
    if not os.path.isdir(d): continue
    o = os.path.join(out, w); os.makedirs(o, exist_ok=True)
    far = Image.open(os.path.join(d, 'far.png')).convert('RGB')
    b, c, sa = TONE.get(w, (1, 1, 1))
    far = ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(far).enhance(b)).enhance(c)).enhance(sa)
    far.save(os.path.join(o, 'far.jpg'), quality=86, optimize=True, progressive=True)
    mid = Image.open(os.path.join(d, 'midground.png')).convert('RGBA')
    if w in TONE: al = mid.getchannel('A'); mid = ImageEnhance.Brightness(mid.convert('RGB')).enhance(TONE[w][0] * 0.95).convert('RGBA'); mid.putalpha(al)
    mid.save(os.path.join(o, 'mid.webp'), quality=82, method=6)
    t = Image.open(os.path.join(d, 'tiles.png')).convert('RGBA'); res = Image.new('RGBA', (320, 64))
    for i in range(5):
        c = t.crop((i * 64, 0, i * 64 + 64, 64)); a = np.array(c)[:, :, 3]
        cols = np.where((a > 128).mean(0) > 0.5)[0]; rows = np.where((a > 40).mean(1) > 0.3)[0]
        if i == 3: res.paste(c, (192, 0)); continue          # wall: opaque, as is
        c = c.crop((cols.min(), rows.min(), cols.max() + 1, rows.max() + 1)).resize((64, 64), Image.LANCZOS)
        res.paste(c, (i * 64, 0))
    res.save(os.path.join(o, 'tiles.png'), optimize=True)
    print(w, *(f"{f}:{os.path.getsize(os.path.join(o, f)) // 1024}KB" for f in ('far.jpg', 'mid.webp', 'tiles.png')))
