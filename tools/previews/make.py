# Crop the captured simulation figures to 2:1 previews for the homepage flagship cards (720×360 WebP).
from PIL import Image, ImageDraw
from collections import Counter
import os
D='/home/claude/m16/previews/'; OUT='/home/claude/knovay/assets/kv/previews/'
CROP={'area-riemann':None,'epsilon-delta':None,'taylor-series':None,
      'double-pendulum':(0,30,1508,830),'orbital':(20,117,1460,837),'projectile':(0,100,1564,882),
      'pythagorean-theorem':(150,20,1160,1030),'morley':(150,40,1160,900)}
# GeoProof's "About this theorem" button floats over the figure; cover it with the figure's white background
COVER={'pythagorean-theorem':(975,0,1276,60),'morley':(975,0,1276,60)}
for name,box in CROP.items():
    im=Image.open(D+name+'.png').convert('RGB')
    if name in COVER: ImageDraw.Draw(im).rectangle(COVER[name],fill=(255,255,255))
    if box: im=im.crop(box)
    w,h=im.size
    edge=[im.getpixel((x,y)) for x in (2,w-3) for y in range(0,h,7)]+[im.getpixel((x,y)) for y in (2,h-3) for x in range(0,w,7)]
    bg=Counter(edge).most_common(1)[0][0]
    W=max(w,2*h); H=W//2
    if H<h: H=h; W=2*h
    canvas=Image.new('RGB',(W,H),bg); canvas.paste(im,((W-w)//2,(H-h)//2))
    canvas.resize((720,360),Image.LANCZOS).save(OUT+name+'.webp','WEBP',quality=80,method=6)
    print(name, os.path.getsize(OUT+name+'.webp'))
