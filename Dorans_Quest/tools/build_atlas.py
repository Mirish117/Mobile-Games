import sys, json; sys.path.insert(0,'tools')
from cut import frames, mask_of, sheet
import numpy as np
from PIL import Image, ImageFilter
OUT='assets'
# key: (sheet, x0,y0,x1,y1, N, pick, thr)
M = {
 # Doran
 'doran_idle':  ('doran',540,405,710,509,2,None,24),
 'doran_run':   ('doran',775,405,1056,509,4,[0,3],24),
 'doran_jump':  ('doran',1105,400,1330,509,3,None,24),
 'doran_attack':('doran',1370,400,1765,509,4,None,24),
 'doran_dash':  ('doran',550,565,980,642,4,[0,1],24),
 'doran_hurt':  ('doran',1040,540,1290,642,3,None,24),
 'doran_death': ('doran',1350,565,1712,642,3,[0,2],24),
 # Tier I
 'goblin':  ('enemies',145,203,570,288,5,None,24),
 'skeleton':('enemies',755,203,1152,288,5,None,24),
 'bandit':  ('enemies',1322,203,1740,288,5,None,24),
 # Tier II/III
 'archer':  ('enemies',135,355,420,434,4,None,24),
 'cultist': ('enemies',540,355,842,434,5,None,24),
 'orc':     ('enemies',972,355,1318,434,5,None,24),
 'knight':  ('enemies',1428,355,1766,434,5,None,24),
 # beasts
 'wolf':    ('enemies',100,505,360,578,5,None,22),
 'boar':    ('enemies',448,505,692,578,5,None,22),
 'spider':  ('enemies',780,505,1022,578,5,None,22),
 'wraith':  ('enemies',1136,503,1380,578,5,None,22),
 'golem':   ('enemies',1484,503,1766,578,5,None,22),
 # bosses
 'warlord': ('enemies',28,644,262,821,1,None,30),
 'wyvern':  ('enemies',262,640,668,821,1,None,30),
 'necro':   ('enemies',716,642,812,821,1,None,30),
 # hazards / fx (enemies sheet)
 'spikes':  ('enemies',879,666,976,722,1,None,24),
 'axe':     ('enemies',985,640,1068,756,1,None,24),
 'saw':     ('enemies',1081,649,1170,738,1,None,24),
 'flametrap':('enemies',1179,644,1280,747,1,None,24),
 'spikeblock':('enemies',1280,644,1352,751,1,None,24),
 'arrowtrap':('enemies',883,750,1012,844,1,None,24),
 'poison':  ('enemies',1020,759,1127,844,1,None,24),
 'lightning':('enemies',1143,750,1246,844,1,None,24),
 'slash':   ('enemies',1386,662,1470,737,1,None,24),
 'fireball':('enemies',1470,662,1549,737,1,None,24),
 'orb':     ('enemies',1549,662,1624,737,1,None,24),
 'greenorb':('enemies',1624,662,1681,737,1,None,24),
 'arrow':   ('enemies',1681,670,1762,700,1,None,24),
 'boom':    ('enemies',1386,746,1470,831,1,None,24),
 'smoke':   ('enemies',1470,746,1576,831,1,None,24),
 'slash2':  ('enemies',1576,746,1659,831,1,None,24),
 # forest sheet tiles & props
 't_grass': ('forest',27,463,90,530,1,None,22),
 't_grass2':('forest',118,463,184,530,1,None,22),
 't_grasscorner':('forest',258,463,321,530,1,None,22),
 't_mossstone':('forest',326,463,385,530,1,None,22),
 't_stone': ('forest',391,463,454,530,1,None,22),
 't_vinewall':('forest',27,530,113,592,1,None,22),
 't_stonebrick':('forest',118,530,193,592,1,None,22),
 't_bigstone':('forest',271,530,344,592,1,None,22),
 't_carved':('forest',348,530,414,592,1,None,22),
 'p_island':('forest',490,463,636,543,1,None,22),
 'p_islandsm':('forest',637,468,716,525,1,None,22),
 'p_stonefloat':('forest',725,468,814,534,1,None,22),
 'p_hang':  ('forest',818,462,907,530,1,None,22),
 'p_strip': ('forest',490,548,610,596,1,None,22),
 'p_wood':  ('forest',716,539,809,596,1,None,22),
 'slope_big':('forest',938,468,1040,530,1,None,22),
 'slope_big2':('forest',1045,468,1142,530,1,None,22),
 'barrel':  ('forest',1182,463,1239,516,1,None,22),
 'crate':   ('forest',1244,463,1310,516,1,None,22),
 'pots':    ('forest',1311,475,1377,516,1,None,22),
 'pillar':  ('forest',1178,521,1279,596,1,None,22),
 'rubble':  ('forest',1284,530,1377,596,1,None,22),
 'arch':    ('forest',1382,455,1483,596,1,None,22),
 'banner':  ('forest',1488,446,1563,583,1,None,22),
 'lamp':    ('forest',1564,441,1670,596,1,None,22),
 'sign':    ('forest',1670,455,1767,596,1,None,22),
 'bush':    ('forest',11,632,100,707,1,None,22),
 'pinkbush':('forest',104,632,188,707,1,None,22),
 'fern':    ('forest',189,632,259,707,1,None,22),
 'blueflower':('forest',260,632,321,707,1,None,22),
 'daisy':   ('forest',317,640,379,707,1,None,22),
 'mushroom':('forest',379,632,450,707,1,None,22),
 'lavender':('forest',450,632,512,707,1,None,22),
 'woodspikes':('forest',539,640,614,707,1,None,22),
 'metalspikes':('forest',628,632,703,707,1,None,22),
 'saw2':    ('forest',712,632,791,707,1,None,22),
 'mace':    ('forest',796,618,871,707,1,None,22),
 'coin':    ('forest',912,640,960,700,1,None,22),
 'gemblue': ('forest',969,636,1013,702,1,None,22),
 'gemred':  ('forest',1022,636,1066,702,1,None,22),
 'key':     ('forest',1071,636,1128,702,1,None,22),
 'chest':   ('forest',1142,640,1226,707,1,None,22),
 'chestopen':('forest',1235,628,1333,707,1,None,22),
 'vines':   ('forest',1368,636,1438,707,1,None,22),
 'waterfall':('forest',1506,632,1572,707,1,None,20),
 'runestone':('forest',1674,618,1763,707,1,None,22),
 # ruins sheet
 'r_dirt':  ('ruins',11,463,104,552,1,None,22),
 'r_mossstone':('ruins',109,463,197,552,1,None,22),
 'r_vinestone':('ruins',202,463,295,552,1,None,22),
 'r_stonevine':('ruins',295,463,401,552,1,None,22),
 'r_brick': ('ruins',402,463,481,552,1,None,22),
 'r_bigdirt':('ruins',14,557,193,640,1,None,22),
 'r_float': ('ruins',353,557,481,622,1,None,22),
 'crate2':  ('ruins',512,463,570,516,1,None,22),
 'barrel2': ('ruins',583,463,636,516,1,None,22),
 'sack':    ('ruins',650,463,703,516,1,None,22),
 'cart':    ('ruins',792,463,867,516,1,None,22),
 'beam':    ('ruins',872,463,973,520,1,None,22),
 'lamp2':   ('ruins',512,517,596,645,1,None,22),
 'banner2': ('ruins',606,517,676,602,1,None,22),
 'tent':    ('ruins',743,517,871,596,1,None,22),
 'fence':   ('ruins',548,598,658,645,1,None,22),
 'arch2':   ('ruins',867,517,973,645,1,None,22),
 'potred':  ('ruins',1164,526,1208,588,1,None,22),
 'potblue': ('ruins',1213,526,1257,588,1,None,22),
 'potgreen':('ruins',1262,526,1306,588,1,None,22),
 'gemgreen':('ruins',1195,463,1244,516,1,None,22),
 'plat1':   ('ruins',991,592,1075,640,1,None,22),
 'plat2':   ('ruins',1080,592,1182,640,1,None,22),
 'plat3':   ('ruins',1187,592,1306,640,1,None,22),
 'spikes2': ('ruins',1328,486,1439,538,1,None,22),
 'brazier': ('ruins',1719,455,1772,565,1,None,22),
 'firecannon':('ruins',1630,574,1772,636,1,None,22),
 'redflowers':('ruins',712,690,787,738,1,None,22),
 'grass':   ('ruins',885,690,995,738,1,None,22),
 'mossrock':('ruins',796,743,916,800,1,None,22),
 'hangvine':('ruins',925,740,1031,825,1,None,22),
 'stump':   ('ruins',863,805,951,853,1,None,22),
 'rocks':   ('ruins',796,805,862,853,1,None,22),
 'mushroom2':('ruins',712,805,796,853,1,None,22),
}
items=[]
for k,(sh,x0,y0,x1,y1,n,pick,thr) in M.items():
    fr=frames(sh,x0,y0,x1,y1,n,thr)
    if pick: fr=[fr[i] for i in pick]
    if k in ('warlord','wyvern','necro'):
        from scipy import ndimage
        for f in fr:
            arr=np.array(f['img']); al=arr[:,:,3]>40
            lab,nl=ndimage.label(ndimage.binary_dilation(al,iterations=2))
            if nl>1:
                sizes=ndimage.sum(al,lab,range(1,nl+1)); keep=lab==(1+int(np.argmax(sizes)))
                arr[:,:,3]=np.where(keep,arr[:,:,3],0)
                ys,xs=np.where(arr[:,:,3]>0); arr=arr[ys.min():ys.max()+1, xs.min():xs.max()+1]
                f['img']=Image.fromarray(arr,'RGBA')
    for i,f in enumerate(fr):
        im=f['img']
        a=np.array(im)[:,:,3]>128
        rows=np.where(a.any(axis=1))[0]; 
        h=im.height; low=a[int(h*0.7):,:]
        xs=np.where(low.any(axis=0))[0]
        ax=float((xs.min()+xs.max())/2) if len(xs) else im.width/2
        items.append((k,i,im,ax))
# shelf pack
W=2048; x=y=0; rowh=0; place=[]
items.sort(key=lambda t:-t[2].height)
for k,i,im,ax in items:
    w,h=im.width+2,im.height+2
    if x+w>W: x=0; y+=rowh; rowh=0
    place.append((k,i,im,ax,x+1,y+1)); x+=w; rowh=max(rowh,h)
H=y+rowh
atlas=Image.new('RGBA',(W,H),(0,0,0,0))
meta={}
for k,i,im,ax,px,py in place:
    atlas.alpha_composite(im,(px,py))
    meta.setdefault(k,[]).append(None)
for k,i,im,ax,px,py in place:
    meta[k][i]=[px,py,im.width,im.height,round(ax,1)]
atlas.save(OUT+'/sprites.png',optimize=True)
open('js/atlas.js','w').write('/* generated by tools/build_atlas.py: [x, y, w, h, footX] per frame */\nconst ATLAS = '+json.dumps(meta,separators=(',',':'))+';\n')
print('atlas',W,H,len(items))
