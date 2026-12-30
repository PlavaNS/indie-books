"""Banner art for a paid book: the real cover as a hardcover on a lit dark backdrop that contrasts with it.

python3 scripts/make-art.py <cover.jpg> <out-name>   writes <out-name>-wide.jpg and <out-name>-card.jpg
The darker the cover, the stronger the light behind it; the edges stay dark for the white banner text.
"""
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


cover = Image.open(sys.argv[1])
brightness = np.asarray(cover.convert('L'), float).mean() / 255
power = 1.35 - .5 * brightness
scene(cover, 700, 110, power).save(sys.argv[2] + '-wide.jpg', quality=88)
scene(cover, 560, 55, power).save(sys.argv[2] + '-card.jpg', quality=88)
