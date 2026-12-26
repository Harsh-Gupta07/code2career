# Rocketbox TGA -> small WebP, with skin and hair toned for this cast. python3 -I tools/people-textures.py <Avatars dir> <out>
import sys, glob, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
cast = [('student','Adults/Male_Adult_10',1024,(165,112,80)),('teacher','Professions/Business_Male_06',1024,(178,126,96)),
 ('panel','Professions/Business_Female_01',1024,(170,116,84)),('m09','Adults/Male_Adult_09',512,(150,100,70)),('m17','Adults/Male_Adult_17',512,(140,94,64)),
 ('m08','Adults/Male_Adult_08',512,(168,116,84)),('f08','Adults/Female_Adult_08',512,(178,124,92)),('f12','Adults/Female_Adult_12',512,(160,108,78)),('f09','Adults/Female_Adult_09',512,(182,130,98)),
 ('reception','Professions/Business_Female_04',1024,(168,115,84))]
only = sys.argv[3:]  # optional: just these names
def ramp(x,a,b): return np.clip((x-a)/(b-a),0,1)
for name, path, size, target in cast:
    if only and name not in only: continue
    def load(t):
        f = glob.glob(f'{src}/{path}/Textures/*_{t}.tga'); return Image.open(f[0]) if f else None
    ratio = None
    for part in ('head','body','opacity'):
        im = load(part+'_color')
        if im is None: continue
        s = size if part != 'opacity' else 512
        im = im.convert('RGBA').resize((s,s), Image.LANCZOS)
        a = np.asarray(im).astype(float); rgb, alpha = a[...,:3], a[...,3:]
        r,g,b = rgb[...,0],rgb[...,1],rgb[...,2]
        warm = ramp(r-b,18,48)*ramp(r-g,6,22)*ramp(r,95,150)*(1-ramp((r-b)/(r+1),0.72,0.85))
        if part == 'head':
            m = warm > .8; ratio = np.array(target)/np.median(rgb[m],axis=0)
        w = warm[...,None]
        toned = rgb*ratio
        rgb2 = rgb*(1-w)+toned*w
        if part != 'body':  # brown hair to near black
            h = (1-w)*(1-ramp(r,110,170))[...,None]
            if part == 'opacity': h = np.ones_like(w)
            lum = rgb.mean(-1,keepdims=True)
            grey = np.clip(lum*1.1+95,0,235)*np.array([1,1,1.02]) if name=='teacher' else lum*np.array([.62,.54,.5])
            keep = np.zeros_like(h)
            if part == 'head':  # leave eyes and mouth atlas alone (lower left)
                yy,xx = np.mgrid[0:s,0:s]/s; keep = ((yy>.58)&(xx<.36))[...,None].astype(float)
            h = h*(1-keep); rgb2 = rgb2*(1-h)+grey*h
            if part=='head': rgb2 = rgb2*(1-keep)+rgb*keep
        if name == 'reception' and part != 'opacity':  # office suit to a plain teal kameez, closed at the neck
            yy,xx = np.mgrid[0:s,0:s]/s
            if part == 'head': cloth = ((yy>.66)&(yy<.86)&(xx>.3)&(xx<.7)).astype(float)
            else: cloth = 1 - w[...,0]*(yy<.28)
            soft = np.asarray(im.convert('L').filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(5))).astype(float)
            shade = np.clip(.88+(soft-45)/260,.8,1.12)[...,None] if part == 'body' else np.ones_like(w)
            rgb2 = rgb2*(1-cloth[...,None]) + np.array([18,128,122])*shade*cloth[...,None]
        res = Image.fromarray(np.clip(np.concatenate([rgb2,alpha],-1),0,255).astype('uint8'))
        if part != 'opacity': res = res.convert('RGB')
        res.save(f'{out}/{name}-{part}.webp', quality=80, method=6)
        if size == 1024 and part != 'opacity':
            n = load(part+'_normal')
            if n: n.convert('RGB').resize((512,512), Image.LANCZOS).save(f'{out}/{name}-{part}-n.webp', quality=78, method=6)
