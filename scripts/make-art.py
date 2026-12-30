"""Banner art for a paid book: the real cover as a hardcover on a lit dark backdrop that contrasts with it.

python3 scripts/make-art.py <cover.jpg> <out-name>   writes <out-name>-wide.jpg and <out-name>-card.jpg
The darker the cover, the stronger the light behind it; the edges stay dark for the white banner text.
"""
import colorsys
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1600, 900
EDGE = np.array([20, 17, 14.])      # backdrop edge, the banner CSS continues this colour
LIGHT = np.array([196, 164, 112.])  # warm lamp


def backdrop(cx, cy, floor, strength):
    y, x = np.mgrid[0:H, 0:W].astype(float)
    glow = np.exp(-(((x - cx) / 420) ** 2 + ((y - cy) / 430) ** 2))
    # a beam from the top right corner towards the book
    ax, ay, dx, dy = 1500., -120., cx - 1500., cy + 120.
    n = np.hypot(dx, dy)
    along = ((x - ax) * dx + (y - ay) * dy) / n
    off = np.abs((x - ax) * dy - (y - ay) * dx) / n
    beam = np.exp(-(off / (50 + along.clip(0) * .22)) ** 2) * np.exp(-along.clip(0) / 1300)
    pool = np.exp(-(((x - cx) / 520) ** 2 + ((y - floor) / 70) ** 2))
    light = (glow * .50 + beam * .55 + pool * .35) * strength
    rgb = EDGE + (LIGHT - EDGE) * light.clip(0, 1)[..., None]
    rng = np.random.default_rng(7)
    rgb += rng.normal(0, 1.6, (H, W, 1))  # grain, so the gradient does not band
    img = Image.fromarray(rgb.clip(0, 255).astype(np.uint8))
    dust = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(dust)
    for _ in range(70):
        px, py, r = rng.uniform(cx - 300, W - 60), rng.uniform(20, floor - 60), rng.uniform(.8, 2.4)
        d.ellipse((px - r, py - r, px + r, py + r), fill=(255, 226, 170, int(rng.uniform(30, 110))))
    return Image.alpha_composite(img.convert('RGBA'), dust.filter(ImageFilter.GaussianBlur(.8)))


def hardcover(cover, height):
    front = cover.convert('RGB').resize((round(height * cover.width / cover.height), height), Image.LANCZOS)
    w, t = front.width, round(height * .045)
    book = Image.new('RGBA', (w + t, height))
    board = tuple(int(c * .86) for c in front.getpixel((w - 3, height // 2)))
    d = ImageDraw.Draw(book)
    d.polygon([(w, 0), (w + t, 8), (w + t, height - 8), (w, height)], fill=board)
    d.polygon([(w, 6), (w + t - 6, 12), (w + t - 6, height - 12), (w, height - 6)], fill=(226, 217, 198))
    for i in range(3, t - 6, 3):  # page lines
        d.line([(w + i, 8), (w + i, height - 8)], fill=(200, 190, 170))
    book.paste(front, (0, 0))
    d.line([(14, 0), (14, height)], fill=tuple(int(c * .9) for c in front.getpixel((14, height // 2))), width=2)  # spine groove
    return book


def scene(cover, height, top, strength):
    book = hardcover(cover, height)
    x, floor = (W - book.width) // 2, top + height
    img = backdrop(W / 2, top + height * .45, floor, strength)
    shadow = Image.new('RGBA', (W, H))
    ImageDraw.Draw(shadow).ellipse((x - 70, floor - 22, x + book.width + 50, floor + 26), fill=(0, 0, 0, 190))
    img = Image.alpha_composite(img, shadow.filter(ImageFilter.GaussianBlur(18)))
    mirror = book.transpose(Image.FLIP_TOP_BOTTOM)
    fade = np.linspace(.26, 0, min(height, 160))
    fade = np.concatenate([fade, np.zeros(height - len(fade))])[:, None]
    alpha = (np.array(mirror.getchannel('A')) * fade).astype(np.uint8)
    mirror.putalpha(Image.fromarray(alpha))
    img.alpha_composite(mirror.filter(ImageFilter.GaussianBlur(1.5)), (x, floor + 2))
    img.alpha_composite(book, (x, top))
    return img.convert('RGB')


def light(cx, floor):
    rng=np.random.default_rng(7)
    y,x=np.mgrid[0:H,0:W].astype(float)
    t=np.clip(x/W,0,1)[...,None]
    wall=np.array([251,249,245.])*(1-t)+np.array([222,210,189.])*t      # near white left, warm stone right
    ax,ay=1650.,-200.
    ang=np.arctan2(y-ay,x-ax)
    rays=sum(np.exp(-((ang-a)/w)**2)*s for a,w,s in [(2.55,.05,1.),(2.36,.035,.7),(2.73,.03,.6)])
    wall=wall+(np.array([255,252,240.])-wall)*(rays*.75).clip(0,.8)[...,None]
    halo=np.exp(-(((x-cx)/380)**2+((y-floor*.45)/380)**2))
    wall=wall+(255-wall)*(halo*.35)[...,None]
    # marble table
    table=np.array([238,231,218.])+(np.array([250,247,241.])-np.array([238,231,218.]))*np.clip((y-floor)/(H-floor+1),0,1)[...,None]
    veins=Image.new('L',(W,H)); d=ImageDraw.Draw(veins)
    for _ in range(26):
        px,py=rng.uniform(-100,W),rng.uniform(floor,H)
        pts=[(px,py)]
        for _ in range(14): px+=rng.uniform(20,60); py+=rng.uniform(-12,16); pts.append((px,py))
        d.line(pts,fill=int(rng.uniform(40,120)),width=int(rng.integers(1,3)))
    v=np.asarray(veins.filter(ImageFilter.GaussianBlur(2)),float)[...,None]/255
    table=table-v*np.array([34,36,38.])
    m=np.clip((y-(floor-46))/8,0,1)[...,None]
    rgb=wall*(1-m)+table*m
    edge=np.exp(-((y-(floor-42))/3)**2)[...,None]; rgb=rgb+(255-rgb)*edge*.8
    rgb+=rng.normal(0,1.2,(H,W,1))
    img=Image.fromarray(rgb.clip(0,255).astype(np.uint8)).convert('RGBA')
    bok=Image.new('RGBA',(W,H),(255,248,228,0)); d=ImageDraw.Draw(bok)
    for _ in range(12):
        px,py,r=rng.uniform(cx+120,W),rng.uniform(40,floor-80),rng.uniform(8,46)
        d.ellipse((px-r,py-r,px+r,py+r),fill=(255,248,228,int(rng.uniform(35,80))))
    return Image.alpha_composite(img,bok.filter(ImageFilter.GaussianBlur(12)))
def scene_light(cover,height,top):
    book=hardcover(cover,height)
    x,floor=(W-book.width)//2,top+height
    img=light(W/2,floor)
    for box,a,blur in [((x-20,floor-30,x+book.width+170,floor+34),80,30),((x-4,floor-8,x+book.width+14,floor+10),120,6)]:
        s=Image.new('RGBA',(W,H)); ImageDraw.Draw(s).ellipse(box,fill=(90,70,40,a)); img=Image.alpha_composite(img,s.filter(ImageFilter.GaussianBlur(blur)))
    s=Image.new('RGBA',(W,H)); ImageDraw.Draw(s).rectangle((x+14,top+16,x+book.width+26,floor),fill=(110,88,55,85))
    img=Image.alpha_composite(img,s.filter(ImageFilter.GaussianBlur(24)))
    img.alpha_composite(book,(x,top))
    return img.convert('RGB')
def dominant_tint(cover):
    """Wall colour taken from the cover; None (keep cream) when the cover has no clear colour."""
    a = np.asarray(cover.convert('RGB').resize((60, 90)), float).reshape(-1, 3) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in a])
    w = hsv[:, 1] * hsv[:, 2]
    if w.mean() < .12:
        return None
    hist, edges = np.histogram(hsv[:, 0], bins=36, range=(0, 1), weights=w)
    return np.array(colorsys.hsv_to_rgb(edges[hist.argmax()] + 1 / 72, .34, .90))


def page_scene(cover, tint):
    """Book-page panel (16:9): the light scene in the cover's colour, book placed above the Read button."""
    img = scene_light(cover, 585, 45)
    if tint is not None:
        a = np.asarray(img, float) / 255
        book = hardcover(cover, 585)
        hi = np.clip((a.mean(2, keepdims=True) - .93) / .07, 0, 1) * .65   # the light beam stays near white
        out = a * tint * 1.04 * (1 - hi) + a * hi
        tinted = Image.fromarray((out * 255).clip(0, 255).astype(np.uint8)).convert('RGBA')
        tinted.alpha_composite(book, ((W - book.width) // 2, 45))
        img = tinted.convert('RGB')
    return img.resize((1200, 675), Image.LANCZOS)


if '--scenes' in sys.argv:   # one panel per public-domain cover: python3 scripts/make-art.py --scenes
    from pathlib import Path
    covers = Path('static/assets/covers')
    (covers / 'scene').mkdir(exist_ok=True)
    for f in sorted(covers.glob('[0-9]*.jpg')):
        if (covers / 'scene' / f.name).exists():
            continue
        hd = covers / 'hd' / f.name
        c = Image.open(hd if hd.exists() else f)
        page_scene(c, dominant_tint(c)).save(covers / 'scene' / f.name, quality=85)
    raise SystemExit

cover = Image.open(sys.argv[1])
if '--light' in sys.argv:   # cream wall, light beam, marble table; wide hero only
    scene_light(cover, 700, 90).save(sys.argv[2] + '-light-wide.jpg', quality=90)
    page_scene(cover, None).save(sys.argv[2] + '-light-card.jpg', quality=88)
    raise SystemExit
brightness = np.asarray(cover.convert('L'), float).mean() / 255
power = 1.35 - .5 * brightness
scene(cover, 700, 110, power).save(sys.argv[2] + '-wide.jpg', quality=88)
scene(cover, 560, 55, power).save(sys.argv[2] + '-card.jpg', quality=88)
