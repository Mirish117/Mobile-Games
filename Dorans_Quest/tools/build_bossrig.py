"""Cut the three boss sprites into animatable parts (cut-out / puppet animation).

For every part: a polygon (in the boss sprite's own pixels), a pivot, and a 'keep' polygon: the area of the
body that is hidden behind the part and must stay solid on the base layer (its colour is inpainted).
Outputs assets/bosses.png (+ a white copy is made at runtime for hit flashes) and js/bossrig.js.
Run from Dorans_Quest/:  python3 tools/build_bossrig.py
"""
import json, re
import numpy as np, cv2
from PIL import Image, ImageDraw

atlas = json.loads(re.search(r'=\s*(\{.*\});', open('js/atlas.js').read(), re.S).group(1))
sheet = Image.open('assets/sprites.png').convert('RGBA')

RIGS = {
    'warlord': {
        'cape':  dict(poly=[(0, 84), (30, 62), (62, 52), (84, 56), (90, 80), (86, 120), (78, 172), (0, 172)], pivot=(80, 58),
                      keep=[(70, 56), (92, 56), (92, 160), (70, 160)]),
        'legL':  dict(poly=[(92, 118), (148, 118), (150, 172), (78, 172), (84, 140)], pivot=(122, 118),
                      keep=[(92, 112), (150, 112), (150, 128), (92, 128)]),
        'legR':  dict(poly=[(150, 118), (192, 118), (198, 172), (150, 172)], pivot=(170, 118),
                      keep=[(150, 112), (190, 112), (190, 128), (150, 128)]),
        'fist':  dict(poly=[(60, 62), (100, 50), (114, 62), (112, 96), (100, 120), (68, 122), (58, 100)], pivot=(102, 58),
                      keep=[(94, 56), (114, 56), (114, 118), (94, 118)]),
        'axe':   dict(poly=[(176, 60), (204, 56), (220, 76), (230, 92), (230, 172), (200, 172), (198, 150), (206, 128), (192, 112), (180, 102), (170, 84)], pivot=(186, 66),
                      keep=[(170, 58), (196, 58), (196, 110), (172, 110)]),
        'head':  dict(poly=[(118, 0), (192, 0), (192, 28), (180, 48), (162, 58), (140, 58), (124, 46), (116, 24)], pivot=(152, 54),
                      keep=[(124, 38), (182, 38), (182, 58), (124, 58)]),
    },
    'wyvern': {
        'wing':  dict(poly=[(0, 0), (255, 0), (258, 30), (248, 72), (228, 86), (190, 90), (150, 94), (112, 108), (96, 104), (70, 84), (40, 80), (0, 40)], pivot=(238, 80),
                      keep=[(160, 90), (256, 82), (256, 118), (160, 118)]),
        'tail':  dict(poly=[(20, 177), (34, 150), (96, 124), (156, 104), (192, 116), (184, 140), (140, 150), (96, 166), (80, 177)], pivot=(186, 124),
                      keep=[(165, 108), (195, 108), (195, 140), (165, 140)]),
        'legB':  dict(poly=[(150, 134), (206, 128), (212, 177), (140, 177)], pivot=(186, 134),
                      keep=[(160, 126), (206, 126), (206, 142), (160, 142)]),
        'legF':  dict(poly=[(268, 112), (326, 108), (336, 177), (262, 177)], pivot=(292, 116),
                      keep=[(270, 104), (320, 104), (320, 124), (270, 124)]),
        'head':  dict(poly=[(298, 0), (402, 0), (402, 104), (336, 112), (304, 92), (288, 44)], pivot=(306, 88),
                      keep=[(288, 40), (330, 40), (330, 112), (296, 112)]),
        'jaw':   dict(poly=[(338, 66), (398, 60), (400, 98), (350, 100)], pivot=(344, 68), parent='head',
                      keep=[(338, 62), (360, 62), (360, 90), (338, 90)]),
    },
    'necro': {
        'sleeveL': dict(poly=[(0, 40), (30, 38), (34, 70), (32, 150), (14, 160), (0, 150)], pivot=(26, 50),
                        keep=[(18, 44), (34, 44), (34, 150), (18, 150)]),
        'armR':  dict(poly=[(60, 40), (92, 0), (92, 112), (66, 110), (60, 80)], pivot=(64, 58),
                      keep=[(56, 50), (70, 50), (70, 110), (56, 110)]),
        'hood':  dict(poly=[(20, 22), (50, 14), (76, 26), (74, 64), (62, 80), (34, 80), (22, 62)], pivot=(48, 78),
                      keep=[(30, 58), (66, 58), (66, 82), (30, 82)]),
    },
}
ORDER = {  # back to front; 'base' is the body
    'warlord': ['cape', 'legL', 'legR', 'base', 'head', 'fist', 'axe'],
    'wyvern': ['wing', 'tail', 'legB', 'base', 'legF', 'head', 'jaw'],
    'necro': ['sleeveL', 'base', 'hood', 'armR'],
}

def mask(size, poly):
    m = Image.new('L', (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in poly], fill=255)
    return np.array(m.resize(size, Image.LANCZOS)).astype(np.float32) / 255

out_imgs, rig = [], {}
for boss, parts in RIGS.items():
    x, y, w, h, fx = atlas[boss][0]
    src = np.array(sheet.crop((x, y, x + w, y + h))).astype(np.float32)
    if boss == 'wyvern':  # the concept art stands it on a strip of grass, with sheet background between the legs: remove both
        R, G, B = src[:, :, 0], src[:, :, 1], src[:, :, 2]; yy = np.arange(h)[:, None] * np.ones((1, w))
        grass = (G > B + 25) & (G > R * 0.75) & (yy >= 150)
        xx = np.ones((h, 1)) * np.arange(w)[None, :]
        sky = (B > R + 12) & (B > G) & (np.maximum(np.maximum(R, G), B) - np.minimum(np.minimum(R, G), B) < 70) & (((yy >= 140) & (xx > 190)) | ((yy < 88) & (xx < 228)))  # between the legs and the wing fingers; not the tail
        navy = (B >= 78) & (B > R + 30) & (B > G + 18) & (R < 85) & (G < 95)  # the sheet's backdrop colour
        al = np.where(grass | sky | navy | (yy >= 171), 0, src[:, :, 3]).astype(np.uint8)
        n, lab, stats, _ = cv2.connectedComponentsWithStats((al > 40).astype(np.uint8), 8)
        big = np.zeros(n, bool); big[1:] = stats[1:, cv2.CC_STAT_AREA] >= 40
        src[:, :, 3] = np.where(big[lab], al, 0).astype(np.float32)
    alpha = src[:, :, 3] / 255
    base = src.copy(); cut_any = np.zeros((h, w), np.float32); keep_any = np.zeros((h, w), np.float32)
    claimed = np.zeros((h, w), np.float32)
    entries = {}
    # later parts in ORDER are in front: they claim pixels first
    for name in reversed([n for n in ORDER[boss] if n != 'base']):
        p = parts[name]
        if p.get('parent'): m = mask((w, h), p['poly'])  # child parts are cut out of their parent below
        else: m = mask((w, h), p['poly']) * (1 - claimed); claimed = np.clip(claimed + m, 0, 1)
        img = src.copy(); img[:, :, 3] = src[:, :, 3] * m
        ys, xs = np.where(img[:, :, 3] > 8)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        entries[name] = dict(img=Image.fromarray(img[y0:y1, x0:x1].astype(np.uint8), 'RGBA'), off=[int(x0), int(y0)], pivot=list(p['pivot']), parent=p.get('parent'))
        if p.get('parent'): continue
        cut_any = np.maximum(cut_any, m); keep_any = np.maximum(keep_any, mask((w, h), p['keep']) * m)
    # children (jaw) are removed from their parent image
    for name, e in entries.items():
        if e['parent']:
            par = entries[e['parent']]; a = np.array(par['img']).astype(np.float32)
            cm = mask((w, h), RIGS[boss][name]['poly'])[par['off'][1]:par['off'][1] + a.shape[0], par['off'][0]:par['off'][0] + a.shape[1]]
            km = mask((w, h), RIGS[boss][name]['keep'])[par['off'][1]:par['off'][1] + a.shape[0], par['off'][0]:par['off'][0] + a.shape[1]]
            a[:, :, :3] = a[:, :, :3] * (1 - 0.6 * (cm * km)[..., None]); a[:, :, 3] = a[:, :, 3] * np.clip(1 - cm + cm * km, 0, 1)
            par['img'] = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    # base: remove cut pixels except the 'keep' areas, whose colour is inpainted (and shaded: it sits behind)
    shade = cv2.GaussianBlur(cut_any * keep_any, (0, 0), 1.2)
    base[:, :, :3] = src[:, :, :3] * (1 - 0.5 * shade[..., None])  # hidden areas keep their pixels, in shadow
    base[:, :, 3] = src[:, :, 3] * np.clip(1 - cut_any + keep_any, 0, 1)
    entries['base'] = dict(img=Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGBA'), off=[0, 0], pivot=[w / 2, h], parent=None)
    rig[boss] = dict(w=w, h=h, footX=fx, order=ORDER[boss], parts={})
    for name, e in entries.items():
        out_imgs.append((boss, name, e))

# shelf-pack
W = 1024; x = y = rowh = 0; placed = []
for boss, name, e in sorted(out_imgs, key=lambda t: -t[2]['img'].height):
    iw, ih = e['img'].size
    if x + iw + 2 > W: x = 0; y += rowh; rowh = 0
    placed.append((boss, name, e, x + 1, y + 1)); x += iw + 2; rowh = max(rowh, ih + 2)
H = y + rowh
png = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for boss, name, e, px, py in placed:
    png.alpha_composite(e['img'], (px, py))
    iw, ih = e['img'].size
    rig[boss]['parts'][name] = dict(src=[px, py, iw, ih], off=e['off'], pivot=[round(v, 1) for v in e['pivot']], parent=e['parent'])
png.save('assets/bosses.png', optimize=True)
open('js/bossrig.js', 'w').write('/* generated by tools/build_bossrig.py: boss cut-out parts. src=[x,y,w,h] in bosses.png, off=top-left in the boss sprite, pivot in boss sprite pixels */\nconst BOSS_RIG = ' + json.dumps(rig, separators=(',', ':')) + ';\n')
print('bosses.png', W, H, {b: list(r['parts']) for b, r in rig.items()})
