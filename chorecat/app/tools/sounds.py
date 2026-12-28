# Not used: the app is silent. Kept in case sounds are wanted again. It makes them all from scratch: python3 tools/sounds.py
import numpy as np, wave, os
R = 32000; rng = np.random.default_rng(4); out = os.path.join(os.path.dirname(__file__), '..', 'Sounds'); os.makedirs(out, exist_ok=True)
T = lambda d: np.arange(int(R * d)) / R
def band(n, lo, hi):   # noise between two pitches; lo and hi may change over time
    x = rng.normal(size=n); y = np.zeros(n); a = b = 0.0; lo = np.broadcast_to(lo, n); hi = np.broadcast_to(hi, n)
    for i in range(n):
        a += (1 - np.exp(-2 * np.pi * hi[i] / R)) * (x[i] - a); b += (1 - np.exp(-2 * np.pi * lo[i] / R)) * (a - b); y[i] = a - b
    return y / (np.abs(y).max() + 1e-9)
def tone(f, t): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / R)
def save(name, y, vol=.8):
    y = y / (np.abs(y).max() + 1e-9) * vol; n = min(len(y), 200); y[-n:] *= np.linspace(1, 0, n)
    with wave.open(os.path.join(out, name + '.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes())
t = T(.2); save('swing', band(len(t), 500 + 2600 * t / .2, 1800 + 6000 * t / .2) * np.sin(np.pi * t / .2) ** 1.5, .55)
t = T(.26); save('cut', band(len(t), 1500, 9000) * np.exp(-t * 38) + .8 * tone(170 * np.exp(-t * 9) + 50, t) * np.exp(-t * 16) + .25 * tone(2900, t) * np.exp(-t * 22), .9)
t = T(.55); save('slice', band(len(t), 900, 9500) * np.exp(-t * 20) + tone(120 * np.exp(-t * 6) + 40, t) * np.exp(-t * 9) + .3 * (tone(2300, t) + tone(3470, t)) * np.exp(-t * 9), .95)
t = T(.22); save('hurt', tone(320 * np.exp(-t * 7), t) * np.exp(-t * 10) + .5 * band(len(t), 200, 1500) * np.exp(-t * 25), .7)
t = T(.2); save('jump', tone(260 + 1700 * t, t) * np.exp(-t * 9), .45)
t = T(.3); save('roll', band(len(t), 200, 900 + 600 * np.sin(t * 40)) * np.sin(np.pi * t / .3), .5)
t = T(.32); save('coin', np.where(t < .07, tone(988, t), tone(1319, t)) * np.exp(-t * 9), .4)
t = T(.12); save('tick', band(len(t), 1800, 8000) * np.exp(-t * 60), .5)
t = T(.42); save('rip', band(len(t), 1200 + 1500 * t, 7000) * (np.exp(-t * 5)) * (.55 + .45 * np.sign(np.sin(2 * np.pi * (70 + 120 * t) * t))), .8)
t = T(.16); save('pop', tone(420 + 900 * np.exp(-t * 40), t) * np.exp(-t * 30), .6)
t = T(.18); save('flip', band(len(t), 700, 4500) * np.exp(-((t - .05) / .03) ** 2), .5)
def tune(notes, step, d): 
    y = np.zeros(int(R * d))
    for i, f in enumerate(notes):
        s = int(i * step * R); u = np.arange(len(y) - s) / R; y[s:] += (np.sin(2 * np.pi * f * u) + .35 * np.sin(4 * np.pi * f * u)) * np.exp(-u * 6)
    return y
save('win', tune([523, 659, 784, 1047], .1, 1.0), .55); save('rare', tune([659, 831, 988, 1319, 1661], .075, 1.2), .55); save('done', tune([659, 988], .09, .5), .45)
t = T(.09); save('tear', band(len(t), 900, 6500) * (rng.random(len(t)) > .55) * np.exp(-t * 28), .6)   # one notch of a tear
t = T(.24); save('lid', .8 * tone(210 * np.exp(-t * 14) + 90, t) * np.exp(-t * 24) + .6 * band(len(t), 500, 3500) * np.exp(-t * 32), .7)
def bell(f, at, d=.9, k=7):   # one struck bell, starting partway in
    y = np.zeros(int(R * d)); s = int(at * R); u = np.arange(len(y) - s) / R
    y[s:] = sum(a * np.sin(2 * np.pi * f * m * u) * np.exp(-u * k * q) for m, a, q in [(1, 1, 1), (2.76, .45, 1.9), (5.4, .22, 3.2)]) * np.minimum(1, u * 900); return y
t = T(.9); save('spend', .22 * bell(3100, 0, k=34) + .2 * bell(3700, .045, k=34) + .75 * bell(1568, .09) + bell(2093, .19), .5)   # two clinks, then ding-ding
t = T(.26); save('slide', band(len(t), 1200 + 2500 * t / .26, 3500 + 5000 * t / .26) * np.sin(np.pi * t / .26) ** 1.2, .45)
t = T(.3); save('poof', band(len(t), 250, 2600 - 1800 * t / .3) * np.exp(-t * 13), .6)
t = T(.07); save('clack', (tone(1250 * np.exp(-t * 14) + 500, t) + .5 * tone(2650, t)) * np.exp(-t * 75) + .35 * band(len(t), 1500, 7000) * np.exp(-t * 160), .5)   # two small hard things touching
def pour(d, seed=7):   # Falling water is made of small bubbles. Each one rings for a moment and rises in pitch. There is no hiss in it.
    g = np.random.default_rng(seed); y = np.zeros(int(R * d)); at = 0.0
    while at < d - .15:
        full = at / d; f = np.exp(g.normal(np.log(430 + 330 * full), .34)); k = 16 + f * .035; u = np.arange(int(R * min(.2, 6 / k))) / R; s = int(at * R)
        y[s:s + len(u)] += np.sin(2 * np.pi * f * (u + 3.2 * u * u) + g.uniform(0, 6.28)) * np.exp(-u * k) * np.minimum(1, u * 260) * g.uniform(.25, 1) * (430 / f) ** .5; at += g.exponential(1 / 75)
    n = np.arange(len(y)) / R; return y * np.minimum(1, n * 3.5) * np.minimum(1, (d - n) * 2.2)
save('pour', pour(3.1), .5)
