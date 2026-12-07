import numpy as np, cv2, json, sys
from scipy import ndimage
from PIL import Image
SHEETS={}
def sheet(name):
    if name not in SHEETS:
        im=np.array(Image.open(f'tools/concept_sheets/{name}.png').convert('RGB')).astype(np.int16)
        bg=cv2.medianBlur(im.astype(np.uint8),61).astype(np.int16)
        SHEETS[name]=(im,bg)
    return SHEETS[name]
def mask_of(name,x0,y0,x1,y1,thr=24):
    im,bg=sheet(name)
    reg=im[y0:y1,x0:x1]; b=bg[y0:y1,x0:x1]
    d=np.abs(reg-b).max(axis=2)
    gm=np.full(d.shape,cv2.GC_PR_BGD,np.uint8)
    gm[d>max(8,thr*0.45)]=cv2.GC_PR_FGD
    gm[d>thr*1.6]=cv2.GC_FGD
    gm[d<4]=cv2.GC_BGD
    gm[:2,:]=cv2.GC_BGD; gm[-2:,:]=cv2.GC_BGD; gm[:,:2]=cv2.GC_BGD; gm[:,-2:]=cv2.GC_BGD
    try:
        bgm=np.zeros((1,65),np.float64); fgm=np.zeros((1,65),np.float64)
        cv2.grabCut(np.ascontiguousarray(reg.astype(np.uint8)[:,:,::-1]),gm,None,bgm,fgm,5,cv2.GC_INIT_WITH_MASK)
        m=(gm==cv2.GC_FGD)|(gm==cv2.GC_PR_FGD)
    except Exception as e:
        m=(d>thr)
    m=ndimage.binary_opening(m,iterations=1)
    m=ndimage.binary_closing(m,iterations=2)
    m=ndimage.binary_fill_holes(m)
    # drop tiny specks
    lab,n=ndimage.label(m)
    if n:
        sizes=ndimage.sum(m,lab,range(1,n+1))
        keep=np.zeros(n+1,bool); keep[1:]=sizes>=max(25,sizes.max()*0.02)
        m=keep[lab]
    return m
def split_cols(m,N):
    col=m.sum(axis=0)>0
    runs=[];inrun=False
    for x,v in enumerate(col):
        if v and not inrun: s=x;inrun=True
        if not v and inrun: runs.append([s,x]);inrun=False
    if inrun: runs.append([s,len(col)])
    runs=[r for r in runs if r[1]-r[0]>2]
    while len(runs)>N:
        gaps=[runs[i+1][0]-runs[i][1] for i in range(len(runs)-1)]
        i=int(np.argmin(gaps)); runs[i]=[runs[i][0],runs[i+1][1]]; del runs[i+1]
    cs=m.sum(axis=0)
    while len(runs)<N:
        i=int(np.argmax([r[1]-r[0] for r in runs])); a,b=runs[i]
        w=b-a; lo,hi=a+w//4,b-w//4
        c=lo+int(np.argmin(cs[lo:hi]))
        runs[i]=[a,c]; runs.insert(i+1,[c,b])
    return runs
def frames(name,x0,y0,x1,y1,N,thr=24):
    im,_=sheet(name); m=mask_of(name,x0,y0,x1,y1,thr)
    out=[]
    for a,b in split_cols(m,N):
        sub=m[:,a:b]; rows=np.where(sub.any(axis=1))[0]
        ya,yb=rows[0],rows[-1]+1
        rgb=im[y0+ya:y0+yb,x0+a:x0+b].astype(np.uint8)
        al=(sub[ya:yb]*255).astype(np.uint8)
        al=cv2.GaussianBlur(al,(3,3),0)
        rgba=np.dstack([rgb,al])
        out.append({'img':Image.fromarray(rgba,'RGBA'),'x':x0+a,'y':y0+ya,'bottom':y0+yb})
    return out
