"""Pixel cats drawn in code. One body rig + coats + outfits + animations."""
import math
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw

W = H = 80
CX, G = 40, 73                       # centre x, ground y
OUT = (43, 29, 48)                   # outline: warm plum, not black
Y, X = np.mgrid[0:H, 0:W].astype(float)


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def ramp(hi, base, sh, line=None):
    r = [rgb(hi), rgb(base), rgb(sh)]
    r.append(rgb(line) if line else tuple(int(a * .55 + b * .45) for a, b in zip(r[2], OUT)))
    return r


def size(n):
    """Switch every drawing function to an n x n canvas."""
    global W, H, X, Y
    W = H = n
    Y, X = np.mgrid[0:n, 0:n].astype(float)
    ell.cache_clear()


# ---------- shapes ----------
@lru_cache(8192)
def ell(cx, cy, rx, ry, p=2.0):
    m = (np.abs((X - cx) / rx) ** p + np.abs((Y - cy) / ry) ** p) <= 1
    if min(rx, ry) >= 3:                 # trim the lone pixels round shapes leave at their tips
        n = sum(shift(m, a, b).astype(int) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        m &= n > 1
    return m


def poly(pts):
    im = Image.new('1', (W, H))
    ImageDraw.Draw(im).polygon([(round(a), round(b)) for a, b in pts], fill=1)
    return np.array(im)


def stroke(pts, r):
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        m |= (X - x0 - t * dx) ** 2 + (Y - y0 - t * dy) ** 2 <= r * r
    return m


def shift(m, dx, dy):
    o = np.zeros_like(m)
    o[max(dy, 0):H + min(dy, 0), max(dx, 0):W + min(dx, 0)] = \
        m[max(-dy, 0):H + min(-dy, 0), max(-dx, 0):W + min(-dx, 0)]
    return o


def grow(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)


class Canvas:
    def __init__(self):
        self.a = np.zeros((H, W, 4), np.uint8)

    def raw(self, m, c):
        self.a[m] = (*c, 255)

    def px(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H:
            self.a[y, x] = (*c, 255)

    def part(self, m, r, idx=None, ramps=None, sh=3, hi=2, outline=True):
        """Fill a shape with 3-tone shading and an outline.
        Outline is dark against empty space, soft against other parts."""
        ring = grow(m) & ~m
        if outline:
            empty = self.a[..., 3] == 0
            self.raw(ring & empty, OUT)
            self.raw(ring & ~empty, (ramps[0] if ramps else r)[3])
        ramps = ramps or [r]
        idx = np.zeros((H, W), int) if idx is None else idx
        dark = m & ~shift(m, -1, -sh) if sh else np.zeros_like(m)
        light = m & ~shift(m, 1, hi) & ~dark if hi else np.zeros_like(m)
        for i, q in enumerate(ramps):
            k = idx == i
            self.raw(m & k, q[1])
            self.raw(light & k, q[0])
            self.raw(dark & k, q[2])

    def image(self):
        return Image.fromarray(self.a)


INKY = (36, 24, 44)

# ---------- coats ----------
WHITE = ramp('#ffffff', '#fbf3ea', '#dccbd0', '#a88f9e')
BLACK = ramp('#6a6385', '#4a4562', '#393350', '#2b1d30')
ORANGE = ramp('#ffc873', '#f6a04d', '#d97a3a', '#a9552f')
RUST = ramp('#e98b3f', '#d9742f', '#b95a2a', '#8f4325')
GREY = ramp('#b9c4d6', '#97a4bd', '#76829f', '#59607d')
CREAM = ramp('#fff6e2', '#f5e3c6', '#dcc0a0', '#a98771')
COCOA = ramp('#8e6a5e', '#6f4f4a', '#573b3d', '#3b2730')
BROWN = ramp('#c69a72', '#a97c58', '#875d46', '#5f3f38')
UMBER = ramp('#7d5846', '#694636', '#54372f', '#3e2828')
PINK = ramp('#ffc3c9', '#f79aa9', '#dd7690', '#a9506f')


def tabby(part, u, v):
    if part == 'head':
        s = (np.abs(u) < 1.6) & (v < -5) | (np.abs(np.abs(u) - 5) < 1.1) & (v < -7)
        s |= (np.abs(u) > 13) & (np.abs(v - 1) < 1) | (np.abs(u) > 14) & (np.abs(v - 5) < 1)
        w = (np.abs(u) / 7) ** 2 + ((v - 8) / 5) ** 2 <= 1
        return np.where(w, 2, np.where(s, 1, 0))
    if part == 'body':
        w = (np.abs(u) / 6) ** 2 + ((v - 1) / 11) ** 2 <= 1
        s = (np.mod(v + 40, 5) < 2) & (np.abs(u) > 6)
        return np.where(w, 2, np.where(s, 1, 0))
    if part == 'tail':
        return np.where(np.mod(u + v + 60, 7) < 2.5, 1, 0)
    if part in ('arm', 'foot'):
        return np.where(v > -1, 2, 0)
    return np.zeros_like(u, int)


def tux(part, u, v):
    if part == 'head':
        w = (np.abs(u) < 1.5 + np.clip(v + 8, 0, 20) * .2) & (v > -9)      # blaze
        w |= (np.abs(u) / 8.5) ** 2 + ((v - 10) / 5) ** 2 <= 1               # muzzle
        return np.where(w, 1, 0)
    if part == 'body':
        return np.where((np.abs(u) / 7.5) ** 2 + ((v + 1) / 11) ** 2 <= 1, 1, 0)
    if part in ('arm', 'foot'):
        return np.where(v > -1.5, 1, 0)
    return np.zeros_like(u, int)


def calico(part, u, v):
    if part == 'head':
        a = ((u + 11) / 9) ** 2 + ((v + 7) / 8) ** 2 <= 1
        b = ((u - 12) / 8) ** 2 + ((v + 6) / 9) ** 2 <= 1
        return np.where(a, 1, np.where(b, 2, 0))
    if part == 'body':
        return np.where((u + 9) ** 2 + (v - 3) ** 2 < 36, 2, np.where((u - 9) ** 2 + (v + 3) ** 2 < 30, 1, 0))
    if part == 'tail':
        return np.where(u + v > 0, 1, 2)
    if part == 'earL':
        return np.ones_like(u, int)
    if part == 'earR':
        return np.full_like(u, 2, dtype=int)
    return np.zeros_like(u, int)


def points(part, u, v):
    if part == 'head':
        return np.where((u / 10.5) ** 2 + ((v - 4) / 8.5) ** 2 <= 1, 1, 0)
    if part == 'body':
        return np.zeros_like(u, int)
    return np.ones_like(u, int)


def plain(part, u, v):
    return np.zeros_like(u, int)


COATS = {
    'Tuxedo':  dict(r=[BLACK, WHITE], f=tux, iris='#f2cf5b'),
    'Orange':  dict(r=[ORANGE, RUST, WHITE], f=tabby, iris='#8fce6a'),
    'Calico':  dict(r=[WHITE, ORANGE, BLACK], f=calico, iris='#f2b84b'),
    'Siamese': dict(r=[CREAM, COCOA], f=points, iris='#7cc8f5'),
    'Blue':    dict(r=[GREY], f=plain, iris='#f5a742'),
    'Midnight': dict(r=[BLACK], f=plain, iris='#ffe066'),
    'Snow':    dict(r=[WHITE], f=plain, iris='#7cc8f5'),
    'Tabby':   dict(r=[BROWN, UMBER, CREAM], f=tabby, iris='#a7d65c'),
}

# ---------- cloth ----------
RED = ramp('#ff8078', '#e8505b', '#bd3550', '#7f2444')
NAVY = ramp('#5f78c4', '#43569c', '#333f78', '#262a54')
LINEN = ramp('#ffffff', '#f7f4f2', '#ccc7da', '#8f86a3')
GREEN = ramp('#b4e37a', '#83c65c', '#5a9e50', '#3b6d47')
PURPLE = ramp('#a987e6', '#7f5cc4', '#5f419b', '#3f2a6d')
YELLOW = ramp('#fff09a', '#ffd34f', '#e8a63a', '#a56a30')
TEAL = ramp('#7fe0d6', '#3fb8b4', '#2b8c93', '#1f5f70')
STEEL = ramp('#ffffff', '#d5e2f0', '#94a7c4', '#56648a')
IRON = ramp('#7d8399', '#565b73', '#41445a', '#2b2b3d')
WOOD = ramp('#d79a5b', '#b0713f', '#875032', '#5a3429')
SALMON = ramp('#ffc49a', '#ff8d64', '#e36a50', '#a8443f')
NORI = ramp('#4d6a5c', '#2f4a44', '#223633', '#182426')
OUTFITS = ['None', 'Chef', 'Ninja', 'Gym', 'Frog', 'Wizard', 'Diver',
           'Pirate', 'Astronaut', 'Bee', 'Strawberry', 'Sushi', 'Royal']


def polar(x, y, ang, d):
    a = math.radians(ang)
    return x + math.cos(a) * d, y + math.sin(a) * d


def draw_item(c, kind, x, y, ang, extra=0):
    """Held item. ang in degrees, 0 = right, -90 = up."""
    if kind == 'sword':
        g = polar(x, y, ang, 4)
        tip = polar(x, y, ang, 22)
        c.part(stroke([polar(x, y, ang, -3), g], 1.2), RED, sh=0, hi=0)
        c.part(stroke([g, tip], 1.8), STEEL, sh=1, hi=1)
        c.part(stroke([polar(*g, ang + 90, 4), polar(*g, ang - 90, 4)], 1.1), YELLOW, sh=0, hi=0)
    elif kind == 'pan':
        e = polar(x, y, ang, 9)
        c.part(stroke([(x, y), e], 1.2), WOOD, sh=0, hi=0)
        p = polar(x, y, ang, 17)
        c.part(ell(p[0], p[1], 8.5, 3.6), IRON, sh=2, hi=1)
        ey = p[1] - 2 - extra
        egg = ell(p[0], ey, 5.6, 2.4 if extra < 3 else 3)
        c.part(egg, LINEN, sh=1, hi=0)
        c.part(ell(p[0] - .5, ey - .8, 2.2, 1.5), YELLOW, sh=0, hi=1, outline=False)
    elif kind == 'dumbbell':
        c.part(stroke([(x - 6, y), (x + 6, y)], 1), STEEL, sh=0, hi=0)
        for s in (-1, 1):
            c.part(ell(x + s * 8, y, 2.4, 5, 4), IRON, sh=2, hi=1)
    elif kind == 'wand':
        t = polar(x, y, ang, 15)
        c.part(stroke([polar(x, y, ang, -3), t], 1.2), WOOD, sh=0, hi=0)
        star = [polar(t[0], t[1], -90 + i * 36, 6 if i % 2 == 0 else 2.6) for i in range(10)]
        c.part(poly(star), YELLOW, sh=2, hi=1)


def smear(c, x, y, r0, r1, a0, a1):
    """Sword swoosh: a crescent that thins out toward its start."""
    ang = np.degrees(np.arctan2(Y - y, X - x))
    t = np.clip((ang - a0) / (a1 - a0), 0, 1)
    d = np.hypot(X - x, Y - y)
    inside = (ang >= a0) & (ang <= a1) & (d <= r1)
    c.raw(inside & (d >= r1 - (r1 - r0) * t), rgb('#bfe9ff'))
    c.raw(inside & (d >= r1 - (r1 - r0) * t * .55), (255, 255, 255))


def cat(coat='Tuxedo', outfit='None', **p):
    """Draw one frame. All pose numbers are offsets in pixels."""
    q = dict(lift=0, squash=0, hx=0, hy=0, tail=0, eyes='open', look=0, mouth='w',
             al=(-12, -10), ar=(12, -10), fl=(0, 0), fr=(0, 0), item=None, ang=-90,
             extra=0, smear=None, lean=0, zz=0, front=False)
    q.update(p)
    K = COATS[coat]
    R, F = K['r'], K['f']
    c = Canvas()
    g = G - q['lift']
    bx, by = CX + q['lean'], g - 12 + q['squash']
    hx, hy = CX + q['hx'] + q['lean'], g - 33 + q['hy'] + q['squash']

    def fur(m, part, u, v, **kw):
        c.part(m, None, F(part, u, v), R, **kw)

    # tail
    s = q['tail']
    T = [(bx + 7, g - 5), (bx + 15, g - 5), (bx + 20, g - 10), (bx + 20 + s, g - 17), (bx + 23 + s * 1.6, g - 22)]
    fur(stroke(T, 2.7), 'tail', X - bx - 18, Y - g + 14, sh=2, hi=1)

    # cape sits behind the body
    if outfit == 'Wizard':
        c.part(poly([(bx - 8, by - 10), (bx + 8, by - 10), (bx + 20, g - 3), (bx + 14, g - 1), (bx - 14, g - 1), (bx - 20, g - 3)]), PURPLE, sh=3, hi=0)
    elif outfit == 'Royal':
        c.part(poly([(bx - 8, by - 10), (bx + 8, by - 10), (bx + 20, g - 2), (bx - 20, g - 2)]), RED, sh=3, hi=0)
        c.part(poly([(bx - 20, g - 5), (bx + 20, g - 5), (bx + 21, g - 1), (bx - 21, g - 1)]), LINEN, sh=1, hi=0)
    elif outfit == 'Bee':
        for k in (-1, 1):
            c.part(ell(bx + k * 17, by - 6 + q['tail'] % 2, 7, 5.5), ramp('#ffffff', '#dff4ff', '#b7dcf2', '#7fa6c4'), sh=2, hi=1)
    hand = (bx + q['ar'][0], g + q['ar'][1])

    # feet, body
    for k, f in ((-1, q['fl']), (1, q['fr'])):
        fx, fy = bx + k * 6 + f[0], g - 2 + f[1]
        if outfit == 'Diver':
            c.part(ell(fx + k * 1.5, fy + .5, 6, 2.6), TEAL, sh=1, hi=1)
        else:
            fur(ell(fx, fy, 4.6, 3.1), 'foot', X - fx, Y - fy, sh=1, hi=0)
    top, bot = by - 12, g - 2
    t = np.clip((Y - top) / (bot - top), 0, 1)
    body = (np.abs(X - bx) <= 8.2 + 4 * np.sin(t * 2.2)) & (Y >= top) & (Y <= bot)
    body &= ~((Y > bot - 1.5) & (np.abs(X - bx) > 9.5))
    fur(body, 'body', X - bx, Y - by, sh=3, hi=0)

    # torso clothes
    sleeve = None
    if outfit == 'Chef':
        ap = body & (np.abs(X - bx) < 8 + (Y - by) * .12) & (Y > by - 4)
        c.part(ap, LINEN, sh=2, hi=0)
        c.part(ell(bx, by + 5, 3.6, 2.4, 4) & body, LINEN, sh=1, hi=0)
        c.part(poly([(bx - 6, by - 9), (bx + 6, by - 9), (bx, by - 2)]), RED, sh=2, hi=1)
    elif outfit == 'Ninja':
        c.part(body & (Y < g - 4), NAVY, sh=3, hi=0)
        for i in range(8):
            c.px(bx - 4 + i, by - 9 + i, LINEN[1]); c.px(bx - 3 + i, by - 9 + i, LINEN[1])
            c.px(bx + 4 - i, by - 9 + i, LINEN[1]); c.px(bx + 3 - i, by - 9 + i, LINEN[2])
        c.part(body & (np.abs(Y - by - 2) < 1.6), RED, sh=1, hi=0)
        sleeve = NAVY
    elif outfit == 'Gym':
        c.part(body & (Y < by + 3) & ~ell(bx, by - 11, 5, 6), RED, sh=2, hi=0)
        c.part(body & (Y >= by + 4) & (Y < g - 4), NAVY, sh=2, hi=0)
        c.raw(body & (np.abs(np.abs(X - bx) - 9) < 1) & (Y >= by + 5) & (Y < g - 4), LINEN[1])
    elif outfit == 'Frog':
        c.part(body, GREEN, sh=3, hi=0)
        c.part(ell(bx, by + 1, 6.4, 8) & body, ramp('#f6ffd6', '#e6f7b4', '#c2dd8c', '#7fae5c'), sh=2, hi=0)
        sleeve = GREEN
    elif outfit == 'Wizard':
        c.part(ell(bx, by - 8, 9.5, 3) , PURPLE, sh=1, hi=1)
        c.part(ell(bx, by - 6, 2.3, 2.3), YELLOW, sh=1, hi=1)
    elif outfit == 'Diver':
        c.part(body, IRON, sh=3, hi=0)
        c.raw(body & (np.abs(np.abs(X - bx) - 7) < 1.2), TEAL[1])
        c.part(ell(bx, by - 1, 2.6, 2.6), STEEL, sh=1, hi=0)
        sleeve = IRON
    elif outfit == 'Pirate':
        c.part(body & (Y < g - 5), LINEN, sh=2, hi=0)
        c.raw(body & (Y < g - 5) & (np.mod(Y - round(by), 5) < 2), RED[1])
        c.part(body & (np.abs(Y - by - 4) < 1.8), WOOD, sh=1, hi=0)
        c.part(ell(bx, by + 4, 2.4, 2.2, 4), YELLOW, sh=0, hi=0)
    elif outfit == 'Astronaut':
        c.part(body, LINEN, sh=3, hi=0)
        c.part(ell(bx, by, 5.5, 4, 5), ramp('#b5c4e0', '#8c9dc4', '#6a7aa5', '#4b577d'), sh=1, hi=0)
        for i, k in enumerate((RED, YELLOW, GREEN)):
            c.raw((np.abs(X - round(bx) + 3 - i * 3) < 1) & (np.abs(Y - round(by)) < 1), k[1])
        sleeve = LINEN
    elif outfit == 'Bee':
        c.part(body, YELLOW, sh=3, hi=0)
        c.raw(body & (np.mod(Y - round(by) + 40, 7) < 3), IRON[2])
        sleeve = YELLOW
    elif outfit == 'Strawberry':
        c.part(body, RED, sh=3, hi=0)
        for a, b in ((-5, -5), (3, -6), (-1, -1), (6, 0), (-7, 2), (2, 4), (-3, 6), (7, 6)):
            c.px(bx + a, by + b, YELLOW[0]); c.px(bx + a, by + b + 1, YELLOW[0])
        sleeve = RED
    elif outfit == 'Sushi':
        c.part(body & (np.abs(Y - by - 1) < 4.5), NORI, sh=2, hi=1)
    elif outfit == 'Royal':
        c.part(ell(bx, by - 8, 10.5, 3.6), LINEN, sh=2, hi=0)
        for a in (-6, 0, 6):
            c.px(bx + a, by - 8, INKY); c.px(bx + a, by - 7, INKY)
        c.part(ell(bx, by - 4, 2.4, 2.4), YELLOW, sh=1, hi=1)

    # left arm (behind head)
    def arm(k, off):
        sx, sy = bx + k * 9, by - 6
        hxx, hyy = bx + off[0], g + off[1]
        m = stroke([(sx, sy), (hxx, hyy)], 3.2)
        fur(m, 'arm', X - hxx, Y - hyy, sh=2, hi=0)
        if sleeve:
            mm = m & (np.hypot(X - hxx, Y - hyy) > 3.8)
            c.part(mm, sleeve, sh=2, hi=0, outline=False)

    arm(-1, q['al'])
    if not q['front']:
        if q['item'] and q['item'] != 'dumbbell':
            draw_item(c, q['item'], *hand, q['ang'], q['extra'])
        arm(1, q['ar'])

    # ears then head
    for k, n in ((-1, 'earL'), (1, 'earR')):
        e = poly([(hx + k * 16, hy - 3), (hx + k * 15, hy - 20), (hx + k * 13, hy - 20), (hx + k * 3, hy - 11)])
        fur(e, n, X - hx, Y - hy, sh=0, hi=1)
        c.raw(poly([(hx + k * 13.5, hy - 8), (hx + k * 13.5, hy - 16), (hx + k * 7, hy - 10)]), PINK[1])
    head = ell(hx, hy, 18, 13.6, 2.5)
    fur(head, 'head', X - hx, Y - hy, sh=3, hi=2)

    # face
    L = q['look']
    ink = (36, 24, 44)
    fx = hx + L
    ey = hy + 2
    dark_face = R[F('head', np.array([[8.]]), np.array([[2.]]))[0, 0]] in (BLACK, COCOA)

    def lid(x, y):                                  # closed-eye line that shows on light or dark fur
        x, y = int(round(x)), int(round(y))
        c.px(x, y, rgb('#e9dcff') if under[y, x, :3].sum() < 400 else ink)

    under = c.a.astype(int)
    for k in (-1, 1):
        ex = fx + k * 8
        if q['eyes'] in ('open', 'angry'):
            c.raw(ell(ex, ey, 3.6, 4.4), ink)
            c.raw(ell(ex, ey, 2.7, 3.6), rgb(K['iris']))
            c.raw(ell(ex + (L > 0) * .5, ey, 2.2, 3.2), ink)
            for dx, dy in ((-2, -2), (-1, -2), (-2, -1), (-1, -1), (1, 2)):
                c.px(ex + dx, ey + dy, (255, 255, 255))
            if q['eyes'] == 'angry':
                fc = R[F('head', np.array([[k * 8.]]), np.array([[-2.]]))[0, 0]]
                for i in range(-4, 5):
                    yy = ey - 4 + (-(i * k)) * .45
                    for j in range(3):
                        c.px(ex + i, yy - j, fc[1])
                    c.px(ex + i, yy + 1, ink)
        elif q['eyes'] == 'happy':
            for i in range(-3, 4):
                yy = ey + (abs(i) - 1) * .9
                lid(ex + i, yy); lid(ex + i, yy + 1)
        else:                                       # blink / sleep
            for i in range(-3, 4):
                yy = ey + 2 - (abs(i) > 2)
                lid(ex + i, yy); lid(ex + i, yy + 1)
    for k in (-1, 1):                               # blush
        c.raw(ell(fx + k * 13, hy + 7, 2.2, 1.3) & head, PINK[0] if under[int(hy + 7), int(fx + k * 13), :3].sum() > 400 else PINK[2])
    for i in (-1, 0, 1):
        c.px(fx + i, hy + 5, PINK[2])
    c.px(fx, hy + 6, PINK[2])
    ml = rgb('#e9dcff') if R[F('head', np.array([[0.]]), np.array([[8.]]))[0, 0]] in (BLACK, COCOA) else ink
    if q['mouth'] == 'w':
        for dx, dy in ((0, 7), (-1, 8), (-2, 8), (-3, 7), (1, 8), (2, 8), (3, 7)):
            c.px(fx + dx, hy + dy, ml)
    else:
        c.raw(ell(fx, hy + 9, 2.8, 2.4), ink)
        c.raw(ell(fx, hy + 10.2, 1.7, 1.2), PINK[1])

    hat(c, outfit, hx, hy, head)
    if q['front']:                                  # raised arm passes in front of the head
        draw_item(c, q['item'], *hand, q['ang'], q['extra'])
        arm(1, q['ar'])
    if q['item'] == 'dumbbell':
        draw_item(c, 'dumbbell', *hand, 0)
    if q['smear']:
        smear(c, *q['smear'])
    if q['zz']:
        for n, (zx, zy, s) in enumerate(((hx + 18, hy - 14, 3), (hx + 24, hy - 23, 5))[:q['zz']]):
            for i in range(s):
                c.px(zx + i, zy, LINEN[1]); c.px(zx + i, zy + s - 1, LINEN[1]); c.px(zx + s - 1 - i, zy + i, LINEN[1])
    return c.image()


def hat(c, o, x, y, head):
    if o == 'Chef':
        puff = ell(x - 7, y - 22, 6.5, 6) | ell(x + 7, y - 22, 6.5, 6) | ell(x, y - 25, 8, 7)
        c.part(puff, LINEN, sh=3, hi=0)
        c.part(poly([(x - 9, y - 19), (x + 9, y - 19), (x + 9, y - 11), (x - 9, y - 11)]), LINEN, sh=2, hi=0)
    elif o == 'Ninja':
        c.part(poly([(x - 17, y - 7), (x - 27, y - 11), (x - 26, y - 6)]), RED, sh=1, hi=0)
        c.part(poly([(x - 17, y - 6), (x - 25, y - 2), (x - 21, y)]), RED, sh=1, hi=0)
        c.part(head & (np.abs(Y - y + 7 - .012 * (X - x) ** 2 * -1) < 2.4), RED, sh=1, hi=1)
        c.part(ell(x, y - 7, 5, 2.4, 4), STEEL, sh=1, hi=1)
    elif o == 'Gym':
        c.part(head & (np.abs(Y - y + 8) < 2.4), LINEN, sh=1, hi=0)
        c.raw(head & (np.abs(Y - y + 8) < .8), RED[1])
    elif o == 'Frog':
        hood = ell(x, y - 1, 20, 16, 2.4) & ~ell(x, y + 4, 15.5, 12, 2.6)
        for k in (-1, 1):
            c.part(ell(x + k * 11, y - 16, 5.8, 5.8), GREEN, sh=0, hi=1)
        c.part(hood, GREEN, sh=2, hi=2)
        for k in (-1, 1):
            c.raw(ell(x + k * 11, y - 17, 3.6, 3.6), LINEN[1])
            c.raw(ell(x + k * 10.6, y - 16.6, 2, 2.4), OUT)
            c.px(x + k * 11 - 1, y - 18, (255, 255, 255))
    elif o == 'Wizard':
        c.part(poly([(x - 12, y - 11), (x + 12, y - 11), (x + 6, y - 23), (x + 9, y - 32), (x - 1, y - 27)]), PURPLE, sh=3, hi=2)
        c.part(ell(x, y - 10, 20, 3.4), PURPLE, sh=2, hi=1)
        c.part(ell(x, y - 13, 11, 1.8, 3), YELLOW, sh=1, hi=0)
        for a, b in ((-2, -20), (4, -24), (-6, -17)):
            for d in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                c.px(x + a + d[0], y + b + d[1], YELLOW[0])
    elif o == 'Diver':
        c.part(stroke([(x + 17, y + 2), (x + 21, y - 4), (x + 21, y - 20)], 1.6), YELLOW, sh=0, hi=1)
        c.part(head & (np.abs(Y - y + 8) < 1.6), IRON, sh=0, hi=0)
        c.part(ell(x, y - 9, 12.5, 5.2, 3), YELLOW, sh=1, hi=1)
        c.part(ell(x, y - 9, 10, 3.4, 3), ramp('#d8fbff', '#8fe0f0', '#5fb9d8', '#33779c'), sh=1, hi=1)
    elif o == 'Pirate':
        c.part(poly([(x - 15, y - 10), (x + 15, y - 10), (x + 9, y - 22), (x, y - 26), (x - 9, y - 22)]), IRON, sh=3, hi=2)
        c.part(poly([(x - 23, y - 15), (x - 12, y - 11), (x + 12, y - 11), (x + 23, y - 15), (x + 17, y - 7), (x - 17, y - 7)]), IRON, sh=2, hi=0)
        c.raw(stroke([(x - 21, y - 14), (x - 12, y - 10), (x + 12, y - 10), (x + 21, y - 14)], .8), YELLOW[1])
        c.part(ell(x, y - 18, 4, 3.4), LINEN, sh=0, hi=0)
        for a, b in ((-2, -18), (2, -18), (-1, -15), (1, -15)):
            c.px(x + a, y + b, INKY)
    elif o == 'Astronaut':
        ring = ell(x, y - 2, 21, 18, 2.3) & ~ell(x, y + 1, 16.5, 13.4, 2.5)
        c.part(ring, LINEN, sh=2, hi=1)
        for k in (-1, 1):
            c.part(ell(x + k * 20.5, y, 3, 5, 3), RED, sh=1, hi=1)
        c.raw(stroke([(x - 13, y - 5), (x - 9, y - 9)], 1), (255, 255, 255))
        c.raw(stroke([(x - 14, y), (x - 14, y - 1)], .8), (255, 255, 255))
    elif o in ('Bee', 'Strawberry'):
        r = YELLOW if o == 'Bee' else RED
        hood = ell(x, y - 1, 20, 16.4, 2.4) & ~ell(x, y + 4, 15.5, 12, 2.6)
        if o == 'Bee':
            for k in (-1, 1):
                c.part(stroke([(x + k * 6, y - 15), (x + k * 8, y - 23), (x + k * 13, y - 26)], .8), IRON, sh=0, hi=0)
                c.part(ell(x + k * 13, y - 26, 3, 3), IRON, sh=0, hi=1)
        c.part(hood, r, sh=2, hi=2)
        if o == 'Bee':
            c.raw(hood & (np.abs(np.abs(X - x) - 9) < 2), IRON[2])
        else:
            for a, b in ((-12, -10), (-5, -13), (5, -13), (12, -10), (-17, -3), (17, -3), (-17, 5), (17, 5)):
                c.px(x + a, y + b, YELLOW[0]); c.px(x + a, y + b + 1, YELLOW[0])
            star = [polar(x, y - 15, -90 + i * 36, 11 if i % 2 == 0 else 4.5) for i in range(10)]
            c.part(poly([(a, y - 15 + (b - y + 15) * .55) for a, b in star]), GREEN, sh=1, hi=1)
            c.part(stroke([(x, y - 17), (x + 2, y - 23)], 1.3), GREEN, sh=0, hi=0)
    elif o == 'Sushi':
        c.part(ell(x, y - 14, 19, 6.8, 2.8), SALMON, sh=2, hi=2)
        for k in (-11, -4, 3, 10):
            c.raw(stroke([(x + k + 3, y - 19), (x + k - 1, y - 10)], .8), SALMON[0])
        c.part((np.abs(X - x) < 4) & (Y > y - 22) & (Y < y - 6), NORI, sh=2, hi=1)
    elif o == 'Royal':
        c.part(poly([(x - 11, y - 11), (x - 13, y - 24), (x - 6, y - 18), (x, y - 27), (x + 6, y - 18), (x + 13, y - 24), (x + 11, y - 11)]), YELLOW, sh=3, hi=2)
        for k, r in ((-7, TEAL), (0, RED), (7, TEAL)):
            c.part(ell(x + k, y - 14, 2, 2), r, sh=0, hi=1)


# ---------- animations ----------
def frames(name):
    P = lambda **k: k
    if name == 'idle':
        return [P(), P(hy=1, tail=1), P(hy=1, squash=1, tail=2), P(hy=1, tail=1, eyes='blink'), P(tail=0), P(tail=-1)]
    if name == 'walk':
        return [P(fl=(1, -3), al=(-9, -9), ar=(13, -12), look=2, hy=-1, tail=1), P(look=2, tail=2, hy=1),
                P(fr=(1, -3), al=(-13, -12), ar=(9, -9), look=2, hy=-1, tail=1), P(look=2, tail=0, hy=1)]
    if name == 'slash':
        return [P(item='sword', ar=(13, -14), ang=-60, eyes='angry', look=2),
                P(item='sword', ar=(21, -27), ang=-100, eyes='angry', look=2, lean=-4, squash=1, front=True),
                P(item='sword', ar=(17, -17), ang=0, eyes='angry', look=3, lean=3, mouth='o', smear=(46, 53, 20, 32, -95, 5)),
                P(item='sword', ar=(15, -13), ang=22, eyes='angry', look=3, lean=3, squash=1, mouth='o', smear=(46, 53, 25, 32, -40, 25)),
                P(item='sword', ar=(14, -12), ang=18, eyes='angry', look=2, lean=1)]
    if name == 'cook':
        return [P(item='pan', ar=(9, -15), ang=0, look=2, extra=0), P(item='pan', ar=(9, -13), ang=0, look=2, squash=1, extra=0),
                P(item='pan', ar=(9, -18), ang=-6, look=2, extra=9, eyes='happy', mouth='o'),
                P(item='pan', ar=(9, -17), ang=0, look=2, extra=14, eyes='happy', mouth='o'),
                P(item='pan', ar=(9, -15), ang=0, look=2, extra=6, eyes='happy')]
    if name == 'lift':
        return [P(item='dumbbell', ar=(19, -12), squash=1), P(item='dumbbell', ar=(21, -19), eyes='angry'),
                P(item='dumbbell', ar=(22, -30), eyes='angry', mouth='o', hy=-1), P(item='dumbbell', ar=(21, -20))]
    if name == 'happy':
        return [P(squash=2, eyes='happy'), P(lift=6, al=(-16, -22), ar=(16, -22), eyes='happy', mouth='o', tail=2),
                P(lift=9, al=(-17, -25), ar=(17, -25), eyes='happy', mouth='o', tail=3, fl=(-1, 1), fr=(1, 1)),
                P(lift=5, al=(-16, -22), ar=(16, -22), eyes='happy', mouth='o', tail=1)]
    if name == 'sleep':
        return [P(eyes='sleep', hy=4, squash=2, zz=1, tail=-2), P(eyes='sleep', hy=5, squash=2, zz=2, tail=-2)]


ANIMS = {'idle': 5, 'walk': 7, 'slash': 10, 'cook': 6, 'lift': 5, 'happy': 8, 'sleep': 1.5}   # frames per second
