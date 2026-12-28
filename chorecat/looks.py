"""Five other ways the cats could look. Each draws idle, slash (ninja) and cook (chef)."""
import cats as K
from cats import *

INK = (36, 24, 44)
WHT = (255, 255, 255)
PALE = rgb('#e9dcff')


def item(c, kind, x, y, ang, s=1.0, extra=0, grip=RED):
    p = lambda d, a=ang, o=(x, y): polar(o[0], o[1], a, d * s)
    if kind == 'sword':
        g, tip = p(4), p(22)
        c.part(stroke([p(-3), g], max(.6, 1.2 * s)), grip, sh=0, hi=0)
        c.part(stroke([g, tip], max(.6, 1.8 * s)), STEEL, sh=1 if s >= 1 else 0, hi=1 if s >= 1 else 0)
        c.part(stroke([p(4, ang + 90, g), p(4, ang - 90, g)], max(.6, 1.1 * s)), YELLOW, sh=0, hi=0)
    else:
        c.part(stroke([(x, y), p(9)], max(.6, 1.2 * s)), WOOD, sh=0, hi=0)
        q = p(17)
        c.part(ell(q[0], q[1], 8.5 * s, max(1.6, 3.6 * s)), IRON, sh=1, hi=1 if s >= 1 else 0)
        ey = q[1] - (2 + extra) * s
        c.part(ell(q[0], ey, 5.6 * s, max(1.1, 2.6 * s)), LINEN, sh=0, hi=0)
        c.raw(ell(q[0], ey - .5 * s, 2.2 * s, max(.6, 1.5 * s)), YELLOW[1])


def wear(c, kind, x, y, s, head):
    """Hat sized to the head. y is the brow line."""
    if kind == 'Chef':
        c.part(ell(x - 7 * s, y - 12 * s, 6.5 * s, 6 * s) | ell(x + 7 * s, y - 12 * s, 6.5 * s, 6 * s) | ell(x, y - 15 * s, 8 * s, 7 * s), LINEN, sh=round(3 * s), hi=0)
        c.part((np.abs(K.X - x) <= 9 * s) & (K.Y >= y - 9 * s) & (K.Y <= y - 1), LINEN, sh=round(2 * s), hi=0)
    elif kind == 'Ninja':
        w = head.any(0).nonzero()[0].min()
        for a, b, e in ((-3, 9, -5), (2, 7, 6)):
            c.part(poly([(w, y), (w - b * s, y + e * s - 2 * s), (w - b * s + s, y + e * s + 3 * s)]), RED, sh=0, hi=0)
        c.part(head & (np.abs(K.Y - y) < max(1.1, 2.4 * s)), RED, sh=1 if s > .6 else 0, hi=0)
        if s > .6:
            c.part(ell(x, y, 5 * s, 2.4 * s, 4), STEEL, sh=1, hi=1)


# shared timing: idle x4, slash x5, cook x5
IDLE = [dict(), dict(sq=1), dict(sq=1, eyes='blink'), dict()]
SLASH = [dict(k='sword', h=0, ang=-60), dict(k='sword', h=1, ang=-105), dict(k='sword', h=2, ang=0, sm=(-95, 5)),
         dict(k='sword', h=3, ang=22, sm=(-40, 25)), dict(k='sword', h=3, ang=18)]
COOK = [dict(k='pan', h=0, ang=0), dict(k='pan', h=0, ang=0, sq=1), dict(k='pan', h=0, ang=-5, extra=9, eyes='happy'),
        dict(k='pan', h=0, ang=0, extra=14, eyes='happy'), dict(k='pan', h=0, ang=0, extra=6, eyes='happy')]


def simple_eye(c, x, y, state, r=(2, 3), ink=INK, glint=True):
    if state == 'blink':
        c.raw((np.abs(K.X - round(x)) <= r[0] + .5) & (K.Y == round(y) + 1), ink)
    elif state == 'happy':
        n = int(r[0]) + 1
        for i in range(-n, n + 1):
            c.px(x + i, y + abs(i) * .8 - 1, ink)
            if n > 2:
                c.px(x + i, y + abs(i) * .8, ink)
    else:
        c.raw(ell(x, y, r[0] + .4, r[1] + .4), ink)
        if glint:
            c.px(x - 1, y - 1, WHT)
            if r[1] > 2.5:
                c.px(x - 1, y - 2, WHT); c.px(x, y - 2, WHT)


def fur_at(coat, part, u, v):
    q = COATS[coat]
    return q['r'][q['f'](part, np.array([[float(u)]]), np.array([[float(v)]]))[0, 0]]


def eye_on(coat, u, v):
    """Dot-eye colour: the cat's own eye colour when the fur is too dark for ink."""
    return rgb(COATS[coat]['iris']) if fur_at(coat, 'head', u, v) in (BLACK, COCOA) else INK


def ink_on(coat, u, v):
    return PALE if fur_at(coat, 'head', u, v) in (BLACK, COCOA) else INK


# ---------- Mochi: one soft blob ----------
def mochi(coat, fit, sq=0, eyes='open', k=None, h=0, ang=0, extra=0, sm=None):
    R, F = COATS[coat]['r'], COATS[coat]['f']
    c, x, g = Canvas(), 36, 73
    rx, ry = 22 + sq, 17.5 - sq
    y = round(g - ry)
    lean = {1: -2, 2: 2, 3: 2}.get(h, 0) if k == 'sword' else 0
    x += lean
    c.part(ell(x + rx - 1, g - 8, 5.5, 5), None, F('tail', K.X * 0 + 3, K.Y * 0 + 3), R, sh=1, hi=1)
    for s in (-1, 1):
        e = poly([(x + s * 18, y - 6), (x + s * 15, y - ry - 7), (x + s * 12, y - ry - 7), (x + s * 5, y - ry + 3)])
        c.part(e, None, F('earL' if s < 0 else 'earR', K.X, K.Y), R, sh=0, hi=1)
        c.raw(poly([(x + s * 14, y - ry + 2), (x + s * 13, y - ry - 3), (x + s * 9, y - ry + 1)]), PINK[1])
    b = ell(x, y, rx, ry, 2.5) & (K.Y <= g)
    c.part(b, None, F('head', (K.X - x) * 18 / rx, (K.Y - y + 2) * 13.6 / ry), R, sh=4, hi=2)
    for s in (-1, 1):
        c.part(ell(x + s * 9, g - .5, 4.5, 2.2), None, F('foot', K.X * 0, K.Y * 0), R, sh=0, hi=0)
    for s in (-1, 1):
        simple_eye(c, x + s * 10, y - 1, eyes, (1.6, 2.4), eye_on(coat, s * 8, 0))
        c.raw(ell(x + s * 15, y + 4, 2.6, 1.6) & b, PINK[0] if fur_at(coat, 'head', s * 12, 4) not in (BLACK, COCOA) else PINK[2])
    m = ink_on(coat, 0, 4)
    for dx, dy in ((0, 1), (-1, 2), (-2, 2), (-3, 1), (1, 2), (2, 2), (3, 1)):
        c.px(x + dx, y + dy, m)
    if fit == 'Chef':
        c.part(poly([(x - 6, y + 7), (x + 6, y + 7), (x, y + 13)]), RED, sh=1, hi=1)
    wear(c, fit, x, y - ry + 6, .95, b)
    if k:
        hx, hy = [(x + 19, y + 6), (x + 22, y - 8), (x + 22, y + 3), (x + 21, y + 7)][h]
        if sm: smear(c, x + 14, y + 4, 16, 27, *sm)
        item(c, k, hx, hy, ang, .7 if k == 'sword' else .85, extra)
        c.part(ell(hx, hy, 3.4, 3.2), None, F('foot', K.X * 0, K.Y * 0), R, sh=1, hi=0)
    return c.image()


# ---------- Tiny: 32 pixels, flat colour, like an old handheld game ----------
def tiny(coat, fit, sq=0, eyes='open', k=None, h=0, ang=0, extra=0, sm=None):
    R, F = COATS[coat]['r'], COATS[coat]['f']
    c, x, g = Canvas(), 13, 30
    y = g - 13 + sq
    kw = dict(sh=0, hi=0)
    c.part(stroke([(x + 4, g - 2), (x + 8, g - 3), (x + 8, g - 7)], .9), None, F('tail', K.X * 0 + 3, K.Y * 0 + 3), R, **kw)
    body = (np.abs(K.X - x) <= 4) & (K.Y >= g - 8) & (K.Y <= g - 1)
    c.part(body, None, F('body', (K.X - x) * 2.2, (K.Y - g + 4) * 2), R, sh=1, hi=0)
    c.raw((np.abs(K.X - x) == 0) & (K.Y == g - 1), OUT)
    if fit == 'Chef':
        c.raw(body & (np.abs(K.X - x) <= 2) & (K.Y > g - 6), LINEN[1]); c.raw(body & (np.abs(K.X - x) <= 2) & (K.Y == g - 7), RED[1])
    if fit == 'Ninja':
        c.raw(body & (K.Y < g - 2), NAVY[1]); c.raw(body & (K.Y == g - 4), RED[1])
    for s in (-1, 1):
        e = poly([(x + s * 8, y - 3), (x + s * 8, y - 10), (x + s * 7, y - 10), (x + s * 2, y - 5)])
        c.part(e, None, F('earL' if s < 0 else 'earR', K.X, K.Y), R, **kw)
        c.px(x + s * 7, y - 7, PINK[1]); c.px(x + s * 6, y - 6, PINK[1]); c.px(x + s * 7, y - 6, PINK[1])
    b = ell(x, y, 9.3, 6.4, 2.8)
    c.part(b, None, F('head', (K.X - x) * 2, (K.Y - y) * 2.1), R, sh=1, hi=0)
    for s in (-1, 1):
        q = eye_on(coat, s * 8, 2)
        for j in ((1, 2) if eyes == 'open' else (2,) if eyes == 'blink' else (1,)):
            c.px(x + s * 4, y + j - 1, q); c.px(x + s * 4 + (1 if s < 0 else -1), y + j - 1, q) if eyes == 'open' else None
        if eyes != 'open':
            c.px(x + s * 5, y + 1, q); c.px(x + s * 3, y + 1, q)
        c.px(x + s * 6, y + 3, PINK[1]); c.px(x + s * 7, y + 3, PINK[1])
    c.px(x, y + 2, PINK[2]); c.px(x - 1, y + 3, ink_on(coat, 0, 7)); c.px(x + 1, y + 3, ink_on(coat, 0, 7))
    if fit == 'Chef':
        c.part((np.abs(K.X - x) <= 4) & (K.Y >= y - 9) & (K.Y <= y - 5) | (np.abs(K.X - x) <= 6) & (K.Y >= y - 12) & (K.Y <= y - 9), LINEN, sh=1, hi=0)
    elif fit == 'Ninja':
        c.raw(b & (np.abs(K.Y - y + 3) <= .5), RED[1]); c.raw((K.Y == y - 3) & (K.X >= x - 12) & (K.X < x - 9), RED[2])
        c.raw((K.Y == y - 2) & (K.X >= x - 11) & (K.X < x - 9), RED[2])
    if k:
        hx, hy = [(x + 6, g - 6), (x + 10, y - 1), (x + 7, g - 7), (x + 7, g - 5)][h]
        if sm: smear(c, x + 3, g - 7, 9, 14, *sm)
        if k == 'sword':
            blade = stroke([polar(hx, hy, ang, 2), polar(hx, hy, ang, 9)], .5)
            c.part(blade, STEEL, **kw); c.raw(blade, WHT)
            q = polar(hx, hy, ang, 2)
            for d in (-1, 0, 1):
                c.px(*polar(*q, ang + 90, d), YELLOW[1])
        else:
            c.raw((K.Y == hy) & (K.X > hx) & (K.X <= hx + 3), WOOD[1])
            c.part((K.Y >= hy) & (K.Y <= hy + 1) & (K.X >= hx + 4) & (K.X <= hx + 9), IRON, **kw)
            ey = hy - 1 - round(extra * .4)
            c.raw((K.Y == ey) & (K.X >= hx + 5) & (K.X <= hx + 8), WHT); c.raw((K.Y == ey) & (K.X >= hx + 6) & (K.X <= hx + 7), YELLOW[1])
        c.part((np.abs(K.X - hx) <= .6) & (np.abs(K.Y - hy) <= .6), None, F('foot', K.X * 0, K.Y * 0), R, **kw)
    return c.image()


# ---------- Noodle: tall, silly, googly ----------
def noodle(coat, fit, sq=0, eyes='open', k=None, h=0, ang=0, extra=0, sm=None):
    R, F = COATS[coat]['r'], COATS[coat]['f']
    c, x, g = Canvas(), 34, 75
    lean = {1: -4, 2: 5, 3: 4}.get(h, 0) if k == 'sword' else sq
    tx, ty = x + lean, g - 50 + sq * 2                       # top of the tube
    foot = F('foot', K.X * 0, K.Y * 0)
    c.part(stroke([(x + 6, g - 13), (x + 16, g - 12), (x + 19, g - 22), (x + 15, g - 28), (x + 20, g - 33)], 1.5), None, F('tail', K.X - x - 18, K.Y - g + 14), R, sh=0, hi=0)
    for s in (-1, 1):
        c.part(stroke([(x + s * 4, g - 9), (x + s * 5, g - 2)], 1.5), None, foot * 0, R, sh=0, hi=0)
        c.part(ell(x + s * 6.5, g - 1.5, 4, 1.8), None, foot, R, sh=0, hi=0)
    for s in (-1, 1):
        e = poly([(tx + s * 9, ty + 4), (tx + s * 10, ty - 9), (tx + s * 8, ty - 9), (tx + s * 1, ty - 1)])
        c.part(e, None, F('earL' if s < 0 else 'earR', K.X, K.Y), R, sh=0, hi=1)
        c.raw(poly([(tx + s * 8, ty), (tx + s * 8, ty - 5), (tx + s * 5, ty - 1)]), PINK[1])
    b = stroke([(tx, ty + 9), ((tx + x) / 2 + lean * .1, g - 32), (x, g - 18)], 10.5)
    split = K.Y > ty + 23
    idx = np.where(split, F('body', (K.X - x) * 1.1, (K.Y - g + 22) * .7), F('head', (K.X - tx) * 1.75, (K.Y - ty - 10) * 1.0))
    c.part(b, None, idx, R, sh=2, hi=2)
    if fit == 'Chef':
        c.part(b & (np.abs(K.X - x) < 8) & (K.Y > g - 26), LINEN, sh=2, hi=0)
        c.part(b & (np.abs(K.Y - ty - 25) < 1.6), RED, sh=0, hi=0)
    if fit == 'Ninja':
        c.part(b & (K.Y > ty + 25), NAVY, sh=2, hi=0); c.part(b & (np.abs(K.Y - g + 20) < 2), RED, sh=1, hi=0)
    for s in (-1, 1):                                       # googly eyes, never quite agreeing
        ex, ey = tx + s * 4.6, ty + 8 + (s > 0)
        if eyes == 'open':
            c.part(ell(ex, ey, 4.3, 4.5), LINEN, sh=0, hi=0, outline=False)
            c.raw(grow(ell(ex, ey, 4.3, 4.5)) & ~ell(ex, ey, 4.3, 4.5), INK)
            c.raw(ell(ex + (1.5 if k else -s * 1.2), ey + (0 if s < 0 else 1), 1.4, 1.5), INK)
        else:
            c.part(ell(ex, ey, 4.3, 4.5), None, F('head', K.X * 0 + s * 8, K.Y * 0), R, sh=0, hi=0)
            simple_eye(c, ex, ey, eyes, (2, 2), ink_on(coat, s * 8, 0))
    c.part(ell(tx, ty + 14, 3, 1.8), PINK, sh=0, hi=1)
    m = ink_on(coat, 0, 7)
    for dx in range(-5, 6):
        c.px(tx + dx, ty + 19 - (abs(dx) > 3), m)
    c.px(tx + 2, ty + 20, WHT); c.px(tx + 2, ty + 21, WHT)    # one snaggle tooth
    wear(c, fit, tx, ty + 1, .72, b & (K.Y < ty + 10))
    c.part(stroke([(x - 9, g - 25), (x - 15, g - 19), (x - 12, g - 13)], 1.5), None, foot * 0, R, sh=0, hi=0)
    c.part(ell(x - 12, g - 12, 2.5, 2.5), None, foot, R, sh=0, hi=0)
    if k:
        hx, hy = [(x + 17, g - 24), (x + 17, g - 46), (x + 23, g - 26), (x + 22, g - 20)][h]
        if sm: smear(c, x + 12, g - 26, 20, 32, *sm)
        item(c, k, hx, hy, ang, .85, extra)
    else:
        hx, hy = x + 14, g - 13
    c.part(stroke([(x + 9, g - 25), (x + 15, g - 21 if h != 1 else g - 32), (hx, hy)], 1.5), None, foot * 0, R, sh=0, hi=0)
    c.part(ell(hx, hy, 2.5, 2.5), None, foot, R, sh=0, hi=0)
    return c.image()


# ---------- House cat: four legs, side on, sword in its mouth ----------
def side_coat(coat, part):
    x, y = K.X, K.Y
    z = np.zeros_like(x, int)
    if coat in ('Orange', 'Tabby'):
        return np.where((np.mod(x - (y - 50) * .3, 7) < 2.4) & (part == 'body'), 1, np.where(part in ('paw', 'chest'), 2, 0))
    if coat == 'Tuxedo':
        return z + (part in ('paw', 'chest'))
    if coat == 'Calico':
        return np.where((x - 24) ** 2 + (y - 52) ** 2 < 70, 1, np.where((x - 38) ** 2 + (y - 48) ** 2 < 45, 2, 0)) if part == 'body' else z + 2 * (part == 'tail')
    if coat == 'Siamese':
        return z + (part in ('leg', 'tail', 'paw'))
    return z


def house(coat, fit, sq=0, eyes='open', k=None, h=0, ang=0, extra=0, sm=None):
    R, F = COATS[coat]['r'], COATS[coat]['f']
    c, g = Canvas(), 74
    S = lambda p: side_coat(coat, p)
    P = lambda m, p, **kw: c.part(m, None, S(p), R, **kw)
    def leg(pts, r=3):
        P(stroke(pts, r), 'leg', sh=0, hi=0)
        e = pts[-1]; P(ell(e[0] + 1, e[1] + 1, r + 1, r - .4), 'paw', sh=0, hi=0)
    if k == 'sword':                                         # on all fours
        dx = [0, -4, 5, 5, 3][h if ang != 18 else 4]
        P(stroke([(14 + dx, 50), (7 + dx, 42), (8 + dx, 32), (4 + dx, 26)], 2.4), 'tail', sh=0, hi=1)
        leg([(20 + dx, 58), (15 if h != 1 else 20, g - 3)]); leg([(38 + dx, 58), (43 if h != 1 else 38, g - 3)])
        P(stroke([(19 + dx, 53), (38 + dx, 51)], 9.5), 'body', sh=3, hi=2)
        leg([(24 + dx, 59), (24, g - 2)]); leg([(42 + dx, 58), (48 if h > 1 else 42, g - 2)])
        P(ell(43 + dx, 54, 5, 6), 'chest', sh=2, hi=0, outline=False)
        if fit == 'Ninja':
            c.part(stroke([(38 + dx, 42), (43 + dx, 50)], 3), RED, sh=1, hi=0)
        hx, hy = 48 + dx, 39
    else:                                                    # sitting
        P(stroke([(20, 69), (10, 71), (5, 66), (8 - sq, 60)], 2.6), 'tail', sh=1, hi=0)
        P(stroke([(31, 58), (42, 44)], 9.5) | ell(29, 62, 14, 11.5) & (K.Y < g), 'body', sh=3, hi=1)
        P(ell(45, 53, 5, 9), 'chest', sh=2, hi=0, outline=False)
        leg([(41, 56), (42, g - 2)])
        if k != 'pan':
            leg([(46, 56), (48, g - 2)])
        P(stroke([(26, 63), (32, 68), (35, g - 2)], 4) & (K.Y < g), 'leg', sh=0, hi=0)
        P(ell(37, g - 1.5, 5, 2.2), 'paw', sh=0, hi=0)
        if fit == 'Chef':
            c.part(poly([(36, 46), (52, 42), (50, 53)]), RED, sh=2, hi=1)
        hx, hy = 46, 32 + sq
    for s, n in ((1, 'earR'), (-1, 'earL')):
        ex = hx + (-6 if s < 0 else 5)
        c.part(poly([(ex - 5, hy - 5), (ex - 2 + s, hy - 16), (ex + s, hy - 16), (ex + 5, hy - 6)]), None, F(n, K.X, K.Y), R, sh=0, hi=1)
        c.raw(poly([(ex - 2, hy - 7), (ex + s - 1, hy - 12), (ex + 2, hy - 7)]), PINK[1])
    head = ell(hx, hy, 12.5, 10, 2.2) | ell(hx + 8, hy + 4, 6.5, 4.6)
    c.part(head, None, F('head', (K.X - hx - 5) * 1.3, (K.Y - hy) * 1.35), R, sh=2, hi=2)
    for ex, w in ((hx - 1, 2.6), (hx + 9, 2)):
        q = ink_on(coat, (ex - hx - 5) * 1.3, 0)
        if eyes == 'open':
            c.raw(ell(ex, hy, w + .8, 3.6), INK); c.raw(ell(ex, hy, w, 2.8), rgb(COATS[coat]['iris']))
            c.raw((np.abs(K.X - round(ex + .5)) < .6) & (np.abs(K.Y - hy) < 2.5), INK); c.px(ex - 1, hy - 1, WHT)
        else:
            simple_eye(c, ex, hy, eyes, (2, 2), q)
    c.px(hx + 12, hy + 3, PINK[2]); c.px(hx + 13, hy + 3, PINK[2]); c.px(hx + 12, hy + 4, PINK[2])
    for i in range(5):
        c.px(hx + 8 + i, hy + 7 - (i in (0, 4)), ink_on(coat, 5, 7))
    for i in range(4):                                       # whiskers
        c.px(hx + 2 - i, hy + 5 + i * .4, LINEN[2]); c.px(hx + 2 - i, hy + 3, LINEN[2])
    wear(c, fit, hx, hy - 5, .72, head)
    if k == 'sword':
        mx, my = hx + 11, hy + 7
        if sm: smear(c, mx - 12, my + 2, 18, 30, *sm)
        item(c, k, mx, my, ang + (25 if h == 1 else 0), .9, grip=NAVY)
    elif k == 'pan':
        leg([(46, 54), (55, 55)], 2.8)
        item(c, k, 57, 55, ang, .8, extra)
    return c.image()


# ---------- Chonk: 120 pixels, softer shading ----------
def chonk(coat, fit, sq=0, eyes='open', k=None, h=0, ang=0, extra=0, sm=None):
    R, F = COATS[coat]['r'], COATS[coat]['f']
    c, x, g = Canvas(), 50, 112
    x += {1: -3, 2: 3, 3: 3}.get(h, 0) if k == 'sword' else 0
    chk = np.mod(K.X + K.Y, 2) == 0

    def soft(m, part, u, v, d=5, idx=None):
        i = F(part, u, v) if idx is None else idx
        c.part(m, None, i, R, sh=d, hi=2)
        band = m & ~shift(m, -2, -d - 3) & shift(m, -1, -d) & chk          # dithered edge to the shadow
        glow = m & ~shift(m, 2, 5) & shift(m, 1, 2) & chk
        for n, q in enumerate(R):
            c.raw(band & (i == n), q[2]); c.raw(glow & (i == n), q[0])

    soft(stroke([(x + 24, g - 8), (x + 38, g - 7), (x + 43, g - 16), (x + 40, g - 26 - sq)], 5.4), 'tail', K.X - x - 36, K.Y - g + 14, 3)
    yb = g - 29 + sq
    body = ell(x, yb, 32, 30, 2.35) & (K.Y <= g - 1)
    soft(body, 'body', (K.X - x) * .4, (K.Y - yb) * .42, 6)
    if fit == 'Chef':
        c.part(body & (np.abs(K.X - x) < 19) & (K.Y > g - 32), LINEN, sh=3, hi=0)
        c.part(ell(x, g - 14, 8, 5.5, 4), LINEN, sh=2, hi=0)
    if fit == 'Ninja':
        c.part(body & (K.Y < g - 8), NAVY, sh=5, hi=0)
        for i in range(22):
            for j in range(3):
                c.px(x - 12 + i, g - 44 + i * .9 + j, LINEN[1]); c.px(x + 12 - i, g - 44 + i * .9 + j, LINEN[1 + (j == 2)])
        c.part(body & (np.abs(K.Y - g + 19) < 3.6), RED, sh=2, hi=1)
    for s in (-1, 1):
        fx = x + s * 15
        soft(ell(fx, g - 4, 10, 5.4, 2.3), 'foot', K.X * 0, K.Y * 0, 2)
        for t in (-3, 3):
            c.raw((K.X == round(fx + t)) & (K.Y > g - 4) & (K.Y < g), fur_at(coat, 'foot', 0, 0)[3])
    sleeve = NAVY if fit == 'Ninja' else None

    def arm(s, hx, hy):
        m = stroke([(x + s * 25, g - 40), (hx, hy)], 6.6)
        soft(m, 'arm', K.X - hx, (K.Y - hy) + 1, 3)
        if sleeve:
            c.part(m & (np.hypot(K.X - hx, K.Y - hy) > 8), sleeve, sh=3, hi=0, outline=False)
    arm(-1, x - 30, g - 21)
    hy = g - 63 + sq * 2
    for s in (-1, 1):
        e = poly([(x + s * 25, hy - 4), (x + s * 25, hy - 27), (x + s * 21, hy - 29), (x + s * 6, hy - 16)])
        c.part(e, None, F('earL' if s < 0 else 'earR', K.X, K.Y), R, sh=0, hi=2)
        c.part(poly([(x + s * 21, hy - 12), (x + s * 21, hy - 23), (x + s * 11, hy - 15)]), PINK, sh=0, hi=0, outline=False)
    head = ell(x, hy, 28, 20.5, 2.3) | ell(x - 17, hy + 8, 12.5, 11) | ell(x + 17, hy + 8, 12.5, 11)
    soft(head, 'head', (K.X - x) * .62, (K.Y - hy) * .68, 4)
    L = 2 if k else 0
    for s in (-1, 1):
        ex, ey = x + s * 13 + L, hy + 3
        q = ink_on(coat, s * 8, 2)
        if eyes == 'open':
            ir = rgb(COATS[coat]['iris'])
            c.raw(ell(ex, ey, 6.3, 6.6), INK); c.raw(ell(ex, ey, 5.2, 5.6), ir)
            c.raw(ell(ex, ey, 5.2, 5.6) & (K.Y < ey - 1), tuple(int(v * .7) for v in ir))
            c.raw(ell(ex + L * .4, ey, 3.5, 4.6), INK)
            c.raw(ell(ex - 2, ey - 2, 1.6, 1.6), WHT); c.px(ex + 2, ey + 3, WHT); c.px(ex + 3, ey + 2, WHT)
        else:
            simple_eye(c, ex, ey, eyes, (4, 4), q)
        c.raw(ell(x + s * 22 + L, hy + 11, 3.6, 2), PINK[0] if fur_at(coat, 'head', s * 13, 7) not in (BLACK, COCOA) else PINK[2])
        for i in range(9):                                    # whiskers
            for j in (0, 4):
                c.px(x + s * (19 + i) + L, hy + 13 + j - i * (.25 if j == 0 else -.1), LINEN[2])
    c.part(ell(x + L, hy + 9, 2.8, 1.7), PINK, sh=1, hi=0, outline=False)
    m = ink_on(coat, 0, 8)
    for dx, dy in ((0, 11), (0, 12), (-1, 13), (-2, 14), (-3, 14), (-4, 13), (-5, 12), (1, 13), (2, 14), (3, 14), (4, 13), (5, 12)):
        c.px(x + dx + L, hy + dy, m)
    wear(c, fit, x, hy - 12, 1.45, head)
    if k:
        hx, hh = [(x + 32, g - 36), (x + 33, g - 66), (x + 36, g - 40), (x + 34, g - 32)][h]
        if sm: smear(c, x + 16, g - 40, 30, 48, *sm)
        item(c, k, hx, hh, ang, 1.25 if k == 'sword' else 1.1, extra)
        arm(1, hx, hh)
    else:
        arm(1, x + 30, g - 21)
    return c.image()


LOOKS = {                       # canvas size, feet line, drawing function
    'mochi': (80, 73, mochi), 'tiny': (32, 30, tiny), 'noodle': (80, 75, noodle),
    'house': (96, 74, house), 'chonk': (120, 112, chonk)}


def look_sheet(look, coat):
    n, _, fn = LOOKS[look]
    size(n)
    rows = [[fn(coat, 'None', **p) for p in IDLE], [fn(coat, 'Ninja', **p) for p in SLASH], [fn(coat, 'Chef', **p) for p in COOK]]
    im = Image.new('RGBA', (n * 5, n * 3))
    for j, r in enumerate(rows):
        for i, f in enumerate(r):
            im.paste(f, (i * n, j * n))
    size(80)
    return im
