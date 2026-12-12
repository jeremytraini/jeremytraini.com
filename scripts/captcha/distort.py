"""Make a clean render look like a modern captcha tile: ghost text, contour lines, smeared edges, mush."""
import io, random, sys, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
WORDS={
    "vacuum":["DUST","NOT DUST","CRUMBS","STAIRS","AVOID"], "cat":["CAT","NOT CAT","MEOW"],
    "meeting":["SYNC","EMAIL","AGENDA","MUTE","CIRCLE BACK"], "buy":["SOLD","WANT","NEED?","FREE SHIPPING"],
    "sandwich":["BREAD","BREAD?","LUNCH","FILLING"], "prod":["SHIP IT","FRIDAY","ROLLBACK","LGTM"],
    "calm":["CALM","ZEN","BREATHE","FINE"], "real":["JEREMY","JEREMY?","REAL","HUMAN"], "army":["JEREMY"],
}
FONT="/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
def noise(rs,n,s): 
    f=gaussian_filter(rs.standard_normal((n,n)),s,mode="wrap"); return f/(np.abs(f).max()+1e-9)
def distort(im,key,n=208,out=320,strength=1.0):
    r=random.Random(key); words=WORDS[key.split("-")[0]]; rs=np.random.default_rng(zlib.crc32(key.encode()))
    im=im.convert("RGB").resize((n,n),Image.LANCZOS); a=np.asarray(im).astype(float)
    # gentle geometric wobble
    yy,xx=np.mgrid[0:n,0:n].astype(float); dy,dx=noise(rs,n,14)*2.6,noise(rs,n,14)*2.6
    a=np.stack([map_coordinates(a[...,c],[yy+dy,xx+dx],order=1,mode="nearest") for c in range(3)],-1)
    # ghost layer: words, eyes and contour lines, embossed
    g=Image.new("L",(n*2,n*2),0); d=ImageDraw.Draw(g); w=r.choice(words)
    if r.random()<.85:
        size=r.randint(58,96); f=ImageFont.truetype(FONT,size); y=r.randint(-10,60)
        for _ in range(r.randint(1,3)):
            x=r.randint(-30,90); d.text((x,y),w,font=f,fill=255,stroke_width=0); y+=int(size*1.05)
    if r.random()<.22:
        for _ in range(2):
            cx,cy,s=r.randint(80,n*2-80),r.randint(50,200),r.randint(45,85)
            d.arc((cx-s,cy-s*.62,cx+s,cy+s*.9),200,340,fill=255,width=7); d.arc((cx-s,cy-s*.9,cx+s,cy+s*.62),20,160,fill=255,width=7)
            d.ellipse((cx-s*.3,cy-s*.3,cx+s*.3,cy+s*.3),outline=255,width=7)
    g=np.asarray(g.resize((n,n),Image.LANCZOS)).astype(float)/255
    wy,wx=noise(rs,n,20)*9,noise(rs,n,20)*9
    g=gaussian_filter(map_coordinates(g,[yy+wy,xx+wx],order=1),.7)
    c=noise(rs,n,r.uniform(16,30)); lines=.5+.5*np.sin(c*r.uniform(24,46)); mask=np.clip(noise(rs,n,30)*1.6+.35,0,1)
    h=g*1.0+lines*mask*.42
    e=(np.roll(h,(1,1),(0,1))-np.roll(h,(-1,-1),(0,1)))
    a+=e[...,None]*28*strength+(g[...,None]-.2)*5*strength
    # chroma shimmer
    a[...,0]+=noise(rs,n,8)*5; a[...,2]+=noise(rs,n,8)*6
    # smeared edges
    for side in r.sample(["b","b2","t","r","l"],r.choice([1,1,2])):
        k=r.randint(int(n*.05),int(n*.11))
        jit=np.repeat(rs.integers(0,4,n//4+1),4)[:n]
        if side[0]=="b": row=a[n-k-1].copy(); row=row[np.clip(np.arange(n)//3*3+jit,0,n-1)]; a[n-k:]=row
        elif side=="t": a[:k]=a[k][np.clip(np.arange(n)//3*3,0,n-1)]
        elif side=="r": a[:,n-k:]=a[:,n-k-1][:,None][np.clip(np.arange(n)//3*3,0,n-1)]
        else: a[:,:k]=a[:,k][:,None][np.clip(np.arange(n)//3*3,0,n-1)]
    im=Image.fromarray(np.clip(a,0,255).astype("uint8")); b=io.BytesIO(); im.save(b,"JPEG",quality=r.randint(38,58)); 
    return Image.open(b).convert("RGB").resize((out,out),Image.BICUBIC)
