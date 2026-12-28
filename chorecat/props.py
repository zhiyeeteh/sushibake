"""Chore monsters, booster packs, food and rooms, drawn with the same shapes as the cats."""
from cats import *

INK = (36, 24, 44)
SOCK = ramp('#ffd9e3', '#f7a8c0', '#d97c9f', '#9c4f77')
DUST = ramp('#e3d9ea', '#b9aac8', '#8f7fa6', '#5f5078')
BAG = ramp('#7f93a8', '#4d6078', '#35455c', '#232d42')
PLATE = ramp('#ffffff', '#eef3fb', '#bccbe4', '#7d8db3')
SLIME = ramp('#d5f59a', '#9bd65b', '#6cab47', '#40703a')
GOLD = ramp('#fff3a8', '#ffcf4a', '#e09a34', '#9c5f2b')


def face(c, x, y, gap=6, size=3, hurt=False, fang=True):
    for k in (-1, 1):
        ex = x + k * gap
        if hurt:
            for i in range(-2, 3):
                c.px(ex + i, y + i, INK); c.px(ex + i, y - i, INK)
        else:
            c.raw(ell(ex, y, size + .6, size + .9), INK)
            c.raw(ell(ex, y, size - .3, size), (255, 255, 255))
            c.raw(ell(ex - 1, y + 1, 1.3, 1.5), INK)
            for i in range(-4, 5):                         # brow
                for j in range(2):
                    c.px(ex + i, y - size + (-(i * k)) * .4 - j, INK)
    m = ell(x, y + size + 5, 4.5, 2.6)
    c.raw(m, INK)
    if fang and not hurt:
        for k in (-2, 2):
            c.px(x + k, y + size + 4, (255, 255, 255)); c.px(x + k, y + size + 3, (255, 255, 255))


def sock(i, hurt):
    c, b = Canvas(), [0, 1, 2, 1][i % 4]
    g = G
    for k in (-1, 1):
        c.part(stroke([(CX + 6 + k * 13, g - 14), (CX + 6 + k * 19, g - 18 - b * k)], 1.8), SOCK, sh=0, hi=0)
    m = stroke([(CX + 7, g - 40 + b), (CX + 7, g - 14 + b * .3)], 12) | stroke([(CX + 5, g - 9), (CX - 14, g - 8)], 8.5)
    m &= (Y < g) & (Y > g - 48 + b)
    band = (Y < g - 40 + b).astype(int) + 2 * ((X < CX - 13) & (Y > g - 20)).astype(int)
    band = np.where((band == 0) & (np.mod(Y - g - b, 9) < 3) & (Y < g - 32), 1, band)
    c.part(m, None, np.clip(band, 0, 2), [SOCK, RED, RED], sh=3, hi=2)
    patch = ell(CX + 14, g - 7, 3.4, 3)
    c.part(patch, YELLOW, sh=0, hi=0)
    face(c, CX + 6, g - 25 + b, hurt=hurt)
    return c


def bunny(i, hurt):
    c, b = Canvas(), [0, 1, 2, 1][i % 4]
    g = G
    for k in (-1, 1):
        c.part(stroke([(CX + k * 7, g - 28 + b), (CX + k * (10 + b), g - 45 + b * 2)], 3.6), DUST, sh=0, hi=1)
        c.raw(stroke([(CX + k * 7.5, g - 31 + b), (CX + k * (10 + b), g - 43 + b * 2)], 1.2), PINK[1])
    a = np.degrees(np.arctan2(Y - (g - 17 + b), X - CX))
    fluff = np.hypot((X - CX) / (20 + b), (Y - (g - 17 + b)) / (16.5 - b)) <= 1 + .07 * np.sign(np.sin(np.radians(a * 11 + i * 40)))
    c.part(fluff & (Y < g), DUST, sh=4, hi=2)
    for x, y in ((-13, -12), (12, -9), (-6, -5), (9, -27)):       # crumbs and lint
        c.px(CX + x, g + y, DUST[3]); c.px(CX + x + 1, g + y, DUST[0])
    face(c, CX, g - 19 + b, gap=7, hurt=hurt)
    return c


def trash(i, hurt):
    c, b = Canvas(), [0, 1, 1, 0][i % 4]
    g = G
    c.part(poly([(CX - 7, g - 50 + b), (CX - 1, g - 44 + b), (CX + 6, g - 51 + b), (CX + 5, g - 37 + b), (CX - 5, g - 37 + b)]), BAG, sh=2, hi=1)
    m = ell(CX, g - 18 + b * .5, 21 + b, 19 - b, 2.5) & (Y < g) | poly([(CX - 6, g - 40 + b), (CX + 6, g - 40 + b), (CX + 15, g - 28), (CX - 15, g - 28)])
    c.part(m, BAG, sh=4, hi=2)
    c.part(ell(CX, g - 40 + b, 6.5, 2), RED, sh=1, hi=0)
    c.part(poly([(CX + 9, g - 41 + b), (CX + 19, g - 46 + b), (CX + 18, g - 37 + b)]), YELLOW, sh=1, hi=1)   # banana peel
    c.raw(stroke([(CX - 14, g - 26), (CX - 15, g - 14)], 1.1), BAG[0])
    c.part(ell(CX - 13, g - 4, 4.5, 2.4), SLIME, sh=1, hi=1)
    face(c, CX, g - 22 + b, gap=7, hurt=hurt)
    return c


def dishes(i, hurt):
    c, b = Canvas(), [0, 1, 0, -1][i % 4]
    g = G
    for n in range(4):
        x = CX + (b * (n - 1) if n else 0) + (2 if n % 2 else -1)
        y = g - 4 - n * 5
        c.part(ell(x, y, 20 - n, 3.6, 2.6), PLATE, sh=1, hi=1)
        if n in (1, 2):
            c.raw(ell(x + 6 * (-1) ** n, y + 1, 4, 1.6), SLIME[1])
    x, y = CX + b * 3, g - 34
    bowl = ell(x, y - 3, 18, 15) & (Y > y - 6)
    c.part(bowl, ramp('#8fd0ff', '#5a9fe0', '#4078bd', '#2b4a80'), sh=3, hi=0)
    c.part(ell(x, y - 6, 18, 3), ramp('#e8d3a0', '#c98f55', '#a56a3f', '#6d4230'), sh=0, hi=0)
    c.part(stroke([(x + 6, y - 7), (x + 15, y - 22)], 1), WOOD, sh=0, hi=0)
    c.part(stroke([(x + 2, y - 7), (x + 9, y - 23)], 1), WOOD, sh=0, hi=0)
    c.raw(ell(x - 9, y - 6, 3, 1.2) | (np.abs(X - x + 10) < 1.5) & (Y > y - 6) & (Y < y + 2), SLIME[1])
    face(c, x, y + 1, gap=6, size=2.7, hurt=hurt, fang=False)
    return c


def puff(i):
    c = Canvas()
    for k in range(7):
        x, y = polar(CX, G - 22, k * 51 + i * 12, 10 + i * 7)
        s = 9 - i * 2.4
        if s > 1:
            c.part(ell(x, y, s, s), LINEN, sh=2, hi=0)
        x, y = polar(CX, G - 22, k * 51 + 25, 16 + i * 6)
        c.part(ell(x, y, 1.6, 1.6), YELLOW, sh=0, hi=0)
    return c


def ghost(i, hurt):
    c, b = Canvas(), [0, 1, 2, 1][i % 4]
    g = G - 4 + b
    m = ell(CX, g - 27, 19, 19, 2.2) | (np.abs(X - CX) < 19) & (Y > g - 27) & (Y < g - 3 + 3 * np.sin((X + i * 3) * .55))
    check = ((np.mod(X - CX + 40, 12) < 4).astype(int) + (np.mod(Y - g + 80, 12) < 4)).clip(0, 2)
    blue = ramp('#e3efff', '#b9d3f7', '#90aedb', '#5f7aab')
    c.part(m, None, check, [LINEN, blue, ramp('#a9c6f2', '#8db1e8', '#6c8fc9', '#5f7aab')], sh=4, hi=2)
    for k in (-1, 1):
        c.part(ell(CX + k * 19, g - 20 - b * k, 5, 3.6), LINEN, sh=1, hi=0)
    face(c, CX, g - 28, gap=7, hurt=hurt, fang=False)
    return c


def bills(i, hurt):
    c, b = Canvas(), [0, 1, 0, -1][i % 4]
    g = G
    for n in range(7):
        x, y = CX + (n % 3 - 1) * 2 + (b if n > 3 else 0), g - 3 - n * 4
        c.part(poly([(x - 18, y), (x - 15, y - 5), (x + 18, y - 5), (x + 16, y)]), LINEN if n % 3 else YELLOW, sh=1, hi=0)
    x = CX + b
    c.part(poly([(x - 16, g - 60), (x + 13, g - 62), (x + 16, g - 30), (x - 14, g - 28)]), LINEN, sh=3, hi=1)
    c.raw(poly([(x - 13, g - 57), (x + 1, g - 58), (x + 1, g - 56), (x - 13, g - 55)]), NAVY[1])
    for k in (0, 1):
        c.raw((np.abs(X - x) < 10 - k * 3) & (np.abs(Y - g + 34 - k * 3) < .6), LINEN[3])
    c.part(ell(x + 10, g - 57, 5, 4), RED, sh=1, hi=1)
    c.px(x + 10, g - 59, (255, 255, 255)); c.px(x + 10, g - 58, (255, 255, 255)); c.px(x + 10, g - 57, (255, 255, 255)); c.px(x + 10, g - 55, (255, 255, 255))
    face(c, x, g - 47, gap=6, hurt=hurt)
    return c


def grocery(i, hurt):
    c, b = Canvas(), [0, 1, 2, 1][i % 4]
    g = G
    c.part(stroke([(CX - 9, g - 36), (CX - 13, g - 56 + b)], 3), ramp('#ffe0a8', '#e8b466', '#c98a46', '#855230'), sh=1, hi=1)   # baguette
    for k in (-1, 0, 1):
        c.part(stroke([(CX + 8, g - 36), (CX + 8 + k * 6, g - 53 + abs(k) * 3 + b)], 2), GREEN, sh=1, hi=1)
    c.part(ell(CX - 1, g - 40 + b, 5.5, 5.5), RED, sh=2, hi=2)
    kraft = ramp('#e9c08d', '#d3a06a', '#b27f50', '#74503a')
    zig = np.abs(np.mod(X, 6) - 3)
    c.part((np.abs(X - CX) < 17 + (Y - g + 38) * .05 + b * .5) & (Y > g - 38 + zig + b) & (Y < g), kraft, sh=3, hi=2)
    face(c, CX, g - 24 + b, gap=7, hurt=hurt, fang=False)
    for k in range(-3, 4):
        c.raw((X == CX + k * 3) & (np.abs(Y - g + 15 - b) < 1.4), (255, 255, 255))
    return c


def weed(i, hurt):
    c, b = Canvas(), [0, 1, 2, 1][i % 4]
    g = G
    c.part(ell(CX, g - 3, 20, 5) & (Y < g), ramp('#a8765a', '#875846', '#69433a', '#46302f'), sh=1, hi=1)
    for k in (-1, 1):
        for a, d in ((20, 23), (50, 17)):
            t = polar(CX, g - 8, -90 + k * (90 - a) + b, d)
            c.part(stroke([(CX, g - 7), t], 2.4) | ell(t[0], t[1], 4, 2.6), GREEN, sh=1, hi=1)
    c.part(stroke([(CX, g - 6), (CX + b, g - 26)], 2.6), GREEN, sh=0, hi=1)
    for n in range(9):
        t = polar(CX + b, g - 37, n * 40 + i * 4, 15)
        c.part(ell(t[0], t[1], 5.4, 5.4), YELLOW, sh=1, hi=1)
    c.part(ell(CX + b, g - 37, 14.5, 13), ramp('#ffe58a', '#ffc845', '#e8a034', '#a56a30'), sh=3, hi=1)
    face(c, CX + b, g - 40, gap=6, hurt=hurt)
    return c


MONSTERS = {'Lone Sock': sock, 'Dust Bunny': bunny, 'Bin Lurker': trash, 'Dish Stack': dishes,
            'Blanket Ghost': ghost, 'Bill Pile': bills, 'Grocery Grump': grocery, 'Weed': weed}


def monster_frames(name):
    f = MONSTERS[name]
    out = [f(i, False).image() for i in range(4)]
    hit = f(0, True)
    flash = Canvas(); flash.a = hit.a.copy(); flash.a[hit.a[..., 3] > 0, :3] = 255
    return out + [flash.image(), hit.image()] + [puff(i).image() for i in range(3)]


# ---------- booster packs: closed, wiggle, 3 tear steps, open ----------
PACKS = {
    'Wardrobe': (ramp('#c9a8ff', '#8d63de', '#6843b0', '#3f2a6d'), PINK),
    'Pantry': (ramp('#ffcf8a', '#f28a3c', '#c9622f', '#80382b'), YELLOW),
    'Golden': (GOLD, RED),
}


def pack_frames(name):
    r, accent = PACKS[name]
    out = []
    for step in range(6):
        c = Canvas()
        x0, x1, y0, y1 = CX - 18, CX + 18, 14, 74
        dx = 1 if step == 1 else 0
        tear = [0, 0, 12, 25, 37, 37][step]
        inside = (X >= x0 + dx) & (X <= x1 + dx)
        zig = (np.mod(X, 4) < 2)
        cut = 23 + zig * 1.0
        if step >= 2:                                         # cards peeking out
            rise = [0, 0, 1, 3, 6, 13][step]
            for n, (cx, col) in enumerate(((-7, TEAL), (7, accent), (0, LINEN))):
                m = (np.abs(X - CX - cx) <= 9) & (Y >= 24 - rise + abs(cx) * .3) & (Y <= 50) & (X <= x0 + tear)
                if m.any():
                    c.part(m, col, sh=0, hi=1)
        crimp = lambda a, b: inside & (Y >= a + zig) & (Y <= b)
        body = inside & (Y >= (cut if step >= 2 else 20)) & (Y <= y1 - 6)
        if 2 <= step <= 3:
            body |= inside & (X > x0 + tear) & (Y >= 20) & (Y <= 30)
        c.part(crimp(y1 - 6, y1 - 1) , r, sh=1, hi=0)
        c.part(body, r, sh=3, hi=2)
        top = inside & (Y >= y0 + zig) & (Y <= cut) & (X >= x0 + dx + tear)
        if step < 4:
            c.part(top, r, sh=1, hi=1)
        if 2 <= step <= 4:                                    # loose strip curling up
            t = np.array([[x0 + tear, 19], [x0 + tear - 5, 12 - step], [x0 + tear - 12, 9 - step * .5]])
            c.part(stroke([tuple(p) for p in t], 1.9), [r[0], r[0], r[1], r[3]], sh=1, hi=0)
        shine = body & (np.mod(X + Y * .6 + step * 5, 40) < 5)
        c.raw(shine, r[0])
        c.part(ell(CX + dx, 47, 13, 12), LINEN, sh=0, hi=0)      # cat badge
        for k in (-1, 1):
            c.part(poly([(CX + dx + k * 9, 47), (CX + dx + k * 9, 37), (CX + dx + k * 2, 43)]), accent, sh=0, hi=0)
        c.part(ell(CX + dx, 49, 10, 7.6, 2.4), accent, sh=2, hi=1)
        for k in (-1, 1):
            c.raw(ell(CX + dx + k * 4, 49, 1.3, 1.8), INK); c.px(CX + dx + k * 4, 48, (255, 255, 255))
            c.px(CX + dx + k, 53, INK); c.px(CX + dx + k * 2, 52, INK)
        c.px(CX + dx, 52, INK)
        for k in range(-2, 3):
            c.px(CX + dx + k * 5, 64, LINEN[1]); c.px(CX + dx + k * 5 + 1, 64, LINEN[1])
        if step == 5:
            for n in range(9):
                x, y = polar(CX, 14, 180 + n * 22.5, 13 if n % 2 else 10)
                c.px(x, y, YELLOW[0]); c.px(x, y - 1, YELLOW[0]); c.px(x + 1, y, YELLOW[1])
        out.append(c.image())
    return out


# ---------- food and coin, cropped to 32x32 ----------
RICE = ramp('#ffffff', '#fbf6ec', '#d9cfd8', '#a294a8')
SALMON = ramp('#ffc49a', '#ff8d64', '#e36a50', '#a8443f')
NORI = ramp('#4d6a5c', '#2f4a44', '#223633', '#182426')
EGG = ramp('#fff2a0', '#ffd457', '#eba93f', '#a86f2d')
BLUEBOWL = ramp('#8fb8ff', '#5b82d8', '#4160ac', '#2a3b74')


def food(name):
    c, x, y = Canvas(), 40, 40
    if name == 'Salmon nigiri':
        c.part(ell(x, y + 5, 11, 6, 3), RICE, sh=2, hi=0)
        c.part(ell(x, y - 1, 13, 6, 2.6), SALMON, sh=2, hi=1)
        for k in (-6, 0, 6):
            c.raw(stroke([(x + k + 2, y - 4), (x + k - 1, y + 2)], .7), SALMON[0])
    elif name == 'Onigiri':
        c.part(stroke([(x, y - 6), (x - 7, y + 6), (x + 7, y + 6), (x, y - 6)], 5) | ell(x, y + 2, 6, 6), RICE, sh=2, hi=1)
        c.part((np.abs(X - x) < 5) & (Y > y + 2) & (Y < y + 11), NORI, sh=2, hi=0)
        for k in (-1, 1):
            c.px(x + k * 3, y - 1, INK); c.px(x + k * 3, y - 2, INK); c.px(x + k * 5, y, PINK[1])
        c.px(x, y, INK)
    elif name == 'Ramen':
        c.part(ell(x, y - 1, 13, 12) & (Y > y - 1), BLUEBOWL, sh=2, hi=0)
        c.part((np.abs(X - x) < 6) & (Y > y + 9) & (Y < y + 13), BLUEBOWL, sh=1, hi=0)
        c.part(ell(x, y - 1, 13.4, 5), ramp('#ffdf9a', '#eeb055', '#d48c40', '#8a5130'), sh=0, hi=1)
        for k in range(-6, 5, 3):
            c.raw(stroke([(x + k, y - 1), (x + k + 4, y + 2)], .6), EGG[0])
        c.part(ell(x - 5, y - 3, 4, 2.8), RICE, sh=0, hi=0); c.raw(ell(x - 5, y - 3, 1.9, 1.3), SALMON[1])
        c.part((X > x + 3) & (X < x + 9) & (Y > y - 12) & (Y < y - 2), NORI, sh=1, hi=1)
        c.raw(ell(x + 2, y + 1, 1.8, 1.1), GREEN[1])
    elif name == 'Omurice':
        c.part(ell(x, y + 7, 14, 4), PLATE, sh=1, hi=0)
        c.part(ell(x, y + 1, 11, 7, 2.3), EGG, sh=2, hi=2)
        c.raw(stroke([(x - 6, y - 1), (x - 3, y + 2), (x, y - 2), (x + 3, y + 2), (x + 6, y - 1)], 1.1), RED[1])
    elif name == 'Pancakes':
        c.part(ell(x, y + 9, 14, 3.4), PLATE, sh=1, hi=0)
        for k in range(3):
            c.part(ell(x + k % 2, y + 6 - k * 5, 11, 4, 2.6), ramp('#ffdca0', '#e8a657', '#c67c3f', '#824a30'), sh=1, hi=1)
        c.raw(ell(x + 1, y - 5, 7, 2) | (np.abs(X - x + 4) < 1.2) & (Y > y - 5) & (Y < y + 4) | (np.abs(X - x - 6) < 1.2) & (Y > y - 5) & (Y < y + 1), RUST[1])
        c.part((np.abs(X - x) < 3) & (np.abs(Y - y + 7) < 2), EGG, sh=1, hi=0)
    elif name == 'Milk tea':
        c.part(stroke([(x + 1, y - 12), (x + 1, y)], 1.5), PINK, sh=0, hi=0)
        cup = poly([(x - 9, y - 6), (x + 9, y - 6), (x + 6, y + 13), (x - 6, y + 13)])
        c.part(cup, ramp('#f7dcc0', '#dcae86', '#bd8765', '#7c5147'), sh=2, hi=0)
        for a, b in ((-4, 11), (0, 11), (4, 11), (-2, 8), (2, 8), (-4, 5), (4, 6)):
            c.raw((X >= x + a - 1) & (X <= x + a) & (Y >= y + b - 1) & (Y <= y + b), COCOA[3])
        c.part(ell(x, y - 6, 10, 2.2, 3), LINEN, sh=1, hi=0)
    elif name == 'Fish coin':
        c.part(ell(x, y, 12, 12), GOLD, sh=2, hi=2)
        c.raw(ell(x, y, 9.4, 9.4) & ~ell(x, y, 8.4, 8.4), GOLD[2])
        c.raw(ell(x - 1, y, 4.6, 3), GOLD[3]); c.raw(poly([(x + 3, y), (x + 7, y - 3), (x + 7, y + 3)]), GOLD[3])
        c.px(x - 3, y - 1, GOLD[0])
    return c.image().crop((24, 24, 56, 56))


FOODS = ['Salmon nigiri', 'Onigiri', 'Ramen', 'Omurice', 'Pancakes', 'Milk tea', 'Fish coin']


# ---------- rooms, 180x120, floor line at y=88 ----------
def room(kind):
    im = Image.new('RGB', (180, 120)); d = ImageDraw.Draw(im)
    R_ = lambda x0, y0, x1, y1, f, o=None: d.rectangle([x0, y0, x1, y1], fill=f, outline=o)
    ol = '#4a2f45'
    if kind == 'kitchen':
        R_(0, 0, 180, 88, '#ffd9b0')
        for y in range(48, 88, 8):
            for x in range(0, 184, 8):
                R_(x + (y // 8 % 2) * 4, y, x + 6 + (y // 8 % 2) * 4, y + 6, '#fff0da')
        for x in range(0, 180, 12):
            R_(x, 88, x + 11, 120, '#d98f62' if x // 12 % 2 else '#cf8258')
        R_(0, 88, 180, 89, '#a55f49')
        R_(14, 10, 58, 40, '#7ec8e8', ol); R_(16, 28, 56, 38, '#a8e0c0'); R_(35, 10, 37, 40, '#fff6e8', ol); R_(10, 40, 62, 43, '#fff6e8', ol)
        for i in range(4):
            x = 78 + i * 24
            d.polygon([(x, 4), (x + 22, 4), (x + 22, 24), (x + 11, 27), (x, 24)], fill='#e8505b' if i % 2 else '#43569c', outline=ol)
            d.ellipse([x + 7, 10, x + 15, 18], fill='#fff6e8')
        R_(76, 2, 176, 5, '#875032', ol)
        R_(0, 58, 46, 88, '#b0713f', ol); R_(0, 54, 48, 58, '#fff6e8', ol); R_(6, 63, 20, 84, '#c98a52', ol); R_(25, 63, 40, 84, '#c98a52', ol)
        d.ellipse([22, 44, 38, 54], fill='#e8505b', outline=ol); R_(28, 41, 32, 44, '#bd3550', ol)
        R_(134, 52, 180, 88, '#d5e2f0', ol); R_(140, 62, 174, 82, '#565b73', ol); R_(143, 65, 171, 77, '#ffb35c')
        for i in range(3): d.ellipse([140 + i * 12, 54, 145 + i * 12, 59], fill='#e8505b', outline=ol)
        d.rounded_rectangle([146, 38, 170, 51], 3, fill='#83c65c', outline=ol); R_(144, 36, 172, 38, '#5a9e50', ol)
    else:
        R_(0, 0, 180, 88, '#bfe3e6')
        for x in range(0, 180, 20): R_(x, 0, x + 9, 88, '#cdebeb')
        for y in range(88, 120, 8):
            for x in range(-20, 184, 16):
                R_(x + (y // 8 % 2) * 8, y, x + 7 + (y // 8 % 2) * 8, y + 7, '#f7f4f2')
                R_(x + 8 + (y // 8 % 2) * 8, y, x + 15 + (y // 8 % 2) * 8, y + 7, '#e3b7c9')
        R_(0, 86, 180, 88, '#7fa9b8')
        d.line([(0, 18), (180, 18)], fill=ol)
        for x, f in ((20, '#e8505b'), (62, '#ffd34f'), (100, '#7f5cc4'), (146, '#83c65c')):
            y = 18
            d.polygon([(x - 9, y), (x + 9, y), (x + 13, y + 7), (x + 8, y + 9), (x + 8, y + 24), (x - 8, y + 24), (x - 8, y + 9), (x - 13, y + 7)], fill=f, outline=ol)
        for x in (4, 142):
            d.rounded_rectangle([x, 50, x + 34, 88], 2, fill='#fbf6f8', outline=ol); R_(x, 57, x + 34, 58, '#c9c0d6')
            d.ellipse([x + 6, 61, x + 28, 83], fill='#7d8db3', outline=ol); d.ellipse([x + 9, 64, x + 25, 80], fill='#8fe0f0', outline=ol)
            d.pieslice([x + 9, 64, x + 25, 80], 10, 170, fill='#5a9fe0'); R_(x + 4, 52, x + 9, 54, '#e8505b'); R_(x + 27, 52, x + 30, 55, '#ffd34f')
    return im
