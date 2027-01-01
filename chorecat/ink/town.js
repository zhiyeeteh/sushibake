// Outside the cat's house: one long street seen from the side, with other cats living on it.
// It is drawn in one set of numbers from the woods on the left to the house on the right. The pond in the park is at 0. A place is 560 wide, like a room, and the middles are in PLACES.
// The cat's feet are at y=0. Buildings stand on y=-48. The road is in front, below y=62.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker, House = root.House || require('./house.js').House, Food = root.Food || require('./food.js').Food;
const { alike } = M, { lerp, TAU, rotAt, f1, ease, span } = Ink.kit, { star, heart, group, drawCat, shadow } = M.kit, { put, mug } = House, { box, each, plant, sock, slab, sky, paw } = House.kit;
const RED = '#e2543a', CORAL = '#f07a5e', PINK = '#f7a6c2', ROSE = '#ef5160', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', WOOD = '#c98b52', DWOOD = '#a9693c', GREEN = '#4f9d62', LGREEN = '#7cc47f', MINT = '#8fd6bd', LILAC = '#b9a5ec', PURPLE = '#6f5cc0', GREY = '#c9d2d8', DARK = '#4b4a57', GLASS = '#d8f0f8', GLOW = '#ffe08a', NAVY = '#2c3568';
const PLACES = { Woods: -1120, 'Picnic lawn': -560, Park: 0, Shops: 560, Arcade: 1120, 'Café': 1680, 'Chocolate shop': 2240, 'Front yard': 2800 }, BASE = -48, KERB = 62;

// The weather, which is the same all along the street: sun, wind, rain or snow.
let air = 'sun'; const grey = () => air === 'rain' || air === 'snow', snow = () => air === 'snow', SNOW = '#f7fbfe';
const heaven = night => air === 'rain' ? night ? '#333e69' : '#b3c3cf' : snow() ? night ? '#55619a' : '#d0dde7' : night ? '#3d4a86' : SKY;
const path = () => snow() ? '#dde4ee' : air === 'rain' ? '#d9cfc0' : '#efe3cf';
// Snow on top of things. cap lies along something flat, and rim follows a slope or a curve.
const cap = (sh, x0, x1, y, h = 9) => { if (!snow()) return; const n = Math.max(2, Math.round((x1 - x0) / 24)), P = [[x0 - 3, y + 1, 1], [x0 + 3, y - h * .8], [(x0 + x1) / 2, y - h], [x1 - 3, y - h * .8], [x1 + 3, y + 1, 1]]; for (let i = 1; i < n; i++) P.push([lerp(x1, x0, i / n), y + (i % 2 ? h * .6 : 1)]); sh.shape(P, SNOW, { w: .8 }); };
const rim = (sh, P, w = 5) => { if (snow()) { sh.line(P, { w: w + 1.4 }); sh.line(P, { w, col: SNOW }); } };
// A puddle on the pavement. The cat can jump in the big ones.
const puddle = (sh, x, y, w) => { const P = [[-1, 0], [-.7, -.13], [-.15, -.17], [.4, -.14], [.95, -.06], [1, .05], [.55, .14], [0, .17], [-.6, .13]].map(([a, b]) => [x + a * w, y + b * w]); sh.fill(P.map(([a, b]) => [a, b + 2]), '#00000018'); sh.fill(P, '#93bcd8'); sh.inside(P, () => { sh.fill([[x - w * .7, y - 2], [x - w * .1, y - w * .1], [x + w * .3, y - w * .09], [x - w * .2, y + 1]], '#cfe6f3'); }); sh.line(P, { closed: true, w: .6, col: '#5f8fb0' }); };
const PUDDLES = { Park: [84, 16, 50], Shops: [24, 18, 56], Arcade: [-124, 20, 58], 'Café': [112, 20, 56], 'Chocolate shop': [84, 20, 54], 'Front yard': [-40, 20, 52] };

// Things that shine at night. They are drawn after everything else has been darkened.
let lights = [];
const at = (sh, x, fn) => { const mine = lights; lights = []; group(sh, `translate(${f1(x)} 0)`, fn); const got = lights; lights = mine; if (got.length) lights.push(() => group(sh, `translate(${f1(x)} 0)`, () => got.forEach(f => f()))); };
const haze = (sh, x, y, r, a = '2a') => [1, .66, .36].forEach(k => sh.dot(x, y, r * k, GLOW + a));

// ---------- pieces of a building ----------
// A window with panes. in: what is seen through it. After dark it is lit, unless out is set.
function win(sh, x0, y0, x1, y1, o = {}) {
  const P = box(x0, y0, x1, y1), one = lit => { sh.fill(P, lit ? GLOW : GLASS); sh.inside(P, () => { if (!lit) sh.fill([[x0 + (x1 - x0) * .1, y1, 1], [x0 + (x1 - x0) * .5, y0, 1], [x0 + (x1 - x0) * .72, y0, 1], [x0 + (x1 - x0) * .32, y1, 1]], '#ffffff88'); if (o.in) o.in(lit); }); each((o.nx || 1) - 1, i => { const x = lerp(x0, x1, (i + 1) / o.nx); sh.line([[x, y0], [x, y1]], { w: .8 }); }); each((o.ny || 1) - 1, i => { const y = lerp(y0, y1, (i + 1) / o.ny); sh.line([[x0, y], [x1, y]], { w: .8 }); }); sh.line(P, { closed: true, w: 1.1 }); if (!lit && o.sill !== false) sh.shape(box(x0 - 9, y1 - 1, x1 + 9, y1 + 9), o.trim || CREAM, { w: .9 }); };
  sh.shape(box(x0 - 8, y0 - 8, x1 + 8, y1 + 4), o.trim || CREAM, { w: .9 }); one(false); if (!o.out) lights.push(() => one(true));
}
const drapes = (sh, x0, y0, x1, y1, c) => [-1, 1].forEach(d => { const e = d < 0 ? x0 : x1, w = (x1 - x0) * .3; sh.shape([[e, y0 - 4, 1], [e - d * w, y0 - 4, 1], [e - d * w * .7, lerp(y0, y1, .5)], [e - d * w * .35, y1 + 4, 1], [e, y1 + 4, 1]], c, { w: .7 }); });
const blooms = (sh, x0, x1, y, c = DWOOD) => { const n = Math.round((x1 - x0) / 17); each(n, i => { const x = x0 + 9 + i * (x1 - x0 - 18) / (n - 1), q = y - 9 - (i % 2) * 6; sh.blob(x, q + 5, 10, 9, i % 2 ? GREEN : LGREEN); sh.oval(x, q - 1, 5.5, 5.5, [ROSE, YEL, '#fff', PINK][i % 4], { w: .55 }); }); sh.shape([[x0 - 4, y - 3, 1], [x1 + 4, y - 3, 1], [x1, y + 15, 1], [x0, y + 15, 1]], c, { w: .9 }); };
function door(sh, x, w, h, c, o = {}) {
  const l = x - w / 2, r = x + w / 2, t = BASE - h, top = o.round ? [[l, t + w * .32], [l + w * .16, t + w * .1], [x, t], [r - w * .16, t + w * .1], [r, t + w * .32]] : [[l, t, 1], [r, t, 1]], g = k => (o.round ? [[l, t + w * .32], [l + w * .16, t + w * .1], [x, t], [r - w * .16, t + w * .1], [r, t + w * .32]] : [[l, t, 1], [r, t, 1]]).map(p => [x + (p[0] - x) * (1 + k * 2 / w), t + h + (p[1] - t - h) * (1 + k / h), p[2]]);
  sh.shape([[l - 9, BASE, 1], ...g(9), [r + 9, BASE, 1]], o.trim || CREAM, { w: 1 }); sh.shape([[l, BASE, 1], ...top, [r, BASE, 1]], c);
  const G = o.glass === false ? null : box(l + 13, t + (o.round ? 38 : 16), r - 13, t + h * (o.low || .62)); if (G) { const pane = lit => { sh.fill(G, lit ? GLOW : GLASS); if (!lit) sh.inside(G, () => sh.fill([[l + 16, BASE, 1], [x, t, 1], [x + 14, t, 1], [l + 34, BASE, 1]], '#ffffff88')); sh.line(G, { closed: true, w: .8 }); if (o.sign) o.sign(x, (G[0][1] + G[2][1]) / 2); }; pane(false); lights.push(() => pane(true)); }
  sh.dot(r - 9, BASE - h * .3, 4.5, YEL); sh.line([[r - 13, BASE - h * .3 - 5], [r - 13, BASE - h * .3 + 6]], { w: .5 }); if (o.flap) sh.shape(box(x - 15, BASE - 40, x + 15, BASE - 8), o.flap, { w: .8 }); sh.shape(box(l - 16, BASE - 6, r + 16, BASE + 7), '#e4ddd0', { w: .9 });
}
// A striped awning with a wavy edge.
function awning(sh, x0, x1, y, c, d = '#ffffff', n = 7, deep = 46) {
  const w = (x1 - x0) / n, e = 10; sh.fill([[x0, y + deep + 4, 1], [x1, y + deep + 4, 1], [x1, y + deep + 17, 1], [x0, y + deep + 17, 1]], '#00000022');
  each(n, i => { const a = x0 + i * w, b = a + w, u = lerp(x0 + e, x1 - e, i / n), v = lerp(x0 + e, x1 - e, (i + 1) / n), k = i % 2 ? d : c; sh.shape([[u, y, 1], [v, y, 1], [b, y + deep, 1], [b - w * .12, y + deep + 11], [(a + b) / 2, y + deep + 16], [a + w * .12, y + deep + 11], [a, y + deep, 1]], k, { w: .9 }); });
}
const bricks = (sh, x0, x1, y0, y1, c) => { let i = 0; for (let y = y1 - 26; y > y0 + 14; y -= 44) for (let x = x0 + 14 + (i++ % 2) * 38; x < x1 - 30; x += 88) sh.line([[x, y], [x + 17, y]], { w: .8, col: c }); };
const boards = (sh, x0, x1, y0, y1, c) => { for (let y = y1 - 26; y > y0; y -= 26) sh.line([[x0 + 3, y], [x1 - 3, y]], { w: .55, col: c }); };
// A tiled roof with sloping sides.
function roof(sh, x0, x1, y, h, c, d, cut = 34) { const P = [[x0 - 16, y, 1], [x0 + cut, y - h, 1], [x1 - cut, y - h, 1], [x1 + 16, y, 1]]; sh.fill(P, c); sh.inside(P, () => { let r = 0; for (let q = y - 2; q > y - h; q -= 21, r++) for (let x = x0 - 30 + (r % 2) * 17; x < x1 + 30; x += 34) sh.line([[x, q - 15], [x + 5, q - 4], [x + 17, q], [x + 29, q - 4], [x + 34, q - 15]], { w: .6, col: d }); }); sh.line(P, { closed: true }); sh.shape(box(x0 - 20, y - 5, x1 + 20, y + 8), CREAM, { w: .9 }); }
let gableTop = (sh, x0, x1, y, h, c, trim, draw) => { const m = (x0 + x1) / 2; sh.shape([[x0, y + 2, 1], [m, y - h, 1], [x1, y + 2, 1]], c); if (draw) draw(m, y - h * .36); [-1, 1].forEach(d => sh.shape([[m, y - h - 20, 1], [m + d * ((x1 - x0) / 2 + 22), y + 10, 1], [m + d * ((x1 - x0) / 2 + 6), y + 14, 1], [m, y - h + 2, 1]], trim, { w: .9 })); };
let chimney = (sh, x, y, h, c = '#c98b6a') => { sh.shape(box(x - 17, y - h, x + 17, y), c); sh.shape(box(x - 22, y - h - 11, x + 22, y - h + 2), CREAM, { w: .9 }); };
// A round sign that hangs over the pavement from a bar.
const hanging = (sh, x, y, d, c, draw) => { sh.line([[x, y - 34], [x + d * 46, y - 34]], { w: 1.8 }); sh.line([[x + d * 30, y - 34], [x + d * 30, y - 22]], { w: .8 }); sh.oval(x + d * 30, y, 23, 23, c); draw(x + d * 30, y); };
const board = (sh, x0, x1, y0, y1, c, draw) => { sh.shape(box(x0, y0, x1, y1), c); draw((x0 + x1) / 2, (y0 + y1) / 2); };

// ---------- small pictures for signs, since the shops have no words on them ----------
const croissant = (sh, x, y, k) => put(sh, x, y + 9 * k, k * .46, () => Food.croissant(sh));
const loaf = (sh, x, y, k, a = 0) => put(sh, x, y, k, () => { sh.shape([[-25, 0, 1], [-28, -14], [-16, -22], [16, -22], [28, -14], [25, 0, 1]], '#e0a35a'); [-12, 0, 12].forEach(q => sh.line([[q - 4, -18], [q + 4, -9]], { w: .7 })); }, a);
const fishy = (sh, x, y, k, c = '#ff9a3c') => put(sh, x, y, k, () => { sh.shape([[-27, 0], [-12, -14], [7, -8], [25, -17, 1], [21, 0], [25, 17, 1], [7, 8], [-12, 14]], c); sh.dot(-15, -3, 2.6); sh.line([[-5, -8], [-1, 0], [-5, 8]], { w: .7 }); });
const catHead = (sh, x, y, k, c = '#151515') => put(sh, x, y, k, () => sh.fill([[-17, 13, 1], [-19, -18, 1], [-8, -9, 1], [8, -9, 1], [19, -18, 1], [17, 13], [0, 18]], c));

// ---------- things on the pavement ----------
function lamp(sh, x, y = 6) {
  sh.shape(box(x - 12, y - 12, x + 12, y), DARK, { w: .9 }); sh.shape(box(x - 4, y - 306, x + 4, y - 10), DARK, { w: .8 }); sh.shape(box(x - 9, y - 80, x + 9, y - 70), DARK, { w: .7 });
  const P = [[x - 15, y - 312, 1], [x - 20, y - 350, 1], [x + 20, y - 350, 1], [x + 15, y - 312, 1]], cap = () => { sh.shape([[x - 27, y - 349, 1], [x - 12, y - 366], [x - 15, y - 380, 1], [x - 4, y - 370], [x + 4, y - 370], [x + 15, y - 380, 1], [x + 12, y - 366], [x + 27, y - 349, 1]], DARK, { w: .9 }); sh.shape(box(x - 18, y - 313, x + 18, y - 305), DARK, { w: .8 }); };
  sh.shape(P, CREAM); cap(); lights.push(() => { haze(sh, x, y - 332, 86); sh.blob(x, y + 2, 104, 17, GLOW + '30'); sh.blob(x, y + 2, 62, 10, GLOW + '30'); sh.shape(P, '#fff3b8'); cap(); });
}
// Round, leafy trees. c is the main colour of the leaves.
function tree(sh, x, y, k, c = LGREEN, d = GREEN, fruit) {
  put(sh, x, y, k, () => {
    sh.shape([[-13, 0, 1], [-9, -60], [-12, -128, 1], [12, -128, 1], [9, -60], [15, 0, 1]], DWOOD); sh.line([[2, -110], [20, -138]], { w: 1.4 });
    const P = [[-40, -112], [-78, -122], [-92, -160], [-74, -194], [-66, -232], [-28, -250], [6, -262], [44, -248], [68, -222], [84, -190], [92, -154], [70, -122], [34, -110], [0, -118]]; sh.fill(P, c); sh.inside(P, () => sh.fill([[-100, -96], [-90, -140], [-54, -132], [-30, -148], [8, -136], [40, -152], [96, -138], [110, -96]], d)); sh.line(P, { closed: true });
    [[-44, -196], [-8, -222], [36, -200], [-20, -172], [54, -170]].forEach(([a, b]) => sh.line([[a - 9, b], [a, b + 6], [a + 9, b]], { w: .8, col: d })); if (fruit) [[-56, -160], [-20, -200], [20, -168], [52, -206], [4, -236]].forEach(([a, b]) => sh.oval(a, b, 8, 8, fruit, { w: .8 }));
  });
}
let bush = (sh, x, y, k, c = LGREEN) => put(sh, x, y, k, () => { sh.shape([[-52, 0, 1], [-60, -20], [-46, -38], [-28, -40], [-14, -56], [10, -56], [24, -42], [46, -40], [60, -20], [52, 0, 1]], c); [[-26, -22], [8, -34], [30, -18]].forEach(([a, b]) => sh.line([[a - 8, b], [a, b + 5], [a + 8, b]], { w: .8, col: GREEN })); });
// A tree with needles, in three layers.
let pine = (sh, x, y, k, c = '#5fae7c', d = '#4b9468') => put(sh, x, y, k, () => { sh.shape(box(-9, -44, 9, 0), DWOOD); [[-84, 84, -34, -128], [-68, 68, -98, -186], [-48, 48, -160, -246]].forEach(([l, r, b, t], i) => { const P = [[l, b, 1], [l * .5, b + 9], [0, b + 3], [r * .5, b + 9], [r, b, 1], [r * .42, (b + t) / 2 + 8], [0, t, 1], [l * .42, (b + t) / 2 + 8]]; sh.fill(P, c); sh.inside(P, () => sh.fill([[l - 4, b + 14, 1], [l * .3, b - 16], [r * .4, b - 8], [r + 4, b - 26, 1], [r + 4, b + 14, 1]], d)); sh.line(P, { closed: true }); }); });
// Trees further off, one behind the other. Each one is where, how big, and what sort: 0 leafy, 1 needles.
const grove = (sh, list) => list.forEach(([x, k, kind]) => kind ? pine(sh, x, -64, k, '#7fc095', '#6bae83') : tree(sh, x, -64, k, '#9fd79a', '#86c687'));
const mushroom = (sh, x, y, k, c = RED) => put(sh, x, y, k, () => { sh.shape([[-8, 0, 1], [-6, -22, 1], [6, -22, 1], [8, 0, 1]], CREAM, { w: .9 }); sh.shape([[-23, -19, 1], [-19, -34], [0, -43], [19, -34], [23, -19, 1], [0, -14]], c); [[-9, -29, 3.4], [4, -34, 4], [12, -24, 3]].forEach(([a, b, r]) => sh.dot(a, b, r, '#fff')); });
// A checked blanket on the grass. w is half its width.
const blanket = (sh, x, y, w, c, h = 25) => { const P = [[x - w * .88, y - h, 1], [x + w * .88, y - h, 1], [x + w, y + h, 1], [x - w, y + h, 1]], n = Math.round(w / 11), X = (i, v) => x + (i / n * 2 - 1) * w * lerp(.88, 1, v); sh.fill(P.map(p => [p[0] + 3, p[1] + 5, 1]), '#00000018'); sh.fill(P, '#fffdf6'); sh.inside(P, () => { for (let i = 0; i < n; i += 2) sh.fill([[X(i, 0), y - h, 1], [X(i + 1, 0), y - h, 1], [X(i + 1, 1), y + h, 1], [X(i, 1), y + h, 1]], c + '77'); [0, 1, 2].forEach(j => { const a = y - h + j * h * .74; sh.fill(box(x - w - 5, a, x + w + 5, a + h * .37), c + '77'); }); }); sh.line(P, { closed: true }); };
const basket = (sh, x, y, k) => put(sh, x, y, k, () => { sh.line([[-30, -30], [-24, -66], [0, -76], [24, -66], [30, -30]], { w: 4.4 }); sh.line([[-30, -30], [-24, -66], [0, -76], [24, -66], [30, -30]], { w: 2, col: WOOD }); put(sh, -10, -34, .9, () => { sh.shape([[-7, 16, 1], [-11, -20], [-2, -32], [9, -22], [8, 16, 1]], '#e0a35a'); }, -18); sh.oval(16, -38, 11, 11, RED); sh.shape([[-40, -36, 1], [40, -36, 1], [32, 0, 1], [-32, 0, 1]], WOOD); [-26, -14].forEach(y => sh.line([[-37 - y * -.12, y], [37 + y * .12, y]], { w: .7 })); [-22, -8, 8, 22].forEach(a => sh.line([[a * 1.1, -34], [a * .95, -2]], { w: .6 })); sh.shape([[-42, -38, 1], [-4, -38, 1], [-10, -22], [-24, -16], [-38, -24]], '#fff', { w: .9 }); [[-30, -31], [-18, -28]].forEach(([a, b]) => sh.dot(a, b, 3, ROSE)); });
const dish = (sh, x, y, k, food) => put(sh, x, y, k, () => { sh.oval(0, 0, 70, 13, '#fff'); if (food) put(sh, 0, -2, .72, () => Food.draw(sh, food)); });
// Little flags on a string from one point to another.
const flags = (sh, x0, y0, x1, y1, sag, n) => { const at = q => [lerp(x0, x1, q), lerp(y0, y1, q) + Math.sin(q * Math.PI) * sag]; sh.line([0, .25, .5, .75, 1].map(at), { w: .9 }); each(n, i => { const a = at((i + .25) / n), b = at((i + .95) / n); sh.shape([[a[0], a[1], 1], [b[0], b[1], 1], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26, 1]], [ROSE, YEL, BLUE, '#fff', GREEN][i % 5], { w: .8 }); }); };
// A fallen tree to sit on. y is the ground, and the top is 58 higher.
let log = (sh, x, y, w) => { sh.blob(x, y + 1, w + 14, 8, '#00000018'); sh.shape([[x - w, y - 56], [x, y - 60], [x + w, y - 56, 1], [x + w, y, 1], [x, y + 2], [x - w, y]], DWOOD); sh.oval(x + w, y - 28, 15, 29, '#e9c08d'); sh.oval(x + w, y - 28, 9, 19, null, { w: .7 }); sh.oval(x + w, y - 28, 3.5, 8, null, { w: .7 }); [[-.7, -40, 40], [-.2, -20, 52], [-.55, -11, 26], [.25, -42, 34]].forEach(([a, b, l]) => sh.line([[x + a * w, y + b], [x + a * w + l, y + b + 2]], { w: .7 })); sh.shape([[x - w - 4, y - 50], [x - w + 14, y - 64], [x - w + 44, y - 60], [x - w + 52, y - 50], [x - w + 30, y - 44], [x - w + 12, y - 38]], LGREEN, { w: .9 }); };
const owl = (sh, x, y, k) => put(sh, x, y, k, () => { sh.oval(0, 0, 38, 44, '#5a3a22'); sh.shape([[-26, 34, 1], [-28, -8], [-26, -32, 1], [-10, -22], [10, -22], [26, -32, 1], [28, -8], [26, 34, 1]], '#c9a27a', { w: .9 }); const eye = c => [-11, 11].forEach(d => { sh.oval(d, -6, 11, 11, c, { w: .8 }); sh.dot(d, -5, 5); }); eye('#fff'); lights.push(() => put(sh, x, y, k, () => eye(YEL))); sh.shape([[-4, 3, 1], [4, 3, 1], [0, 11, 1]], '#ffb14a', { w: .7 }); [[-8, 20], [8, 20], [0, 26]].forEach(([a, b]) => sh.line([[a - 5, b], [a, b + 4], [a + 5, b]], { w: .7 })); });
let flowers = (sh, list) => list.forEach(([x, y, c, h = 18], i) => { sh.line([[x, y], [x + (i % 2 ? 2 : -2), y - h]], { w: .8, col: '#2f7a52' }); each(5, j => sh.dot(x + Math.cos(j * TAU / 5) * 5, y - h + Math.sin(j * TAU / 5) * 5, 4, c)); sh.dot(x, y - h, 3, c === YEL ? '#fff' : YEL); });
const tuft = (sh, x, y, c = GREEN) => [-5, 0, 5].forEach(d => sh.line([[x + d, y], [x + d * 1.9, y - 10 + Math.abs(d) * .5]], { w: .8, col: c }));
let picket = (sh, x0, x1, y) => { [-46, -20].forEach(q => sh.shape(box(x0, y + q, x1, y + q + 8), '#ffffff', { w: .8 })); const n = Math.round((x1 - x0) / 24); each(n, i => { const x = x0 + 8 + i * (x1 - x0 - 16) / (n - 1); sh.shape([[x - 7, y, 1], [x - 7, y - 56, 1], [x, y - 66, 1], [x + 7, y - 56, 1], [x + 7, y, 1]], '#ffffff', { w: .9 }); }); };
// Round table and seats outside the cafe. The seats are the height a cat sits at.
const table = (sh, x, y) => { sh.shape([[x - 25, y, 1], [x, y - 9], [x + 25, y, 1]], DARK, { w: .9 }); sh.shape(box(x - 4, y - 78, x + 4, y - 5), DARK, { w: .8 }); sh.shape([[x - 50, y - 80], [x, y - 90], [x + 50, y - 80], [x, y - 71]], CREAM); };
const seat = (sh, x, y, c) => { [-34, 34].forEach(a => sh.shape(box(x + a - 4, y - 54, x + a + 4, y), DWOOD, { w: .8 })); sh.shape([[x - 48, y - 54], [x - 42, y - 66], [x + 42, y - 66], [x + 48, y - 54], [x, y - 49]], c); };
let parasol = (sh, x, y, c, d) => { sh.shape(box(x - 4, y - 262, x + 4, y - 86), WOOD, { w: .8 }); const P = [[x - 122, y - 240, 1], [x - 74, y - 288], [x, y - 308], [x + 74, y - 288], [x + 122, y - 240, 1], [x + 92, y - 228], [x + 62, y - 238, 1], [x + 30, y - 226], [x, y - 238, 1], [x - 30, y - 226], [x - 62, y - 238, 1], [x - 92, y - 228]]; sh.fill(P, c); sh.inside(P, () => { sh.fill([[x, y - 310, 1], [x - 62, y - 220, 1], [x, y - 220, 1]], d); sh.fill([[x, y - 310, 1], [x + 62, y - 220, 1], [x + 130, y - 220, 1]], d); sh.fill([[x, y - 310, 1], [x - 130, y - 220, 1], [x - 190, y - 220, 1]], d); }); sh.line(P, { closed: true }); sh.dot(x, y - 312, 6); };
let bench = (sh, x, y) => { [-72, 72].forEach(a => { sh.shape(box(x + a - 5, y - 118, x + a + 5, y), DARK, { w: .8 }); }); [-116, -94].forEach(b => sh.shape(box(x - 92, y + b, x + 92, y + b + 15), WOOD, { w: .9 })); sh.shape([[x - 98, y - 62, 1], [x + 98, y - 62, 1], [x + 104, y - 48, 1], [x - 104, y - 48, 1]], WOOD); };
// The two bins that go out with the chore, and the letterbox for errands.
let wheelie = (sh, x, y, c, lid) => { sh.shape([[x - 25, y - 72, 1], [x + 25, y - 72, 1], [x + 20, y - 4, 1], [x - 20, y - 4, 1]], c); sh.shape([[x - 30, y - 71, 1], [x - 27, y - 84], [x + 24, y - 86], [x + 30, y - 71, 1]], lid); [-14, 14].forEach(d => sh.oval(x + d, y - 4, 6, 6, DARK, { w: .7 })); paw(sh, x, y - 38, 11, '#ffffffbb'); };
let letterbox = (sh, x, y) => { sh.shape(box(x - 5, y - 84, x + 5, y), WOOD, { w: .9 }); sh.shape([[x - 38, y - 82, 1], [x - 38, y - 116], [x - 28, y - 134], [x - 8, y - 134], [x + 40, y - 134], [x + 40, y - 82, 1]], BLUE); sh.shape([[x - 38, y - 82, 1], [x - 38, y - 116], [x - 26, y - 134], [x - 10, y - 118], [x - 8, y - 82, 1]], '#79a4f5'); sh.line([[x - 31, y - 104], [x - 15, y - 104]], { w: 1.4 }); sh.shape([[x + 20, y - 112, 1], [x + 20, y - 158, 1], [x + 46, y - 158, 1], [x + 46, y - 142, 1], [x + 27, y - 142, 1], [x + 27, y - 112, 1]], RED, { w: .9 }); };
let postbox = (sh, x, y) => { sh.shape([[x - 27, y, 1], [x - 27, y - 116, 1], [x + 27, y - 116, 1], [x + 27, y, 1]], RED); sh.shape([[x - 33, y - 114, 1], [x - 31, y - 146, 1], [x - 15, y - 134], [x + 15, y - 134], [x + 31, y - 146, 1], [x + 33, y - 114, 1]], RED); sh.shape(box(x - 17, y - 100, x + 17, y - 92), DARK, { w: .7 }); sh.shape(box(x - 14, y - 78, x + 14, y - 54), CREAM, { w: .7 }); sh.line([[x - 14, y - 78], [x, y - 65], [x + 14, y - 78]], { w: .6 }); sh.shape(box(x - 31, y - 10, x + 31, y + 2), DARK, { w: .8 }); };
const easelBoard = (sh, x, y, draw) => { sh.shape([[x - 30, y, 1], [x - 24, y - 88, 1], [x + 24, y - 88, 1], [x + 30, y, 1], [x + 22, y, 1], [x + 19, y - 12, 1], [x - 19, y - 12, 1], [x - 22, y, 1]], WOOD); sh.shape(box(x - 18, y - 80, x + 18, y - 20), DARK, { w: .7 }); draw(x, y - 48); };
const washing = (sh, x0, x1, y) => { const Y = x => y + 20 * Math.sin((x - x0) / (x1 - x0) * Math.PI); sh.line([[x0, y], [(x0 + x1) / 2, y + 20], [x1, y]], { w: .9 }); const peg = x => sh.shape(box(x - 2.6, Y(x) - 6, x + 2.6, Y(x) + 9), WOOD, { w: .5 }), W = x1 - x0;
  const a = x0 + W * .1, b = x0 + W * .42, c = x0 + W * .7; sh.shape([[a, Y(a) + 2, 1], [a + 48, Y(a + 48) + 2, 1], [a + 46, Y(a) + 66], [a + 2, Y(a) + 64]], YEL, { w: .9 }); [18, 34].forEach(q => sh.line([[a + 2, Y(a) + q], [a + 47, Y(a) + q + 4]], { col: '#fff', w: 1.6 })); peg(a + 6); peg(a + 42);
  sh.shape([[b, Y(b) + 2, 1], [b + 48, Y(b + 48) + 2, 1], [b + 60, Y(b) + 20], [b + 47, Y(b) + 28, 1], [b + 46, Y(b) + 64, 1], [b + 2, Y(b) + 64, 1], [b + 1, Y(b) + 28, 1], [b - 12, Y(b) + 20]], CORAL, { w: .9 }); sh.fill(heart(b + 24, Y(b) + 38, 9), '#fff'); peg(b + 6); peg(b + 42); [[c + 8, ROSE], [c + 40, BLUE]].forEach(([x, k]) => { sock(sh, x, Y(x) + 30, k, .85, .05); peg(x); }); };

// ---------- the background, the same all the way along ----------
function backdrop(sh, x0, x1, night) {
  sh.fill(box(x0 - 10, -960, x1 + 10, 360), heaven(night));
  if (night && !grey()) for (let i = Math.floor(x0 / 47); i * 47 < x1; i++) { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, g = Math.abs(Math.sin(i * 78.2) * 1258.5) % 1; if (i % 5) sh.dot(i * 47 + g * 30, -740 + h * 400, 1.6 + g * 1.8, '#fff3b0'); else sh.fill(star(i * 47, -740 + h * 380, 6), '#fff3b0'); }
  if (x0 < 260 && x1 > 0 && !grey()) { if (night) lights.push(() => sh.fill([[132, -482, 1], [108, -474], [98, -452], [108, -428], [132, -421], [154, -434, 1], [132, -437], [118, -454], [122, -472]], '#fff3b0')); else sh.oval(128, -452, 30, 30, YEL); }
  const cloud = (x, y, k) => sh.fill([[-58, 10], [-46, -8], [-24, -12], [-10, -30], [16, -28], [28, -12], [50, -10], [60, 10], [0, 15]].map(p => [x + p[0] * k * (grey() ? 1.5 : 1), y + p[1] * k * (grey() ? 1.25 : 1)]), air === 'rain' ? night ? '#465289' : '#94a7b6' : snow() ? night ? '#6d79ad' : '#eef3f7' : night ? '#5564a4' : '#ffffff');
  [[-460, -600, 1], [-700, -500, .8], [-930, -640, 1.1], [-1180, -540, .9], [-1400, -600, 1], [-600, -780, 1], [-1040, -810, .9], [-1560, -520, 1.1], [-190, -560, 1.1], [60, -640, .8], [330, -520, .9], [640, -600, 1.2], [820, -500, .7], [1010, -610, 1], [1290, -540, .9], [1500, -480, 1.1], [1770, -600, .9], [-120, -790, .9], [420, -730, 1.1], [900, -800, .8], [1190, -740, 1], [1620, -780, 1.1], [2060, -520, 1], [2330, -600, 1.1], [1960, -780, .9], [2400, -790, 1], [2620, -540, .9], [2900, -610, 1.1], [2720, -760, 1], [3160, -520, 1]].forEach(c => c[0] > x0 - 90 && c[0] < x1 + 90 && cloud(...c));
  const wave = (y, a, w, p, c) => { const P = [[x0 - 10, 0, 1]]; for (let x = x0 - 10; x <= x1 + 40; x += 40) P.push([x, y + Math.sin(x / w + p) * a + Math.sin(x / w * 2.3 + p) * a * .4]); P.push([x1 + 40, 0, 1]); sh.fill(P, c); };
  wave(-196, 34, 150, 1, snow() ? night ? '#6f86b4' : '#dfeaf1' : night ? '#35568a' : '#a9dcc9');
  // far-off houses
  for (let i = Math.floor(x0 / 118); i * 118 < x1; i++) { const x = i * 118 + (i * 37 % 40), h = 62 + (i * i * 13 % 40), w = 58, y = -128, c = night ? '#43508f' : ['#f6d7c0', '#f3e2b8', '#dcd3f0', '#f2c9cf'][((i % 4) + 4) % 4], r = snow() ? night ? '#a9b8d6' : SNOW : night ? '#394680' : ['#dba58e', '#c9a27a', '#a99bd0', '#d497a2'][((i % 4) + 4) % 4]; sh.fill(box(x, y - h, x + w, y), c); sh.fill([[x - 8, y - h, 1], [x + w / 2, y - h - 34, 1], [x + w + 8, y - h, 1]], r); [[14, 16], [34, 16]].forEach(([a, b], j) => sh.fill(box(x + a, y - h + b, x + a + 12, y - h + b + 15), night && (i + j) % 3 ? GLOW : night ? '#2f3a70' : '#ffffffaa')); }
  wave(-122, 16, 96, 0, snow() ? night ? '#93a8c8' : '#f1f6fa' : night ? '#2f5a55' : '#7cc47f');
}
// ---------- the ground ----------
function ground(sh, x0, x1) {
  const G = snow() ? '#eaf2f7' : '#8ecf8b', E = 330, PAVE = snow() ? '#dde4ee' : air === 'rain' ? '#d9cfc0' : '#efe3cf', SEAM = snow() ? '#c2cddb' : '#d6c6a9';   // the road turns off towards us at the edge of the park
  sh.fill(box(x0 - 10, -72, x1 + 10, 360), G); sh.line([[x0 - 10, -72], [x1 + 10, -72]], { w: .8, col: snow() ? '#bccddb' : '#6fb673' });
  const P = [[x0 - 10, -14, 1], [x1 + 10, -14, 1], [x1 + 10, KERB, 1], [x0 - 10, KERB, 1]];
  if (x1 > E - 60) { const a = Math.max(E - 60, x0 - 10);
    if (x0 < E + 130) sh.fill([[E - 72, 360, 1], [E - 60, 120], [E - 40, 40], [E - 28, -48, 1], [x1 + 10, -48, 1], [x1 + 10, 360, 1]], PAVE); else sh.fill(box(a, -48, x1 + 10, 360), PAVE);
    sh.fill([[E + 16, 360, 1], [E + 21, 164], [E + 40, 106], [E + 80, 79], [E + 134, KERB + 11, 1], [x1 + 10, KERB + 11, 1], [x1 + 10, 360, 1]], snow() ? '#b9bfcf' : air === 'rain' ? '#8f90a5' : '#a5a3b4');
    // The kerb has two lines. Both are straight along the street, and bend towards us at the corner.
    [[[E + 4, 360], [E + 9, 160], [E + 30, 98], [E + 72, 68], [E + 130, KERB, 1], [x1 + 10, KERB, 1]], [[E + 16, 360], [E + 21, 164], [E + 40, 106], [E + 80, 79], [E + 134, KERB + 11, 1], [x1 + 10, KERB + 11, 1]]].forEach(K => sh.line(K, { w: 1 }));
    for (let x = Math.ceil(Math.max(x0, E + 20) / 70) * 70; x < x1 + 60; x += 70) { sh.line([[x + 8, -46], [x, x < E + 100 ? 30 : KERB - 2]], { w: .6, col: SEAM }); } sh.line([[Math.max(x0 - 10, E - 6), 4], [x1 + 10, 4]], { w: .6, col: SEAM });
    for (let x = Math.ceil(Math.max(x0 - 60, E + 160) / 96) * 96; x < x1 + 30; x += 96) sh.fill([[x + 4, 142, 1], [x + 52, 142, 1], [x + 49, 151, 1], [x, 151, 1]], '#ffffff');
    if (air === 'rain') for (let x = Math.ceil(Math.max(x0, E + 260) / 310) * 310; x < x1; x += 310) puddle(sh, x, 104 + (x / 310 % 3) * 9, 44 + (x / 310 % 2) * 18); }
}

// ---------- the places. x is counted from the middle of each. ----------
// What the snow does to the things above: it lies on whatever is flat on top, and flowers are under it.
const snowed = (f, more) => (sh, ...a) => { f(sh, ...a); if (snow()) more(sh, ...a); }, bare = flowers; flowers = (sh, l) => { if (!snow()) bare(sh, l); };
tree = snowed(tree, (sh, x, y, k) => put(sh, x, y, k, () => { sh.shape([[-66, -230], [-28, -254], [6, -266], [46, -252], [72, -222], [54, -214], [36, -226], [14, -214], [-10, -230], [-32, -214], [-50, -222]], SNOW, { w: .9 }); sh.fill([[-88, -164], [-72, -190], [-54, -176], [-66, -168]], SNOW); sh.fill([[46, -178], [74, -190], [88, -160], [66, -168]], SNOW); }));
bush = snowed(bush, (sh, x, y, k) => put(sh, x, y, k, () => sh.shape([[-48, -34], [-28, -43], [-14, -59], [10, -59], [25, -45], [47, -40], [32, -31], [14, -40], [-4, -32], [-24, -30]], SNOW, { w: .9 })));
pine = snowed(pine, (sh, x, y, k) => put(sh, x, y, k, () => [[56, -84, -132], [46, -144, -190], [32, -196, -250]].forEach(([w, b, t]) => sh.shape([[-w * .8, b], [-w * .3, (b + t) / 2], [0, t, 1], [w * .3, (b + t) / 2], [w * .8, b], [w * .4, b - 5], [w * .1, b + 7], [-w * .3, b - 4]], SNOW, { w: .8 }))));
roof = snowed(roof, (sh, x0, x1, y, h, c, d, cut = 34) => { cap(sh, x0 + cut, x1 - cut, y - h, 12); rim(sh, [[x0 - 12, y - 8], [x0 + cut, y - h]]); rim(sh, [[x1 - cut, y - h], [x1 + 12, y - 8]]); });
gableTop = snowed(gableTop, (sh, x0, x1, y, h) => { const m = (x0 + x1) / 2; rim(sh, [[x0 - 20, y + 2], [m, y - h - 22, 1], [x1 + 20, y + 2]], 7); });
awning = snowed(awning, (sh, x0, x1, y) => cap(sh, x0 + 10, x1 - 10, y + 5, 11)); chimney = snowed(chimney, (sh, x, y, h) => cap(sh, x - 22, x + 22, y - h - 11, 11));
bench = snowed(bench, (sh, x, y) => cap(sh, x - 92, x + 92, y - 116, 7)); letterbox = snowed(letterbox, (sh, x, y) => cap(sh, x - 30, x + 36, y - 133, 9)); postbox = snowed(postbox, (sh, x, y) => cap(sh, x - 20, x + 20, y - 136, 10)); wheelie = snowed(wheelie, (sh, x, y) => cap(sh, x - 24, x + 24, y - 84, 8));
picket = snowed(picket, (sh, x0, x1, y) => { const n = Math.round((x1 - x0) / 24); each(n, i => { const x = x0 + 8 + i * (x1 - x0 - 16) / (n - 1); sh.shape([[x - 8, y - 56], [x, y - 71], [x + 8, y - 56], [x, y - 59]], SNOW, { w: .7 }); }); });
lamp = snowed(lamp, (sh, x, y = 6) => cap(sh, x - 14, x + 14, y - 368, 8)); parasol = snowed(parasol, (sh, x, y) => sh.shape([[x - 78, y - 284], [x - 40, y - 302], [x, y - 314], [x + 40, y - 302], [x + 78, y - 284], [x + 40, y - 288], [x + 12, y - 282], [x - 24, y - 291], [x - 48, y - 280]], SNOW, { w: .8 }));
log = snowed(log, (sh, x, y, w) => { cap(sh, x - w, x - w + 34, y - 57, 8); cap(sh, x + w - 36, x + w - 2, y - 57, 8); });
// Somebody has made a cat out of snow. It has a scarf and a carrot.
const snowcat = (sh, x, y, k) => put(sh, x, y, k, () => {
  sh.blob(0, 0, 66, 9, '#00000016'); sh.shape([[-54, 0, 1], [-66, -34], [-50, -72], [0, -84], [50, -72], [66, -34], [54, 0, 1]], '#ffffff'); [[-58, -46, -104, -84], [58, -46, 102, -92]].forEach(([a, b, c, d]) => { sh.line([[a, b], [c, d]], { w: 2.2, col: DWOOD }); sh.line([[lerp(a, c, .7), lerp(b, d, .7)], [lerp(a, c, .8), d - 8]], { w: 1.6, col: DWOOD }); });
  sh.shape([[-46, -84], [-48, -122], [-42, -168, 1], [-18, -146], [18, -146], [42, -168, 1], [48, -122], [46, -84], [0, -74]], '#ffffff'); sh.fill([[-46, -90], [-44, -110], [-34, -88], [0, -80], [0, -75]], '#dce8f1'); [-19, 19].forEach(d => sh.dot(d, -118, 4.6)); sh.shape([[-3, -110, 1], [34, -101, 1], [-2, -98, 1]], '#ff9a3c', { w: .8 }); sh.line([[-14, -91], [0, -87], [14, -91]], { w: .8 });
  sh.shape([[-47, -84], [0, -74], [47, -84], [48, -70], [0, -60], [-48, -70]], ROSE); sh.shape([[22, -68, 1], [38, -70, 1], [42, -36, 1], [26, -34, 1]], ROSE); [-46, -30, -14].forEach(b => sh.dot(-4, b, 3.6));
});
const COCOA = '#7a4a2c';
// Melted chocolate that runs down from an edge. y is the top of it and h how thick it is before the drops.
const drip = (sh, x0, x1, y, h, c) => { const D = [22, 50, 14, 38, 60, 18, 44, 26, 54, 16], n = Math.max(3, Math.round((x1 - x0) / 34)), P = [[x0, y + h, 1], [x0 + 2, y + 6], [x0 + 12, y], [x1 - 12, y], [x1 - 2, y + 6], [x1, y + h, 1]]; for (let i = n - 1; i >= 0; i--) { const l = lerp(x0, x1, i / n), r = lerp(x0, x1, (i + 1) / n), m = (l + r) / 2, d = y + h + D[i % D.length]; P.push([r - 5, y + h + 2], [m + 8, d - 8], [m, d], [m - 8, d - 8], [l + 5, y + h + 2]); } sh.shape(P, c); sh.line([[x0 + 22, y + 11], [lerp(x0, x1, .4), y + 11]], { w: 2, col: '#ffffff66' }); };
// A chocolate in its paper cup.
const bonbon = (sh, x, y, k) => put(sh, x, y, k, () => { sh.shape([[-44, -26], [-42, -58], [-22, -80], [0, -86], [22, -80], [42, -58], [44, -26]], COCOA); sh.line([[-34, -44], [-22, -68], [-10, -44], [4, -72], [14, -44], [28, -62], [36, -42]], { w: 2.4, col: PINK }); if (snow()) sh.shape([[-36, -66], [-18, -86], [0, -92], [20, -86], [36, -66], [20, -70], [4, -64], [-14, -71]], SNOW, { w: .9 }); sh.shape([[-50, -36, 1], [-38, -28], [-25, -36, 1], [-12, -28], [0, -36, 1], [12, -28], [25, -36, 1], [38, -28], [50, -36, 1], [40, 2, 1], [-40, 2, 1]], '#fff3d6'); [-26, -9, 9, 26].forEach(d => sh.line([[d * 1.1, -26], [d * .9, 0]], { w: .6 })); });
// A fountain with a fish on top, which spouts when it is not freezing.
const fountain = (sh, x, y) => put(sh, x, y, 1, () => {
  const W = '#8fd0ea', S = '#d8d3e2'; sh.blob(0, 2, 96, 9, '#00000018'); sh.oval(0, -44, 84, 15, S); sh.oval(0, -44, 72, 10, snow() ? '#dff0f8' : W, { w: .8 }); sh.shape([[-9, -42, 1], [-7, -118, 1], [7, -118, 1], [9, -42, 1]], S); sh.oval(0, -120, 38, 9, S); sh.oval(0, -122, 30, 5.6, snow() ? '#dff0f8' : W, { w: .8 }); put(sh, 0, -148, .62, () => fishy(sh, 0, 0, 1, YEL), -70);
  if (!snow()) { [-1, 1].forEach(d => { [[14, 40, -168], [10, 26, -180]].forEach(([m, e, t]) => sh.line([[0, -164], [d * m, t], [d * e, -150], [d * (e + 4), -124]], { w: 1.8, col: '#ffffff' })); sh.line([[d * 36, -118], [d * 46, -92], [d * 49, -50]], { w: 2.4, col: '#ffffff' }); sh.oval(d * 49, -45, 10, 3, null, { w: .7, col: '#ffffff' }); }); } else [-24, 0, 24].forEach((a, i) => sh.shape([[a - 5, -112, 1], [a + 5, -112, 1], [a, -92 - i % 2 * 8, 1]], '#eaf6fb', { w: .7 }));
  sh.shape([[-84, -44], [-60, -35], [0, -30], [60, -35], [84, -44], [76, 0, 1], [-76, 0, 1]], S); sh.shape(box(-84, -8, 84, 4), '#c3bcd3', { w: .9 }); [-44, 0, 44].forEach(a => sh.fill(heart(a, -19 + Math.abs(a) * -.03, 8), '#b6aecb')); if (snow()) { cap(sh, -36, 36, -124, 6); sh.shape([[-86, -44], [-60, -56], [-50, -45], [-66, -40]], SNOW, { w: .8 }); sh.shape([[86, -44], [60, -56], [50, -45], [66, -40]], SNOW, { w: .8 }); }
});
const SCENE = {
  Woods(sh, night) {
    grove(sh, [[-262, .8, 1], [-196, .62, 0], [-132, .84, 1], [-60, .7, 1], [6, .66, 0], [78, .86, 1], [152, .7, 0], [214, .8, 1], [276, .64, 0]]);
    sh.fill([[320, -40, 1], [180, -44], [40, -36], [-120, -46], [-320, -40, 1], [-320, -12, 1], [-120, -18], [40, -8], [180, -16], [320, -12, 1]], path());
    // a stream, with a bridge of planks over it
    const W = [[-104, -72, 1], [-68, -72, 1], [-54, -40], [-66, 20], [-40, 80], [-58, 160], [-20, 370, 1], [-150, 370, 1], [-164, 160], [-138, 80], [-152, 20], [-118, -34]]; sh.fill(W, night ? '#4f78c4' : '#8fd0ea'); sh.inside(W, () => [[-86, -56], [-104, 84], [-84, 112], [-120, 136], [-92, 190], [-70, 240], [-110, 280]].forEach(([x, y]) => sh.line([[x - 13, y], [x, y - 4], [x + 13, y]], { col: '#ffffff', w: .9 }))); sh.line(W.slice(1, 7).map(p => [p[0], p[1]]), {}); sh.line(W.slice(7).concat([W[0]]).map(p => [p[0], p[1]]), {});
    [[-150, -44], [-38, -44]].forEach(([x, y]) => sh.shape(box(x - 5, y - 36, x + 5, y + 6), DWOOD, { w: .9 })); sh.line([[-150, -74], [-94, -62], [-38, -74]], { w: 3 }); sh.line([[-150, -74], [-94, -62], [-38, -74]], { w: 1.2, col: '#f0d9b0' });
    { const N = 8, X = (i, v) => lerp(lerp(-158, -182, v), lerp(-30, -6, v), i / N); sh.fill([[-184, 66], [-94, 60], [-4, 66], [-10, 82], [-94, 76], [-178, 82]], '#00000026'); each(N, i => { sh.shape([[X(i, 0) + .8, -42, 1], [X(i + 1, 0) - .8, -42, 1], [X(i + 1, 1) - 1, 56, 1], [X(i, 1) + 1, 56, 1]], i % 2 ? '#e6bd86' : '#dcae74', { w: .8 }); [.1, .9].forEach(v => sh.dot((X(i, v) + X(i + 1, v)) / 2, -42 + v * 98, 1.6)); }); sh.shape([[-182, 56, 1], [-6, 56, 1], [-6, 68, 1], [-182, 68, 1]], DWOOD, { w: .9 }); }
    [[-184, 68], [-4, 68]].forEach(([x, y]) => sh.shape(box(x - 6, y - 46, x + 6, y + 4), DWOOD, { w: .9 }));
    tree(sh, -224, -50, 1.3, '#7cc47f', '#4f9d62'); owl(sh, -223, -172, .52); tree(sh, 104, -54, 1.08, '#8ccf80', '#5fae6a'); tree(sh, 268, -54, 1.12); bush(sh, 26, -56, .8); bush(sh, -272, -44, .9, '#9ad68a'); lamp(sh, -6, -40);
    log(sh, 76, 18, 82); mushroom(sh, -226, 22, 1); mushroom(sh, -250, 28, .7, '#ffb14a'); mushroom(sh, -204, 30, .62); mushroom(sh, 178, 22, .74); mushroom(sh, 196, 26, .5, '#ffb14a');
    flowers(sh, [[232, 24, '#fff'], [246, 30, PINK, 14], [-14, 86, YEL], [2, 92, '#fff', 14], [-262, 84, BLUE]]); [[-216, 74], [44, 78], [130, 66], [214, 82], [-196, 96], [250, -2]].forEach(([x, y]) => tuft(sh, x, y));
  },
  'Picnic lawn'(sh, night) {
    grove(sh, [[-250, .62, 0], [-150, .7, 1], [-84, .56, 0], [-14, .74, 1], [60, .6, 0], [128, .74, 1], [196, .6, 0]]);
    sh.fill([[320, -40, 1], [180, -44], [40, -38], [-120, -46], [-320, -40, 1], [-320, -12, 1], [-120, -18], [40, -10], [180, -16], [320, -12, 1]], path());
    flags(sh, -196, -232, 214, -226, 44, 14); tree(sh, -214, -52, 1.14, '#f9c3d6', '#f09fbd'); tree(sh, 232, -54, 1.06); bush(sh, -128, -56, .7); bush(sh, 142, -58, .8, '#9ad68a'); lamp(sh, 16, -40);
    [[-262, 10], [-250, 44], [-186, -8], [-160, 52], [-236, 62], [-120, 58]].forEach(([x, y], i) => sh.oval(x, y, 4.4, 2.6, '#f9c3d6', { w: .5, rot: i }));
    // the first blanket is theirs, the other one is free. In the rain there is something to sit under
    if (air === 'rain') { [[-130, 24], [160, 22]].forEach(([x, y]) => sh.shape(box(x - 5, -120, x + 5, y - 28), WOOD, { w: .8 })); put(sh, -130, -10, 1.18, () => parasol(sh, 0, 0, '#ffffff', ROSE)); put(sh, 160, -10, .96, () => parasol(sh, 0, 0, '#ffffff', BLUE)); }
    blanket(sh, -130, 8, 146, ROSE); basket(sh, -130, 2, .74); dish(sh, -154, 24, .42, 'Onigiri'); dish(sh, -102, 24, .42, 'Strawberry shortcake');
    blanket(sh, 158, 8, 108, BLUE, 24); basket(sh, 82, 4, .74); dish(sh, 240, 16, .4, 'Egg tart'); 
    flowers(sh, [[262, 76, ROSE], [248, 84, '#fff', 14], [38, 40, YEL, 14], [30, 34, '#fff'], [-268, 88, PINK], [-256, 94, YEL, 14]]); [[-40, 78], [110, 70], [-180, 88], [190, 92], [28, -2]].forEach(([x, y]) => tuft(sh, x, y));
  },
  Park(sh, night) {
    // a winding path, the pond, the trees
    grove(sh, [[-262, .66, 1], [-130, .7, 0], [-70, .6, 1], [96, .74, 1], [206, .64, 0]]);
    sh.fill([[300, -48, 1], [180, -44], [40, -30], [-90, -34], [-200, -46], [-320, -40, 1], [-320, -12, 1], [-200, -18], [-80, 6], [60, 16], [170, 36], [250, 58], [330, 66, 1]], path());
    tree(sh, -206, -52, 1.12); tree(sh, 34, -62, .82, '#9ad68a', '#6fb673', ROSE); bush(sh, -84, -58, .9); bush(sh, 116, -60, .74, '#9ad68a'); lamp(sh, 262, -34); tree(sh, 238, -56, .96, '#8ccf80', '#5fae6a'); bench(sh, 158, -22);
    const W = [[-252, 58], [-236, 34], [-178, 20], [-104, 22], [-54, 36], [-46, 60], [-84, 82], [-156, 92], [-224, 82]]; sh.shape(W.map(p => [-150 + (p[0] + 150) * 1.09, 56 + (p[1] - 56) * 1.16]), '#e4ddd0'); sh.fill(W, night ? '#4f78c4' : '#8fd0ea'); sh.inside(W, () => { [[-200, 48], [-120, 40], [-96, 66], [-176, 76]].forEach(([x, y]) => sh.line([[x - 14, y], [x, y - 4], [x + 14, y]], { col: '#ffffff', w: .9 })); }); sh.line(W, { closed: true });
    fishy(sh, -122, 74, .46); fishy(sh, -176, 76, .38, '#fff'); [[-240, 48, 15], [-204, 45, 17], [-164, 47, 16], [-124, 45, 17], [-84, 47, 16], [-52, 46, 12]].forEach(([x, y, r]) => { sh.blob(x, y + 5, r, 5, '#00000022'); sh.oval(x, y, r, 6.4, '#d6d0c6'); }); sh.shape([[-226, 62], [-214, 53], [-198, 56], [-206, 62, 1], [-198, 68], [-214, 71]], GREEN, { w: .8 }); each(5, i => sh.dot(-216 + Math.cos(i / 5 * TAU) * 5, 58 + Math.sin(i / 5 * TAU) * 4, 4, PINK));
    flowers(sh, [[236, 70, ROSE], [252, 82, '#fff', 14], [-14, 84, YEL], [4, 92, PINK, 14], [-262, 6, '#fff'], [-272, 14, YEL, 14]]); [[90, 62], [150, 84], [-20, 40], [60, 96], [-120, 4]].forEach(([x, y]) => tuft(sh, x, y));
    // the kite, tied to the tree
    sh.line([[-120, -440], [-96, -396], [-128, -360], [-108, -318], [-150, -284]], { w: .7 }); sh.shape([[-126, -506, 1], [-94, -474, 1], [-120, -430, 1], [-154, -466, 1]], ROSE); sh.fill([[-126, -506, 1], [-94, -474, 1], [-124, -469, 1]], YEL); sh.line([[-126, -506], [-120, -430]], { w: .7 }); sh.line([[-94, -474], [-154, -466]], { w: .7 });
  },
  Shops(sh, night) {
    // the corner shop: packs are sold here
    const a = -262, b = -6; bush(sh, -274, -46, .6);
    chimney(sh, -56, -470, 60); roof(sh, a, b, -424, 78, '#5a7fc0', '#456aa8'); sh.shape(box(a, -422, b, BASE), '#ffd9a0'); bricks(sh, a, b, -418, -300, '#e6b978');
    [[-236, -176], [-92, -32]].forEach(([p, q], i) => { win(sh, p, -396, q, -324, { nx: 2, ny: 2, in: () => drapes(sh, p, -396, q, -324, i ? PINK : MINT) }); });
    board(sh, a + 6, b - 6, -306, -262, PURPLE, (x, y) => { sh.fill(star(x, y, 19), YEL); catHead(sh, x, y + 1, .5); [-70, 70].forEach(d => { sh.shape(rotAt(box(-10, -13, 10, 13), x + d, y, d * .003), d < 0 ? ROSE : MINT, { w: .7 }); sh.fill(star(x + d, y, 6), '#fff'); }); });
    win(sh, -248, -198, -122, -94, { trim: '#fff', in: () => { [[-228, PURPLE], [-190, ROSE], [-152, GREEN]].forEach(([x, c], i) => { sh.shape([[x - 16, -98, 1], [x - 16, -146, 1], [x + 16, -146, 1], [x + 16, -98, 1]], c, { w: .8 }); sh.fill(star(x, -122, 11), YEL); sh.line([[x - 16, -138], [x + 16, -138]], { w: .5 }); }); sh.shape(box(-250, -100, -120, -90), WOOD, { w: .8 }); sh.line([[-212, -200], [-212, -180]], { w: .6 }); sh.fill(star(-212, -172, 9), YEL); sh.line([[-168, -200], [-168, -188]], { w: .6 }); sh.fill(heart(-168, -178, 9), ROSE); } });
    sh.shape(box(-248, -80, -122, -54), '#f0b873', { w: .8 }); door(sh, -60, 84, 160, PURPLE, { sign: (x, y) => { sh.shape(box(x - 17, y - 10, x + 17, y + 10), '#fff', { w: .6 }); sh.fill(heart(x, y, 7), ROSE); } }); awning(sh, a - 6, b + 6, -262, PURPLE, '#ffffff', 9, 40); postbox(sh, -268, -2);
    // the bakery
    const c = 14, d = 268; gableTop(sh, c, d, -330, 112, '#fbe3ea', ROSE, (x, y) => { win(sh, x - 27, y - 26, x + 27, y + 28, { nx: 2, trim: '#fff' }); }); sh.shape(box(c, -332, d, BASE), '#fbe3ea'); boards(sh, c, d, -326, -60, '#efc6d2');
    board(sh, c + 12, d - 12, -312, -264, CREAM, (x, y) => { croissant(sh, x, y + 4, 1.05); loaf(sh, x - 72, y + 11, .8); put(sh, x + 72, y + 14, .8, () => slab(sh, 0, 0, '#ffd9a0', PINK)); });
    door(sh, 66, 80, 160, ROSE, { trim: '#fff', sign: (x, y) => croissant(sh, x, y + 3, .6) });
    win(sh, 128, -198, 256, -94, { trim: '#fff', in: () => {}, sill: false }); sh.shape(box(128, -78, 256, -54), PINK, { w: .8 });
    awning(sh, c - 6, d + 6, -264, ROSE, '#ffffff', 9, 40);
    lamp(sh, 276, 2);
  },
  Arcade(sh, night) {
    const a = -262, b = 150, C = '#7f9ff0'; tree(sh, 226, -58, .98, '#8ccf80', '#5fae6a'); bush(sh, 172, -52, .62); sh.shape(box(a, -452, b, BASE), C); bricks(sh, a, b, -446, -318, '#5f80d8'); sh.shape(box(a - 10, -470, b + 10, -448), YEL); cap(sh, a - 10, b + 10, -470, 13);
    // the sign on the roof, with bulbs that light up after dark
    const S = [[-216, -474, 1], [-216, -536], [-196, -560], [-56, -574], [84, -560], [104, -536], [104, -474, 1]], bulbs = [...Array(15).keys()].map(i => { const k = i / 14; return [lerp(-196, 84, k), -548 - 12 * Math.sin(k * Math.PI)]; }), sign = () => { sh.fill(star(-150, -508, 20), YEL); sh.fill(heart(38, -508, 18), PINK); paw(sh, -56, -506, 27, '#ffffff'); };
    [-160, 48].forEach(x => sh.shape(box(x - 5, -482, x + 5, -466), DARK, { w: .8 })); sh.shape(S, PURPLE); sign(); bulbs.forEach(([x, y]) => sh.oval(x, y, 5, 5, CREAM, { w: .6 })); lights.push(() => { haze(sh, -56, -512, 150); sh.shape(S, '#8a74e0'); sign(); bulbs.forEach(([x, y], i) => sh.oval(x, y, 5.4, 5.4, i % 2 ? '#fff3b8' : '#ffb7cf', { w: .6 })); });
    [[-236, -170], [-88, -24], [58, 124]].forEach(([p, q], i) => win(sh, p, -424, q, -346, { nx: 2, ny: 2, in: () => drapes(sh, p, -424, q, -346, [PINK, YEL, PINK][i]) }));
    // a claw machine in one window and an old game in the other
    win(sh, -246, -204, -112, -90, { trim: YEL, sill: false, in: () => { sh.shape(box(-222, -196, -136, -78), ROSE, { w: .9 }); sh.shape(box(-214, -184, -144, -112), SKY, { w: .8 }); sh.line([[-184, -184], [-184, -160]], { w: .9 }); sh.line([[-194, -146], [-190, -160], [-178, -160], [-174, -146]], { w: 1.1 }); [[-204, YEL], [-186, PINK], [-168, MINT], [-153, LILAC]].forEach(([x, c]) => { sh.oval(x, -120, 10, 9, c, { w: .7 }); sh.dot(x - 3, -122, 1.3); sh.dot(x + 3, -122, 1.3); }); } });
    win(sh, 26, -204, 132, -90, { trim: YEL, sill: false, in: () => { sh.shape([[46, -78, 1], [42, -192, 1], [114, -192, 1], [110, -78, 1]], MINT, { w: .9 }); sh.shape(box(52, -180, 104, -132), NAVY, { w: .8 }); fishy(sh, 76, -156, .5, YEL); sh.shape(box(40, -124, 116, -112), YEL, { w: .8 }); sh.oval(64, -128, 5, 5, ROSE, { w: .6 }); } });
    [[-246, -112], [26, 132]].forEach(([p, q]) => sh.shape(box(p, -78, q, -54), '#5f80d8', { w: .8 })); door(sh, -44, 96, 164, ROSE, { trim: YEL, sign: (x, y) => { sh.oval(x, y, 17, 17, '#fff', { w: .7 }); paw(sh, x, y + 1, 11, ROSE); } }); awning(sh, a - 6, b + 6, -274, ROSE, YEL, 11, 42);
    // the sweets machine outside
    put(sh, 176, -30, .92, () => { sh.shape([[-20, 0, 1], [-7, -10], [-7, -52, 1], [7, -52, 1], [7, -10], [20, 0, 1]], DARK, { w: .9 }); sh.shape([[-22, -50, 1], [22, -50, 1], [17, -82, 1], [-17, -82, 1]], RED); sh.shape(box(-7, -68, 7, -57), CREAM, { w: .6 }); sh.oval(0, -106, 27, 27, '#eaf7fc'); [[-12, -94, ROSE], [2, -90, YEL], [14, -97, BLUE], [-4, -105, GREEN], [-17, -107, YEL], [9, -111, PINK], [-8, -118, BLUE]].forEach(([x, y, c]) => sh.oval(x, y, 6, 6, c, { w: .5 })); sh.shape(box(-12, -138, 12, -130), RED, { w: .8 }); }); lamp(sh, 284, 2);
  },
  'Café'(sh, night) {
    const a = -262, b = 26; chimney(sh, -200, -496, 52); sh.shape(box(a, -484, b, BASE), '#9fd3c0'); bricks(sh, a, b, -478, -300, '#7db9a4'); sh.shape(box(a - 10, -500, b + 10, -480), CREAM); cap(sh, a - 10, b + 10, -500, 13); each(9, i => sh.shape(box(a + 6 + i * 32, -480, a + 20 + i * 32, -470), CREAM, { w: .7 }));
    [[-240, -174], [-150, -84], [-60, 6]].forEach(([p, q], i) => { win(sh, p, -440, q, -346, { nx: 2, ny: 2, out: i === 2, in: () => drapes(sh, p, -440, q, -346, [YEL, CORAL, YEL][i]) }); blooms(sh, p - 2, q + 2, -334, CORAL); });
    board(sh, a + 8, b - 8, -304, -262, DWOOD, (x, y) => { sh.oval(x, y + 9, 26, 6, CREAM, { w: .7 }); mug(sh, x - 2, y + 9, '#fff', 1.05); [[-8, 0], [4, 3]].forEach(([p, q]) => sh.line([[x + p, y - 17 - q * .4], [x + p + 4, y - 20], [x + p, y - 23]], { col: '#fff', w: .8 })); [-84, 84].forEach(k => { sh.oval(x + k, y, 9, 13, '#6b3f24', { w: .7, rot: .4 }); sh.line([[x + k + 3, y - 9], [x + k, y], [x + k - 3, y + 9]], { col: '#d9a477', w: .8 }); }); });
    win(sh, -248, -200, -100, -92, { trim: DWOOD, nx: 3, in: () => { sh.line([[-200, -210], [-200, -180]], { w: .7 }); sh.shape([[-216, -166, 1], [-206, -182], [-194, -182], [-184, -166, 1]], YEL, { w: .8 }); sh.shape(box(-250, -112, -98, -90), WOOD, { w: .8 }); [[-236, ROSE], [-172, SKY], [-122, YEL]].forEach(([x, c]) => mug(sh, x, -112, c, .9)); }, sill: false }); sh.shape(box(-248, -78, -100, -54), '#7db9a4', { w: .8 });
    door(sh, -38, 88, 162, DWOOD, { trim: CREAM, sign: (x, y) => put(sh, x - 2, y + 9, .9, () => mug(sh, 0, 0, '#fff', 1)) }); awning(sh, a - 6, b + 6, -260, GREEN, CREAM, 9, 38); plant(sh, 'monstera', 40, -40, .62, CORAL);
    // the neighbours' house, with its door on the street
    const c = 64, d = 262; gableTop(sh, c, d, -330, 124, '#ffe08a', '#fff', (x, y) => { win(sh, x - 24, y - 30, x + 24, y + 22, { nx: 2, ny: 2 }); }); sh.shape(box(c, -332, d, BASE), '#ffe08a'); boards(sh, c, d, -326, -60, '#efc75e');
    win(sh, 84, -302, 166, -206, { trim: '#fff', in: () => {} }); door(sh, 214, 66, 158, BLUE, { trim: '#fff', round: 1, glass: false, flap: '#8fb4fb' }); sh.fill(heart(214, -150, 10), '#fff'); blooms(sh, 82, 168, -194, '#fff'); bush(sh, 108, -46, .7); flowers(sh, [[142, -44, ROSE], [156, -42, YEL, 22], [168, -46, '#fff']]); lamp(sh, 282, 2);
    put(sh, -138, 14, .8, () => parasol(sh, 0, 0, '#ffffff', ROSE)); table(sh, -142, 8); seat(sh, -222, 18, ROSE); seat(sh, -58, 18, BLUE);
  },
  'Chocolate shop'(sh, night) {
    const a = -262, b = 36; tree(sh, 104, -60, .84, '#9ad68a', '#6fb673'); tree(sh, 250, -58, 1, '#8ccf80', '#5fae6a'); bush(sh, 60, -52, .66);
    // chocolate runs down from the roof, and there is a big one on top
    bonbon(sh, -113, -480, 1.25); sh.shape(box(a, -466, b, BASE), '#fbdcc8'); bricks(sh, a, b, -440, -300, '#eec0a4'); drip(sh, a - 12, b + 12, -492, 30, COCOA); cap(sh, a - 12, b + 12, -492, 13);
    [[-240, -174], [-146, -80], [-52, 14]].forEach(([p, q], i) => { win(sh, p, -412, q, -334, { nx: 2, ny: 2, out: i === 1, in: () => drapes(sh, p, -412, q, -334, [MINT, ROSE, MINT][i]) }); });
    board(sh, a + 8, b - 8, -310, -264, ROSE, (x, y) => { sh.shape(rotAt(box(-34, -13, 34, 13), x, y, -.06), COCOA, { w: .9 }); [-17, 0, 17].forEach(d => sh.line([[x + d - 1, y - 12 - d * .06], [x + d + 1, y + 12 - d * .06]], { w: .6, col: '#a87048' })); [-88, 88].forEach(d => { sh.fill(heart(x + d, y, 17), CREAM); }); });
    // in the window: a cat made of chocolate, with a ribbon, a heart-shaped box and a pile of truffles
    win(sh, -248, -200, -104, -92, { trim: '#fff', sill: false, in: () => {
      sh.shape(box(-250, -104, -102, -88), WOOD, { w: .8 }); put(sh, -214, -104, .5, () => { sh.shape([[-34, 0, 1], [-38, -44], [-40, -90], [-38, -136, 1], [-16, -118], [16, -118], [38, -136, 1], [40, -90], [38, -44], [34, 0, 1]], COCOA); [-14, 14].forEach(d => sh.dot(d, -92, 4, '#f3dcc0')); sh.line([[-6, -78], [0, -75], [6, -78]], { w: 1, col: '#f3dcc0' }); sh.shape(box(-40, -62, 40, -50), ROSE, { w: .9 }); [-1, 1].forEach(d => sh.shape([[0, -56], [d * 16, -68], [d * 20, -50], [d * 6, -48]], ROSE, { w: .9 })); });
      sh.shape(heart(-168, -124, 24), ROSE, { w: .9 }); sh.fill(heart(-168, -125, 13), PINK); [[-136, 0], [-122, 1], [-129, 2]].forEach(([x], i) => sh.oval(x, i === 2 ? -122 : -111, 7.6, 7, i === 1 ? '#f3dcc0' : COCOA, { w: .7 }));
    } }); sh.shape(box(-248, -78, -104, -54), '#eec0a4', { w: .8 });
    door(sh, -36, 88, 162, COCOA, { trim: '#fff', sign: (x, y) => { sh.oval(x, y, 16, 15, '#fff', { w: .7 }); sh.fill(heart(x, y + 1, 9), ROSE); } }); awning(sh, a - 6, b + 6, -262, COCOA, '#ffe9dc', 9, 38);
    fountain(sh, 178, -22); lamp(sh, 284, 2); flowers(sh, [[74, -34, ROSE], [88, -32, '#fff', 22], [268, -30, YEL], [256, -34, PINK, 22]]);
  },
  'Front yard'(sh, night) {
    // a lawn behind the pavement
    sh.fill([[-262, -74, 1], [300, -74, 1], [300, -18, 1], [-262, -18, 1]], snow() ? '#eaf2f7' : '#8ecf8b'); sh.line([[-262, -18], [300, -18]], { w: .8 }); tree(sh, -150, -62, .86); picket(sh, -262, 2, -52);
    sh.shape(box(-34, -296, -26, -40), '#fff', { w: .8 }); sh.shape(box(-52, -292, -8, -284), '#fff', { w: .8 }); sh.shape(box(-256, -296, -248, -40), '#fff', { w: .8 }); sh.shape(box(-274, -292, -230, -284), '#fff', { w: .8 }); washing(sh, -250, -30, -282);
    // our house. The rooms carry on from here to the right.
    const a = 22; sh.shape(box(a, -800, 330, BASE), '#fff1cf'); boards(sh, a, 330, -800, -60, '#ecd7a6'); sh.shape(box(a - 6, -800, a + 12, BASE), WOOD); sh.shape(box(a, -374, 330, -356), WOOD); 
    win(sh, 58, -330, 136, -226, { trim: WOOD, nx: 2, ny: 2, in: () => drapes(sh, 58, -330, 136, -226, CORAL) }); blooms(sh, 56, 138, -214, RED); win(sh, 58, -500, 136, -408, { trim: WOOD, nx: 2, ny: 2, in: () => drapes(sh, 58, -500, 136, -408, LILAC) }); win(sh, 186, -500, 264, -408, { trim: WOOD, nx: 2, ny: 2, in: () => drapes(sh, 186, -500, 264, -408, LILAC) });
    sh.shape([[150, -262, 1], [212, -312, 1], [274, -262, 1], [262, -250, 1], [212, -290, 1], [162, -250, 1]], RED); rim(sh, [[152, -266], [212, -314, 1], [272, -266]]); door(sh, 212, 92, 186, CORAL, { round: 1, trim: WOOD, low: .42, flap: YEL }); catHead(sh, 212, -112, .8, '#fff');
    const L = () => sh.shape([[150, -204, 1], [146, -224, 1], [166, -224, 1], [162, -204, 1]], YEL, { w: .8 }); L(); lights.push(() => { haze(sh, 156, -214, 46); L(); });
    sh.fill([[164, -42, 1], [260, -42, 1], [274, -18, 1], [150, -18, 1]], '#e4ddd0'); sh.line([[164, -42], [150, -18]], { w: .8 }); sh.line([[260, -42], [274, -18]], { w: .8 });
    wheelie(sh, 62, -26, '#5f9e78', '#4f8a67'); wheelie(sh, 118, -28, '#5f7fb8', '#4c6aa3'); letterbox(sh, -118, -6); if (snow()) snowcat(sh, -74, 6, .9); plant(sh, 'tulips', 278, -30, .8, BLUE); flowers(sh, [[-72, -26, '#fff'], [-56, -24, ROSE, 22], [-40, -26, YEL], [-22, -26, PINK]]);
  },
};

// ---------- the other cats ----------
// Everyone who lives here: where they are, what they are wearing, and what they do there in turn, each with its seconds. x is counted from the middle of the place.
// clip: they are behind this window. front: they are nearer than your cat.
// The new ones are painted for the street, so they never look like a cat that comes out of a pack.
const PAINT = { Biscuit: { fur: '#fff6e6', pattern: 'Patches', a: '#f6a04a', b: '#ffd45e', eye: '#8fd6bd', collar: '#5b93f0' }, Olive: { fur: '#75737f', pattern: 'Mask', a: '#fff6e6', b: '#ffffff', eye: '#ffd84a', collar: '#ef5160' }, Pickle: { fur: '#a6e2c8', pattern: 'Stripes', a: '#62b872', b: '#ffffff', eye: '#ffd84a', collar: '#ea5f9e' }, Waffle: { fur: '#ffd45e', pattern: 'Bands', a: '#f6a04a', b: '#fff6e6', eye: '#8fd6bd', collar: '#5b66a6' }, Miso: { fur: '#cfbbf3', pattern: 'Dipped', a: '#9b73dc', b: '#ffffff', eye: '#ffd84a', collar: '#ffd45e' }, Cocoa: { fur: '#7a4a2c', pattern: 'Stripes', a: '#54301b', b: '#fff6e6', eye: '#8fd6bd', collar: '#ffd45e' } };
const FOLK = [
  { place: 'Woods', cat: 'Waffle', fits: ['Holiday shirt', 'Striped tee', 'None'], at: [186, -96, .54], over: hammock, days: [[['life', 'Loaf', 24], ['life', 'Relax', 12]], [['life', 'Read', 21], ['life', 'Loaf', 12]], [['life', 'Relax', 12], ['eat', 'Bubble tea', 6.4], ['life', 'Loaf', 12]]] },
  { place: 'Woods', cat: 'Miso', fits: ['Green cap', 'Raincoat', 'Dungarees', 'Hoodie'], at: [-206, 12, .56], days: [[['play', 'Film camera', 12], ['action', 'Look around', 5.2]], [['play', 'Journal', 18], ['action', 'Sit', 6]]] },
  { place: 'Picnic lawn', cat: 'Biscuit', fits: ['Summer dress', 'Scarf', 'Dungarees'], at: [-228, 6, .54], days: [[['eat', 'Onigiri', 6.4], ['life', 'Sip coffee', 5.6], ['action', 'Sit', 6]], [['play', 'Guitar', 14.4], ['eat', 'Strawberry shortcake', 6.4], ['action', 'Sit', 6]], [['play', 'Board game', 16], ['eat', 'Crisps', 6.4]]] },
  { place: 'Picnic lawn', cat: 'Olive', fits: ['Holiday shirt', 'None', 'Striped tee', 'Denim jacket'], at: [-32, 6, .54], days: [[['action', 'Sit', 6], ['eat', 'Strawberry shortcake', 6.4], ['life', 'Relax', 12]], [['eat', 'Chocolate sticks', 6.4], ['life', 'Loaf', 12], ['eat', 'Strawberry milk', 6.4]], [['life', 'Read', 14], ['eat', 'Onigiri', 6.4]]] },
  { place: 'Arcade', cat: 'Pickle', fits: ['Frog', 'Bee', 'Green cap'], at: [214, 12, .56], days: [[['life', 'Belly up', 20], ['life', 'Loaf', 12]], [['play', 'Yo-yo', 12], ['action', 'Sit', 12]], [['life', 'Dance', 9.6], ['action', 'Sit', 8], ['play', 'Record player', 12.8]]] },
  { place: 'Park', cat: 'Ragdoll', fits: ['Scarf', 'Hoodie', 'Denim jacket', 'Puffer'], at: [160, -74, .62], chair: true, days: [[['life', 'Read', 21], ['life', 'Relax', 12], ['eat', 'Croissant', 6.4]], [['play', 'Game console', 18], ['life', 'Relax', 12], ['eat', 'Onigiri', 6.4]], [['life', 'Sip coffee', 11.2], ['play', 'Journal', 18], ['life', 'Relax', 12]]] },
  { place: 'Park', cat: 'Watermelon', fits: ['Raincoat', 'None', 'Striped tee'], at: [-206, 14, .52], days: [[['life', 'Fish', 24], ['action', 'Sit', 8]], [['life', 'Fish', 16], ['life', 'Loaf', 12], ['life', 'Fish', 8]]] },
  { place: 'Park', cat: 'Tabby', fits: ['None', 'Bee', 'None', 'Frog', 'Scarf'], at: [146, 78, .56], front: true, days: [[['life', 'Belly up', 20], ['life', 'Loaf', 24]], [['life', 'Loaf', 24], ['action', 'Sit', 12], ['eat', 'Milk', 6.4]]] },
  { place: 'Shops', cat: 'Sorbet', fits: ['Holiday shirt', 'Green cap', 'Dungarees'], at: [-172, -44, .64], over: cart, days: [[['life', 'Grill', 32], ['stand', '', 5]], [['life', 'Grill', 24], ['action', 'Look around', 5.2]]] },
  { place: 'Shops', cat: 'Calico', fits: ['Chef'], at: [192, -82, .45], clip: [128, -198, 256, -94], over: bakes, days: [[['life', 'Knead', 20], ['stand', '', 6]], [['life', 'Knead', 10], ['action', 'Look around', 5.2], ['life', 'Knead', 10]]] },
  { place: 'Café', cat: 'Siamese', fits: ['Trench coat', 'Office', 'Hoodie'], at: [-222, -44, .6], chair: true, days: [[['play', 'Laptop', 20], ['life', 'Sip coffee', 5.6], ['play', 'Laptop', 10], ['life', 'Relax', 12]], [['play', 'Laptop', 15], ['eat', 'Cinnamon roll', 6.4], ['life', 'Sip coffee', 11.2]], [['life', 'Read', 14], ['play', 'Laptop', 20], ['eat', 'Egg tart', 6.4]]] },
  { place: 'Café', cat: 'Tuxedo', fits: ['None'], at: [125, -200, .4], clip: [84, -302, 166, -206], aside: [-76, 62], days: [[['stand', '', 14], ['action', 'Look around', 10.4]], [['life', 'Loaf', 24], ['stand', '', 9]], [['life', 'Look out', 12], ['action', 'Look around', 5.2], ['eat', 'Milk', 6.4]]] },
  { place: 'Front yard', cat: 'Blueberry', fits: ['Dungarees', 'Striped tee', 'Holiday shirt', 'Hoodie'], at: [-206, 4, .58], days: [[['action', 'Look around', 10.4], ['action', 'Sit', 12], ['play', 'Headphones', 9.6]], [['play', 'Guitar', 14.4], ['action', 'Sit', 12]], [['play', 'Yo-yo', 12], ['action', 'Look around', 5.2]], [['play', 'Film camera', 12], ['action', 'Sit', 12]]] },
  { place: 'Chocolate shop', cat: 'Cocoa', fits: ['Scarf', 'Striped tee', 'Dungarees', 'Hoodie'], at: [214, 12, .56], days: [[['eat', 'Hot chocolate', 6.4], ['action', 'Sit', 8]], [['play', 'Journal', 18], ['eat', 'Truffles', 6.4], ['action', 'Sit', 6]], [['eat', 'Chocolate cake', 6.4], ['life', 'Loaf', 12], ['action', 'Look around', 5.2]]] },
];
// What everybody is called. The ones that are only a breed in the drawings have a name of their own here.
const NAMED = { Ragdoll: 'Clover', Tabby: 'Pumpkin', Calico: 'Peaches', Siamese: 'Cleo', Tuxedo: 'Domino' }, called = cat => NAMED[cat] || cat;
// The cat to draw for somebody who lives here. me is your cat: if it is the same sort, the other one looks different.
const resident = (cat, me) => cat === me ? 'Popsicle' : PAINT[cat] || cat;
// Who is about from ten at night until six. Most have gone home, and the others have come out for the night. off: how far into its turn somebody is, for the two that watch the sky together.
const by = cat => FOLK.find(f => f.cat === cat), NIGHT = [
  { ...by('Waffle'), fits: ['Pyjamas', 'None', 'Striped tee'], days: [[['life', 'Doze', 24]]] },
  { ...by('Biscuit'), fits: ['Scarf', 'Hoodie', 'Dungarees'], off: 0, over: comet, days: [[['life', 'Stargaze', 24], ['life', 'Sip coffee', 5.6], ['action', 'Sit', 6.4]], [['life', 'Stargaze', 24], ['eat', 'Onigiri', 6.4], ['action', 'Sit', 5.6]]] },
  { ...by('Olive'), fits: ['Denim jacket', 'Puffer', 'None'], off: 0, days: [[['life', 'Stargaze', 24], ['eat', 'Milk', 6.4], ['action', 'Sit', 5.6]], [['life', 'Stargaze', 24], ['action', 'Sit', 12]], [['life', 'Stargaze', 24], ['eat', 'Chocolate sticks', 6.4], ['action', 'Sit', 5.6]]] },
  { ...by('Watermelon'), fits: ['Raincoat', 'None', 'Striped tee'], over: lantern },
  { ...by('Sorbet'), over: (sh, name, t) => { cart(sh, name, t); haze(sh, -263, -137, 58); } },
  { ...by('Miso'), place: 'Arcade', fits: ['Hoodie', 'Raincoat', 'Dungarees'], days: [[['play', 'Game console', 18], ['action', 'Sit', 6]], [['play', 'Film camera', 12], ['action', 'Look around', 5.2], ['play', 'Yo-yo', 9.6]]] },
  { place: 'Shops', cat: 'Pickle', fits: ['Frog', 'Bee', 'Scarf'], at: [-32, -42, .56], days: [[['life', 'Eat a skewer', 6], ['action', 'Look around', 5.2], ['stand', '', 5]], [['action', 'Look around', 5.2], ['life', 'Eat a skewer', 12], ['life', 'Laugh', 2]]] },
  { ...by('Siamese'), days: [[['play', 'Laptop', 20], ['life', 'Sip coffee', 5.6], ['play', 'Laptop', 10]], [['play', 'Laptop', 25], ['life', 'Relax', 12]]] },
  by('Tuxedo'),
  { ...by('Blueberry'), fits: ['Holiday shirt', 'Dungarees', 'Striped tee'], days: [[['play', 'Guitar', 14.4], ['action', 'Sit', 8]], [['play', 'Headphones', 16], ['action', 'Sit', 8]]] },
  { ...by('Cocoa'), fits: ['Hoodie', 'Pyjamas', 'Scarf'], days: [[['eat', 'Hot chocolate', 6.4], ['life', 'Stargaze', 12], ['action', 'Sit', 6]], [['play', 'Headphones', 9.6], ['eat', 'Hot chocolate', 6.4], ['action', 'Sit', 8]]] },
];
const about = late => late ? NIGHT : FOLK;
// What people wear when it rains or snows, and what some of them do then instead. Nobody lies down on wet grass, and there are no stars to look at.
const WET = ['Raincoat', 'Trench coat', 'Hoodie', '+Denim jacket+Black jeans+Red wellies', '+Raincoat+Jeans+Red wellies', 'Puffer', '+Hoodie+Jeans+Red wellies'], COLD = ['Snow day', '+Bobble hat+Hoodie+Black joggers+Brown boots', '+Trench coat+Brown cords+Brown boots', '+Bobble hat+Puffer vest+Jeans+Brown boots', '+Jumper and scarf+Black jeans+Red wellies', '+Hoodie+Brown cords+Brown boots', '+Bobble hat+Denim jacket+Black jeans+Brown boots'];
const INSTEAD = { rain: { Cocoa: [['action', 'Sit', 8], ['action', 'Look around', 5.2]], Watermelon: [['life', 'Fish', 24], ['action', 'Sit', 8]], Tabby: [['action', 'Sit', 12], ['action', 'Look around', 5.2]], Pickle: [['life', 'Dance', 9.6], ['action', 'Look around', 5.2]], Miso: [['action', 'Look around', 10.4], ['action', 'Sit', 6]], Blueberry: [['life', 'Splash', 6.4], ['action', 'Look around', 5.2], ['action', 'Sit', 6]] }, snow: { Tabby: [['life', 'Belly up', 20], ['action', 'Sit', 12]] } };
const dull = s => grey() && s.name === 'Stargaze' ? { ...s, name: 'Sip coffee' } : s, inside_ = f => !!f.clip;
// Umbrellas, for everybody who has nothing over them. Frogs like the rain.
const BROLLIES = [BLUE, YEL, MINT, LILAC, CORAL, '#8ccf80', PINK], dry = f => inside_(f) || ['Biscuit', 'Olive', 'Siamese'].includes(f.cat) || f.cat === 'Pickle' && f.place === 'Arcade';
// Held over a cat that is at 0, 0. It is drawn first, so the cat is in front of the stick.
function umbrella(sh, c, t = 0) {
  const a = Math.sin(t * 1.7) * 1.2; put(sh, 60, -66, 1, () => { sh.line([[4, 14], [0, -40], [-36, -232]], { w: 3 }); sh.line([[4, 14], [0, -40], [-36, -232]], { w: 1.5, col: WOOD });
    const X = -38, P = [[X - 132, -166, 1], [X - 104, -216], [X - 52, -248], [X, -258], [X + 52, -248], [X + 104, -216], [X + 132, -166, 1], [X + 88, -178], [X + 44, -164, 1], [X, -178], [X - 44, -164, 1], [X - 88, -178]]; sh.fill(P, c);
    sh.inside(P, () => { [[-90, -44], [0, 44], [88, 134]].forEach(([l, r], i) => sh.fill([[X, -262, 1], [X + l - 2, -160, 1], [X + r, -160, 1]], '#ffffff' + (i === 1 ? '55' : '33'))); }); sh.line(P, { closed: true }); [-44, 44].forEach(d => sh.line([[X, -258], [X + d * .8, -214], [X + d, -164]], { w: .7 })); sh.line([[X, -258], [X, -272]], { w: 1.8 }); }, a);
}
// Everyone has a few outfits and a few ways to spend a day, and each day it is the next one of each. The lists are of different lengths, so it is a long time before a whole day comes round again.
const today = (f, day, w = 'sun', mine = 'None') => {
  const i = Math.max(FOLK.indexOf(f), NIGHT.indexOf(f)), out = { fit: nth(f.fits, day + i), does: nth(f.days, day + i) }, l = !inside_(f) && (w === 'rain' ? WET : w === 'snow' ? COLD : null); if (!l) return out;
  const n = (day + i) % l.length, own = INSTEAD[w][f.cat]; out.fit = w === 'rain' && f.cat === 'Pickle' && !alike('Frog', mine) ? 'Frog' : [...l.slice(n), ...l.slice(0, n)].find(x => !alike(x, mine)); if (own) out.does = own; return out;
};
// The cloth of the hammock hangs in front of whoever is in it.
function hammock(sh) {
  [[116, -186], [258, -186]].forEach(([x, y], i) => { const d = i ? -1 : 1; [0, 1, 2].forEach(q => sh.line([[x - d * 4, y - 6], [x + d * 16, -146 + q * 12]], { w: .7 })); });
  const P = [[126, -156, 1], [142, -126], [186, -112], [230, -126], [246, -156, 1], [240, -110], [212, -84], [186, -80], [160, -84], [132, -110]]; sh.fill(P, YEL); sh.inside(P, () => [138, 162, 186, 210, 234].forEach(x => sh.fill([[x - 6, -170, 1], [x + 6, -170, 1], [186 + (x - 186) * .72 + 5, -70, 1], [186 + (x - 186) * .72 - 5, -70, 1]], CORAL))); sh.line(P, { closed: true });
}
// A shooting star over the picnic lawn, just when the two on the blanket point at it. t is how far they are into looking up.
function comet(sh, name, _, t) {
  const k = name === 'Stargaze' ? span(t % 12, 7.1, 8.3) : 0; if (k <= 0 || k >= 1) return; const x = lerp(112, -96, k), y = lerp(-316, -262, k), a = Math.min(1, k * 6, (1 - k) * 4);
  sh.add(`<g opacity="${f1(a)}">`); [[74, 7], [50, 4.5], [26, 2.5]].forEach(([l, w], i) => sh.fill([[x, y - w, 1], [x + l, y - l * .26 - .5, 1], [x + l, y - l * .26 + .5, 1], [x, y + w, 1]], '#fff3b0' + ['55', '99', 'ff'][i])); sh.fill(star(x, y, 13), '#fff3b0'); sh.add('</g>');
}
// The light beside the one that fishes at night.
function lantern(sh, name, t) {
  const x = -138, y = 12; haze(sh, x, y - 24, 62 + 2 * Math.sin(t * 7)); sh.blob(x, y + 1, 50, 8, GLOW + '40'); sh.line([[x - 11, y - 42], [x - 9, y - 58], [x + 9, y - 58], [x + 11, y - 42]], { w: .9 });
  sh.shape(box(x - 13, y - 40, x + 13, y - 6), '#fff3b8', { w: .9 }); sh.fill([[x - 5, y - 8, 1], [x - 6, y - 18], [x + Math.sin(t * 9) * 2, y - 31], [x + 6, y - 18], [x + 5, y - 8, 1]], '#ff9a3c'); sh.shape(box(x - 17, y - 46, x + 17, y - 38), RED, { w: .9 }); sh.shape(box(x - 17, y - 8, x + 17, y), RED, { w: .9 });
}
// The cart with the grill on it. The one who sells from it stands behind.
function cart(sh, name, t) {
  put(sh, -172, 0, .84, () => {
    sh.blob(0, 2, 92, 7, '#00000016'); sh.shape(box(-90, -200, -84, -60), DWOOD, { w: .8 }); sh.line([[-87, -196], [-108, -190]], { w: 1.2 }); sh.line([[-108, -190], [-108, -180]], { w: .7 }); sh.shape([[-118, -180], [-98, -180], [-90, -164], [-98, -146], [-118, -146], [-126, -164]], RED); sh.line([[-108, -146], [-108, -134]], { w: .9, col: YEL }); fishy(sh, -108, -163, .4, YEL);
    sh.shape(box(-82, -92, 82, -26), '#f4f0e6'); each(5, i => sh.fill([[-82 + i * 34, -92, 1], [-65 + i * 34, -92, 1], [-65 + i * 34, -26, 1], [-82 + i * 34, -26, 1]], RED)); sh.line(box(-82, -92, 82, -26), { closed: true }); sh.oval(0, -58, 27, 25, CREAM); put(sh, 0, -56, .62, () => stick3(sh), 35);
    sh.shape(box(-92, -104, 92, -90), WOOD); sh.shape([[-66, -118, 1], [40, -118, 1], [34, -103, 1], [-60, -103, 1]], '#4a4a55'); const glow = .5 + .5 * Math.sin(t * 5); sh.fill([[-60, -116, 1], [34, -116, 1], [32, -111, 1], [-58, -111, 1]], glow > .5 ? '#ff8a3c' : '#f0703a');
    [-44, -20, 4].forEach(x => put(sh, x, -124, .6, () => stick3(sh), 90)); sh.shape([[54, -122, 1], [80, -122, 1], [77, -103, 1], [57, -103, 1]], BLUE, { w: .8 }); [60, 67, 74].forEach((x, i) => put(sh, x, -128, .5, () => stick3(sh), (i - 1) * 12));
    [-48, 50].forEach(x => { sh.oval(x, -16, 17, 17, DWOOD); sh.oval(x, -16, 5, 5, CREAM, { w: .7 }); [0, 1.05, 2.1].forEach(a => sh.line([[x - Math.cos(a) * 15, -16 - Math.sin(a) * 15], [x + Math.cos(a) * 15, -16 + Math.sin(a) * 15]], { w: .5 })); });
    [0, 1, 2].forEach(i => { const k = (t * .4 + i / 3) % 1; sh.add(`<g opacity="${f1(Math.min(.8, k * 4, (1 - k) * 1.6))}">`); sh.blob(-40 + i * 24 + Math.sin(k * 6 + i) * 7, -130 - k * 74, 8 + k * 9, 7 + k * 8, '#ffffffcc'); sh.add('</g>'); });
  });
}
const stick3 = sh => { sh.line([[0, 34], [0, -36]], { w: 1.8, col: '#d9a566' }); [0, 1, 2].forEach(i => sh.shape([[-10, 8 - i * 17], [-6, 0 - i * 17], [7, -1 - i * 17], [11, 8 - i * 17], [5, 15 - i * 17], [-7, 14 - i * 17]], i % 2 ? '#c9793f' : '#a85a2c', { w: .8 })); };
function bakes(sh, name) { sh.shape(box(128, -112, 256, -94), WOOD, { w: .8 }); croissant(sh, 150, -118, .72); if (name !== 'Knead') put(sh, 192, -112, .62, () => slab(sh, 0, 0, '#ffd9a0', PINK)); loaf(sh, 232, -112, .62); sh.line(box(128, -198, 256, -94), { closed: true, w: 1.1 }); }
// Cats on their way somewhere: along the far side of the pavement, along the near side, and Soot on the road. They go one way, are gone for a bit, and come back the other way.
// Whoever walks past is somebody else each time.
const START = -1580, END = 3240, WALKERS = [{ y: -22, k: .58, v: 72, gap: 9, off: 14, late: true }, { y: 46, k: .72, v: 96, gap: 16, off: 47, front: true, late: true }];
const PASSERS = ['Plum', 'Odd socks', 'Bubblegum', 'Galaxy', 'Grape', 'Confetti'], WEAR = ['Hoodie', 'Raincoat', 'Striped tee', 'Holiday shirt', 'Puffer', 'Denim jacket', 'Summer dress', 'None', 'Frog', 'Scarf', 'Bee'];
// On the road it is Soot on a skateboard and Marmalade on a bicycle by turns, there and back each.
const RIDERS = [{ cat: 'Soot', fit: 'Green cap', kind: 'play', name: 'Skateboard' }, { cat: 'Marmalade', fit: 'Striped tee', kind: 'life', name: 'Cycle' }];
const SKATER = { k: .62, y: 94, v: 165, gap: 12, off: 5, turn: 470, down: 400 };   // the road comes up from the bottom at the corner, so that is where Soot comes from
// How far along its way something is: how far, which way, and the number of the trip. Nothing when it is not about.
const trip = (t, long, v, gap, off) => { const T = long / v + gap, n = Math.floor((t + off) / T), d = ((t + off) - n * T) * v; return d > long ? null : { d: n % 2 ? long - d : d, back: n % 2 === 1, n }; };
// Nobody has the same hat or top on as your cat, so it is always easy to spot.
const unlike = (fit, mine) => alike(fit, mine) ? 'None' : fit;
// The clocks of the ones on their way somewhere can be behind, because they stop for somebody. clocks has one for each of the two walkers and one for Soot.
const nth = (l, i) => l[((i % l.length) + l.length) % l.length];
function movers(t, me, late, mine, clocks, day = 0, w_ = 'sun') {
  const out = [], half = (l, i) => l.filter((_, j) => j % 2 === i), pool = i => half(PASSERS, i).filter(c => c !== me), wear = i => half(w_ === 'rain' ? WET : w_ === 'snow' ? COLD : WEAR, i).filter(f => !alike(f, mine));   // each walker has half of the cats and half of the clothes, so the two never look the same
  WALKERS.forEach((w, i) => { if (late && !w.late) return; const T = clocks ? clocks[i] : t, p = trip(T, END - START, w.v, w.gap, w.off); if (p) out.push({ id: 'walker' + i, x: START + p.d, y: w.y, k: w.k, back: p.back, front: !!w.front, cat: nth(pool(i), p.n + day), fit: nth(wear(i), p.n + Math.floor(p.n / 3) + day * 2), brolly: w_ === 'rain' ? nth(BROLLIES, p.n * 2 + i * 3) : null, kind: 'action', name: 'Walk', t: T * w.v / (123 * w.k) }); });
  const p = late ? null : trip(clocks ? clocks[2] : t, END - SKATER.turn + SKATER.down, SKATER.v, SKATER.gap, SKATER.off);
  if (p) { const R = nth(RIDERS, Math.floor(p.n / 2) + day), low = Math.max(0, SKATER.down - p.d) / SKATER.down; out.push({ id: 'skater', x: SKATER.turn - 72 * low + Math.max(0, p.d - SKATER.down), y: SKATER.y + 390 * low, k: SKATER.k, back: p.back, front: true, cat: me === R.cat ? 'Popsicle' : R.cat, fit: unlike(w_ === 'rain' ? 'Raincoat' : w_ === 'snow' ? 'Scarf' : R.fit, mine), kind: R.kind, name: R.name, t }); }
  return out;
}
// ---------- your cat and another one ----------
// What happens when yours goes over to somebody. mine is where it goes and what it does there, theirs is what the other does meanwhile, each with its seconds. A number after that starts it part of the way in.
// at: where the other one moves over to. says: who shows what in a bubble, from when to when, and where the bubble is, counted from that cat's feet.
// For somebody walking past, gap is how far away yours stops, and five is where the paws touch, counted from the other one: how far towards yours, and how high.
const FIVE = { mine: [['life', 'Talk', 2], ['life', 'Listen', 2], ['life', 'High five', 2]], theirs: [['life', 'Listen', 2], ['life', 'Talk', 2], ['life', 'High five', 2]] };
const MEET = {
  Waffle: { mine: { at: [96, 8, .72] }, says: [['mine', 'sun', .4, 2.2, [-70, -204]], ['theirs', 'heart', 5.6, 7.6, [0, -168]]], does: [['life', 'Wave', 2.4], ['life', 'Talk', 2], ['life', 'Listen', 2], ['life', 'Laugh', 2]], theirs: [['face', 'Happy', 2.4], ['life', 'Relax', 4, 6], ['face', 'Happy', 2]] },
  Miso: { mine: { at: [-20, 8, .72] }, says: [['theirs', 'photo', .3, 2.2, [-8, -178]], ['mine', 'heart', 8.6, 10.2, [66, -206]]], does: [['life', 'Wave', 2.4], ['face', 'Happy', 6], ['life', 'Laugh', 2]], theirs: [['life', 'Wave', 2.4], ['play', 'Film camera', 6], ['life', 'Laugh', 2]] },
  Biscuit: { mine: { at: [-130, 18, .58] }, says: [['theirs', 'onigiri', .3, 2.2, [0, -170]], ['mine', 'heart', 8.9, 10.8, [0, -178]]], does: [['face', 'Happy', 2.4], ['eat', 'Onigiri', 6.4], ['face', 'Happy', 2.2]], theirs: [['face', 'Happy', 2.4], ['eat', 'Onigiri', 6.4], ['face', 'Happy', 2.2]], also: { Olive: [['face', 'Happy', 2.4], ['eat', 'Onigiri', 6.4], ['face', 'Happy', 2.2]] } },
  Olive: { mine: { at: [-130, 18, .58] }, says: [['theirs', 'cake', .3, 2.2, [0, -170]], ['mine', 'heart', 8.9, 10.8, [0, -178]]], does: [['face', 'Happy', 2.4], ['eat', 'Strawberry shortcake', 6.4], ['face', 'Happy', 2.2]], theirs: [['face', 'Happy', 2.4], ['eat', 'Strawberry shortcake', 6.4], ['face', 'Happy', 2.2]], also: { Biscuit: [['face', 'Happy', 2.4], ['eat', 'Strawberry shortcake', 6.4], ['face', 'Happy', 2.2]] } },
  Pickle: { mine: { at: [92, 12, .66] }, says: [['theirs', 'note', .3, 2.2, [0, -170]], ['mine', 'note', 8.4, 10, [-70, -188]]], does: [['life', 'Wave', 2.4], ['life', 'Dance', 8]], theirs: [['life', 'Wave', 2.4], ['life', 'Dance', 8]] },
  Ragdoll: { mine: { at: [106, -74, .6], chair: true }, at: [212, -74, .62], says: [['theirs', 'book', .3, 2.2, [-6, -196]], ['mine', 'heart', 9.8, 11.6, [-40, -186]]],
    does: [['life', 'Wave', 2.4], ['life', 'Read', 7], ['life', 'Relax', 2.4]], theirs: [['life', 'Wave', 2.4], ['life', 'Read', 7, .6], ['life', 'Relax', 2.4]] },
  Tabby: { mine: { at: [42, 16, .62] }, says: [['mine', 'sun', .4, 2.2, [-76, -178]], ['theirs', 'heart', 9.6, 11.6, [30, -140]]],
    does: [['life', 'Wave', 2.4], ['life', 'Belly up', 10]], theirs: [['face', 'Happy', 2.4], ['life', 'Belly up', 10]] },
  Calico: { mine: { at: [50, 6, .76] }, says: [['mine', 'fish', .2, 1.6, [-70, -214]], ['theirs', 'heart', 5, 7, [0, -152]]],
    does: [['life', 'Listen', 1.6], ['life', 'Take', 2.6], ['eat', 'Croissant', 6.3]], theirs: [['stand', '', 1.6], ['face', 'Happy', 2.6], ['stand', '', 6.3]] },
  Siamese: { mine: { at: [-58, -44, .7], chair: true }, says: [['theirs', 'fish', 2.8, 4.6, [0, -186]], ['mine', 'heart', 8.4, 10.2, [66, -204]]],
    does: [['life', 'Wave', 2.4], ['life', 'Sip coffee', 5.6], ['life', 'Relax', 2.4]], theirs: [['life', 'Wave', 2.4], ['life', 'Sip coffee', 5.6, .2], ['life', 'Relax', 2.4]] },
  Tuxedo: { mine: { at: [26, 6, .76] }, says: [['mine', 'fish', .4, 2.2, [-70, -214]], ['theirs', 'heart', 2.7, 4.6, [72, -84]]],
    does: [['life', 'Wave', 2.4], ['life', 'Wave', 2.4]], theirs: [['life', 'Wave', 2.4], ['life', 'Wave', 2.4]] },
  Blueberry: { mine: { at: [-40, 8, .74] }, says: [['theirs', 'note', .3, 2.2, [-4, -186]], ['mine', 'note', 8.4, 10, [72, -212]]],
    does: [['life', 'Wave', 2.4], ['life', 'Dance', 8]], theirs: [['life', 'Wave', 2.4], ['play', 'Headphones', 8]] },
  Watermelon: { mine: { at: [-88, 10, .6] }, says: [['mine', 'fish', .3, 1.9, [74, -166]], ['theirs', 'fish', 6.2, 7.8, [-10, -150]]], does: [['life', 'Fish', 8], ['life', 'Laugh', 2]], theirs: [['life', 'Fish', 8, 0], ['life', 'Laugh', 2]] },
  Sorbet: { mine: { at: [-22, 8, .74] }, says: [['mine', 'skewer', .2, 1.7, [66, -212]], ['theirs', 'heart', 5, 7, [6, -186]]], does: [['life', 'Listen', 1.8], ['life', 'Take', 2.6], ['life', 'Eat a skewer', 6]], theirs: [['life', 'Grill', 4.4], ['life', 'Wave', 2.4], ['life', 'Grill', 3.6]] },
  Cocoa: { mine: { at: [96, 10, .66] }, says: [['theirs', 'mug', .3, 2.2, [0, -172]], ['mine', 'heart', 8.9, 10.8, [-70, -188]]], does: [['face', 'Happy', 2.4], ['eat', 'Hot chocolate', 6.4], ['face', 'Happy', 2.2]], theirs: [['face', 'Happy', 2.4], ['eat', 'Hot chocolate', 6.4], ['face', 'Happy', 2.2]] },
  walker0: { mine: { at: [0, 8, .74] }, gap: 182, five: [82, -84], does: FIVE.mine, theirs: FIVE.theirs, says: [['mine', 'fish', .3, 2, [0, -214]], ['theirs', 'heart', 2.3, 4, [0, -190]]] },
  walker1: { mine: { at: [0, 16, .76] }, gap: 198, five: [95, -60], does: FIVE.mine, theirs: FIVE.theirs, says: [['mine', 'yarn', .3, 2, [0, -220]], ['theirs', 'star', 2.3, 4, [0, -222]]] },
  // A friend who has come to your house, and sits in the armchair on the left.
  guest: { mine: { at: [14, 4, .84] }, says: [['mine', 'fish', .3, 2.1, [70, -226]], ['theirs', 'mug', 2.5, 4.3, [0, -190]], ['mine', 'heart', 6.6, 8.3, [70, -226]]], does: [['life', 'Wave', 2.4], ['life', 'Listen', 2], ['life', 'Talk', 2], ['life', 'Laugh', 2]], theirs: [['life', 'Wave', 2.4], ['life', 'Sip coffee', 4], ['face', 'Happy', 2]] },
  skater: { mine: { at: [0, 8, .76] }, does: [['life', 'Wave', 2.4]], theirs: [['play', 'Skateboard', 2.4]], says: [['mine', 'star', .4, 2.1, [0, -220]]] },
};
// What is different at night. left: the other one is on the left of yours. also: what somebody else there does, and where it moves to so that yours can get past.
const MEET2 = {
  Waffle: { mine: { at: [66, 8, .72] }, says: [['mine', 'moon', .3, 2.1, [-70, -204]]], does: [['life', 'Stargaze', 2.4], ['life', 'Doze', 9.6]], theirs: [['life', 'Doze', 12]] },
  ...Object.fromEntries(['Biscuit', 'Olive'].map(who => [who, { mine: { at: [-130, 18, .58] }, says: [['theirs', 'star', .3, 2.2, [0, -170]], ['mine', 'heart', 8.9, 10.8, [0, -178]]], does: [['face', 'Happy', 2.4], ['life', 'Stargaze', 8.4, 3.6]], theirs: [['face', 'Happy', 2.4], ['life', 'Stargaze', 8.4, 3.6]], also: { [who === 'Olive' ? 'Biscuit' : 'Olive']: [['face', 'Happy', 2.4], ['life', 'Stargaze', 8.4, 3.6]] } }])),
  Pickle: { mine: { at: [88, 8, .74] }, left: true, says: [['theirs', 'skewer', .3, 2.1, [0, -178]], ['mine', 'heart', 4.6, 6.2, [66, -212]]], does: [['life', 'Wave', 2.4], ['life', 'Listen', 2], ['life', 'Laugh', 2]], theirs: [['life', 'Wave', 2.4], ['life', 'Talk', 2], ['life', 'Laugh', 2]] },
  Sorbet: { ...MEET.Sorbet, also: { Pickle: [['action', 'Walk', 1.2], ['life', 'Eat a skewer', 6], ['action', 'Look around', 2], ['action', 'Walk', 1.2]] }, aside: { Pickle: [92, -42, .56] } },
};
const met = (who, late) => late && MEET2[who] || MEET[who];
const CHAT = { long: 6.4, does: [[['life', 'Talk', 2.1], ['life', 'Listen', 2.1], ['life', 'Laugh', 2.2]], [['life', 'Listen', 2.1], ['life', 'Talk', 2.1], ['life', 'Laugh', 2.2]]], says: [['fish', .3, 2], ['mug', 2.4, 4.1]] };
const long = l => l.reduce((a, d) => a + d[2], 0);
const now = (does, t) => { let k = 0, q = Math.max(0, t); while (k < does.length - 1 && q >= does[k][2]) q -= does[k++][2]; const [kind, name, , from] = does[k]; return { kind, name, t: q + (from || 0) }; };
const ICON = {
  book: sh => { sh.shape([[-24, -13, 1], [-3, -8, 1], [3, -8, 1], [24, -13, 1], [23, 14, 1], [3, 19, 1], [-3, 19, 1], [-23, 14, 1]], '#6f5cc0', { w: .8 }); sh.line([[0, -8], [0, 19]], { w: .7 }); },
  moon: sh => sh.shape([[6, -24, 1], [-14, -18], [-22, 2], [-12, 20], [8, 23], [23, 11, 1], [6, 10], [-3, -4]], YEL, { w: .9 }),
  sun: sh => { each(8, i => { const a = i / 8 * TAU; sh.line([[Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a) * 25, Math.sin(a) * 25]], { w: 1.1 }); }); sh.oval(0, 0, 13, 13, YEL); },
  note: sh => { sh.line([[-8, 14], [-8, -16], [14, -20], [14, 9]], { w: 1.6 }); sh.oval(-14, 15, 8, 6, '#17171a'); sh.oval(8, 10, 8, 6, '#17171a'); },
  photo: sh => { sh.shape(box(-22, -13, 22, 17), DARK, { w: .8 }); sh.shape(box(-9, -20, 9, -12), DARK, { w: .8 }); sh.oval(0, 2, 11, 11, SKY, { w: .9 }); sh.dot(16, -7, 2.6, YEL); }, onigiri: sh => put(sh, 0, 19, .42, () => Food.draw(sh, 'Onigiri')), cake: sh => put(sh, 0, 19, .42, () => Food.draw(sh, 'Strawberry shortcake')),
  letter: sh => { sh.shape(box(-25, -16, 25, 18), CREAM, { w: .9 }); sh.line([[-24, -15], [0, 6], [24, -15]], { w: .9 }); sh.fill(heart(0, 4, 9), ROSE); },
  mug: sh => mug(sh, 0, 12, ROSE, 1.2), skewer: sh => put(sh, 0, 2, .72, () => stick3(sh), 40),
};
// A bubble with a picture in it. It pops up, and a point at the bottom shows whose it is.
function bubble(sh, x, y, icon, t, from, to, draw, own) {
  const k = ease(span(t, from, from + .18)) * (1 - ease(span(t, to - .16, to))) * (1 + .12 * Math.sin(span(t, from, from + .4) * Math.PI)); if (k < .05) return;
  put(sh, x, y, k, () => { sh.shape([[-9, 18, 1], [10, 18, 1], [1, 38, 1]], '#fff', { w: .9 }); sh.oval(0, 0, 34, 27, '#fff'); sh.fill([[-7, 15, 1], [8, 15, 1], [5, 27, 1], [-3, 27, 1]], '#fff'); if (own) own(sh); else if (ICON[icon]) put(sh, 0, 0, .78, () => ICON[icon](sh)); else sh.add(draw({ kind: 'bit', name: icon, at: [0, 0, .74] })); });
}
const says = (sh, m, who, at, t, draw) => m.says.filter(s => s[0] === who).forEach(([, icon, from, to, [dx, dy]]) => bubble(sh, at[0] + dx, at[1] + dy, grey() && (icon === 'sun' || icon === 'moon') ? 'mug' : icon, t, from, to, draw));
// Where the paws touch, from yours (which looks right) and from the other one.
const touch = (m, w) => { const [dx, y] = m.five, [, my, mk] = m.mine.at; return { mine: [(m.gap - dx) / mk, (y - my) / mk, 1], theirs: [dx / w.k, (y - w.y) / w.k] }; };
// How your cat says hello can be picked. Whoever it says hello to does the same. This gives the two halves of it, or nothing when it is a wave.
// a and b are where the two stand. When their paws can reach each other they meet in between; when not, each is held out towards the other.
const HELLOS = ['Wave', 'Finger guns', 'Fist bump'], other = hi => hi !== 'Wave' && HELLOS.includes(hi);
function bump(a, b) {
  const s = b[0] < a[0] ? -1 : 1, A = [a[0] + s * 82 * a[2], a[1] - 84 * a[2]], C = [b[0] - s * 82 * b[2], b[1] - 84 * b[2]], dx = (C[0] - A[0]) * s, dy = C[1] - A[1], d = Math.hypot(dx, dy), K = a[2] + b[2], half = (S, w, k, H, ok) => [w * (H[0] - (S[0] - w * 82 * k)) / k, (H[1] - (S[1] + 84 * k)) / k, ok];
  if (dx > 34 * K && Math.abs(dy) < dx * 1.6 && d < 71 * K + 6) { const u = [(C[0] - A[0]) / d, dy / d], one = (S, w, k, q) => { const r = Math.min(58 * k, d * k / K - 13 * k); return half(S, w, k, [S[0] + u[0] * q * r, S[1] + u[1] * q * r], 1); }; return [one(A, s, a[2], 1), one(C, -s, b[2], -1)]; }
  // Too close for a straight arm: the fists go up between the two heads, as long as they are about as high as each other.
  if (dx <= 34 * K && dx > -40 * K && Math.abs(dy) < 60 * K) { const P = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2 - 8 * K], one = (S, w, k) => half(S, w, k, [P[0] - w * 13 * k, P[1]], 1); return [one(A, s, a[2]), one(C, -s, b[2])]; }
  const one = (S, w, k, up) => { const q = Math.max(-.6, Math.min(.6, up)); return half(S, w, k, [S[0] + w * Math.cos(q) * 57 * k, S[1] + Math.sin(q) * 57 * k], 0); }, up = Math.atan2(dy, Math.max(20, Math.abs(dx))); return [one(A, s, a[2], up), one(C, -s, b[2], -up)];
}
// One half of saying hello, for a cat at a that says it to one at b. t is counted from the start of it.
const greets = (hi, a, b, t) => ({ kind: 'life', name: hi, t, to: hi === 'Fist bump' ? bump(a, b)[0] : null, flip: b[0] < a[0] });
// The ones to the right of yours turn round to face it.
const MIRROR = new Set(['Cocoa', 'Pickle', 'Ragdoll', 'Tabby', 'Tuxedo']), LEFT = new Set(['guest', 'Miso', 'Siamese', 'Blueberry', 'Watermelon', 'Sorbet']), TURNS = new Set(['Wave', 'Laugh', 'Listen', 'Take']);   // and these are on the left of it
// Your cat's half. It is drawn round its own feet, so the bubble is made as big as it would be on the street. side is -1 when the other one is on its left.
function meet(sh, o, draw) {
  air = o.weather || 'sun';
  const m = met(o.name, o.late), k = m.mine.at[2], w = /^walker/.test(o.name) ? WALKERS[+o.name[6]] : null, s = dull(now(m.does, o.t || 0));
  if (s.name === 'Take') { const [x, y] = o.name === 'Sorbet' ? [-108, -104] : [142, -94]; s.to = [Math.abs(x - m.mine.at[0]) / k, (y - m.mine.at[1]) / k]; if (o.name === 'Sorbet') s.item = 'skewer'; } if (s.name === 'High five') s.to = touch(m, w).mine;
  const f = !w && about(o.late).find(f => f.cat === o.name), it = o.name === 'guest' ? o.seat || [-168, -88, .72] : w ? [m.mine.at[0] + (o.side < 0 ? -1 : 1) * m.gap, w.y, w.k] : f ? m.at || f.at : [m.mine.at[0] + (o.side < 0 ? -200 : 200), 94, .62];
  if (other(o.hello) && (s.name === 'Wave' || s.name === 'High five')) sh.add(draw({ cat: o.cat, fit: o.fit, chair: !!m.mine.chair, still: o.still, ...greets(o.hello, m.mine.at, it, s.name === 'Wave' ? s.t : s.t * 1.2) }));
  else sh.add(draw({ ...s, sit: true, cat: o.cat, fit: o.fit, chair: !!m.mine.chair, still: o.still, flip: s.kind === 'life' && (o.side < 0 || (m.left || LEFT.has(o.name)) && TURNS.has(s.name)) }));
  put(sh, 0, 0, 1 / k, () => says(sh, m, 'mine', [0, 0], o.t || 0, draw));
}
// The other cats at one place, at the time t. front picks the ones nearer than your cat. me is your cat, so you never meet yourself, and mine is what it has on. greet is the one that was just greeted.
// What somebody does while your cat is visiting: it is with them, or with the one they share a blanket with.
const with_ = (meet, cat, late) => { const m = meet && met(meet.who, late); return !m ? null : meet.who === cat ? m : m.also && m.also[cat] ? { theirs: m.also[cat], says: [], at: m.aside && m.aside[cat], slow: 1.2 } : null; };
// Somebody who has a reminder for you holds one up until it is done.
const envelope = (sh, [x, y, k], t, draw) => bubble(sh, x, y - 262 * k - 26 + Math.sin(t * 2.6) * 4, 'letter', 1, 0, 9, draw);
// A friend in your house. o.who is who it is and o.seat where it sits.
const CALLS = [[['life', 'Relax', 12], ['life', 'Sip coffee', 11.2]], [['life', 'Read', 21], ['life', 'Relax', 12]], [['eat', 'Cinnamon roll', 6.4], ['life', 'Relax', 12], ['life', 'Read', 14]], [['play', 'Game console', 18], ['life', 'Relax', 12]]];
function guest(sh, o, draw) {
  air = 'sun';   const f = FOLK.find(f => f.cat === o.who); if (!f) return; const day = o.day || 0, does = nth(CALLS, day + FOLK.indexOf(f)), m = o.meet && o.meet.who === 'guest' ? MEET.guest : null, all = long(does); let q = (o.t || 0) % all, k = 0; while (q >= does[k][2]) q -= does[k++][2];
  const g = m && other(o.hello) && now(m.does, o.meet.t), s = g && g.name === 'Wave' ? greets(o.hello, o.seat, m.mine.at, g.t) : m ? now(m.theirs, o.meet.t) : o.wait && o.wait.who === 'guest' ? { kind: 'face', name: 'Happy', t: o.wait.t } : { kind: does[k][0], name: does[k][1], t: q };
  sh.add(draw({ ...s, sit: true, chair: true, cat: resident(f.cat, o.me), fit: unlike(nth(f.fits, day), o.mine), at: o.seat, still: o.still })); if (m) says(sh, m, 'theirs', o.seat, o.meet.t, draw); else if (o.note) envelope(sh, o.seat, o.t || 0, draw);
}
function regulars(sh, o, draw) {
  air = o.weather || 'sun'; const X = PLACES[o.name], t = o.t || 0, near = !!o.front;
  about(o.late).filter(f => f.place === o.name && !!f.front === near && f.cat !== o.away).forEach((f, i) => {
    const D = today(f, o.day || 0, air, o.mine), all = long(D.does); let q = (t + (f.off ?? i * 7) + X * .013) % all, k = 0; while (q >= D.does[k][2]) q -= D.does[k++][2];
    const [kind, was] = D.does[k], { name } = dull({ name: was }), cat = resident(f.cat, o.me), who = { cat, fit: unlike(D.fit, o.mine), at: f.at, chair: !!f.chair, still: o.still, umbrella: air === 'rain' && !dry(f) ? nth(BROLLIES, i + FOLK.findIndex(q => q.cat === f.cat)) : null }, m = with_(o.meet, f.cat, o.late), T = m ? o.meet.t : 0, g = m && o.meet.who === f.cat && other(o.hello) && now(m.does, T), hey = g && g.name === 'Wave', all2 = m ? long(m.theirs) : 0;
    if (m && m.at) who.at = m.at.map((v, j) => lerp(f.at[j], v, ease(span(T, 0, m.slow || .45)) * (1 - ease(span(T, all2 - (m.slow || .45), all2)))));
    const low = f.chair || kind === 'eat' || ['Belly up', 'Loaf', 'Doze', 'Stargaze', 'Sit', 'Fish'].includes(name), seen = hey ? 'Happy' : m ? dull(now(m.theirs, T)).name : o.greet === f.cat ? 'Happy' : name, DOWN = ['Cocoa', 'Tabby', 'Biscuit', 'Olive', 'Pickle', 'Waffle'].includes(f.cat), spec = hey ? { ...who, low: DOWN && !f.chair, ...greets(o.hello, m.at || f.at, m.mine.at, g.t) } : m ? { ...who, ...dull(now(m.theirs, T)), ...(now(m.theirs, T).kind === 'face' ? { sit: !!f.chair || DOWN } : {}), aim: [-.8, .3], flip: now(m.theirs, T).name === 'Walk' ? T > 2 : MIRROR.has(f.cat) && !m.left && now(m.theirs, T).name !== 'Headphones' } : o.greet === f.cat ? { ...who, kind: 'face', name: 'Happy', sit: !!low, t } : { ...who, kind, name, t: q, aim: [Math.sin(t * .4) * .5, .1] };
    if (f.clip) { sh.inside(box(...f.clip), () => sh.add(draw(spec))); if (f.over) f.over(sh, seen, t, spec.t); else sh.line(box(...f.clip), { closed: true, w: 1.1 }); } else { sh.add(draw(spec)); if (f.over) f.over(sh, seen, t, spec.t); }
    if (m) { if (f.cat === 'Calico' && T > 1.9 && T < 3.05) { const q = ease(span(T, 2, 2.6)); croissant(sh, lerp(176, 150, q), lerp(-134, -86, q) - Math.sin(q * Math.PI) * 14, .7); } says(sh, m, 'theirs', who.at, T, draw); }
    else if (o.note === f.cat) envelope(sh, who.umbrella ? [f.at[0], f.at[1] - 70 * f.at[2], f.at[2]] : f.aside ? [f.at[0] + f.aside[0], f.at[1] + f.aside[1], f.at[2]] : f.at, t, draw);   // beside a high window, so that it is not behind the buttons
  });
}
// The ones on their way somewhere, who are between lo and hi on the whole street. X is what counts as the middle.
function passers(sh, o, draw, X, lo, hi) {
  air = o.weather || 'sun'; movers(o.t || 0, o.me, o.late, o.mine, o.clocks, o.day, air).filter(m => m.front === !!o.front && m.x > lo && m.x < hi).sort((a, b) => a.y - b.y).forEach(w => {
    const at = [w.x - X, w.y, w.k], base = { kind: w.kind, name: w.name, cat: w.cat, fit: w.fit, t: w.t, flip: w.back, still: o.still, umbrella: w.brolly, at }, who = o.meet && o.meet.who === w.id ? o.meet : null, i = +w.id.slice(-1), m = who ? MEET[w.id] : null;
    if (who && w.id !== 'skater') { const s = now(m.theirs, who.t); if (s.name === 'High five') s.to = touch(m, w).theirs; const g = other(o.hello) && s.name === 'High five' ? greets(o.hello, at, [at[0] - (who.side < 0 ? -1 : 1) * m.gap, m.mine.at[1], m.mine.at[2]], s.t * 1.2) : null; sh.add(draw({ ...base, ...s, flip: who.side > 0, ...g })); says(sh, m, 'theirs', at, who.t, draw); }
    else if (who) sh.add(draw({ ...base, wave: true }));
    else if (o.wait && o.wait.who === w.id) sh.add(draw({ ...base, ...(o.wait.t < 2.4 ? { kind: 'life', name: 'Wave' } : { kind: 'life', name: 'Listen' }), t: o.wait.t, flip: o.wait.side > 0 }));
    else if (o.chat && w.id !== 'skater') { sh.add(draw({ ...base, ...now(CHAT.does[i], o.chat.t), flip: i === 0 ? o.chat.side < 0 : o.chat.side > 0 })); const [icon, a, b] = CHAT.says[i]; bubble(sh, at[0], at[1] - 262 * w.k - 26, icon, o.chat.t, a, b, draw); }
    else sh.add(draw(base));
  });
}
function folk(sh, o, draw) { const X = PLACES[o.name]; regulars(sh, o, draw); passers(sh, o, draw, X, X - 420, X + 420); }
// Everyone on a long stretch of the street at once, from lo to hi, for when the phone is held sideways.
function crowd(sh, o, draw) {
  Object.entries(PLACES).forEach(([name, X]) => { if (X + 280 > o.lo && X - 280 < o.hi) group(sh, `translate(${X} 0)`, () => regulars(sh, { ...o, name }, draw)); });
  passers(sh, o, draw, 0, o.lo - 130, o.hi + 130);
}
// What can be tapped at each place, nearest first: x, y, width and height.
const SIGHTS = {
  Woods: { mushrooms: [-268, -20, 96, 62], log: [-14, -50, 180, 74], stream: [-172, -90, 160, 440], owl: [-290, -400, 160, 350], pines: [-20, -360, 170, 300] },
  'Picnic lawn': { picnic: [44, -66, 232, 104], blossom: [-300, -360, 190, 300], flags: [-110, -236, 240, 80] },
  Park: { pond: [-262, 12, 230, 84], bench: [58, -140, 202, 122], tree: [-290, -345, 200, 290], apples: [-50, -290, 170, 230] },
  Shops: { postbox: [-302, -150, 66, 156], packs: [-268, -470, 262, 424], bakery: [6, -450, 274, 404] },
  Arcade: { arcade: [-268, -576, 424, 530], sweets: [146, -160, 60, 134] },
  'Café': { table: [-196, -170, 180, 190], neighbours: [56, -460, 214, 414], cafe: [-268, -500, 300, 454] },
  'Chocolate shop': { fountain: [92, -210, 172, 200], chocolate: [-276, -590, 318, 544] },
  'Front yard': { door: [150, -316, 126, 280], letterbox: [-162, -168, 92, 168], bins: [30, -116, 120, 96], washing: [-262, -300, 232, 122] },
};
// Where your cat sits at the cafe.
const SEAT = [-58, -44, .7];
root.Town = { greets, other, HELLOS, kit: { win, drapes, blooms, croissant, loaf, fishy, table, seat, flags, basket, mushroom, bubble, drip, bonbon, PAINT, PASSERS, WEAR, nth, unlike, now, long, box }, outfits: (long, me, mine) => { const out = new Set([...FOLK, ...NIGHT].flatMap(f => f.fits.map(x => unlike(x, mine)))); for (const w of ['sun', 'rain', 'snow']) for (let day = 0; day < 7; day++) { for (const f of [...FOLK, ...NIGHT]) out.add(unlike(today(f, day, w, mine).fit, mine)); for (let t = 0; t < long; t += 3) movers(t, me, false, mine, null, day, w).forEach(x => out.add(x.fit)); } return [...out]; }, umbrella, today, PLACES, FOLK, NIGHT, met, called, resident, guest, SIGHTS, SEAT, movers, folk, crowd, meet, MEET, CHAT,
  // One place without any cats. The ground and the hills are always drawn all the way along, so that they meet exactly at the edges.
  street(sh, name, night, weather) {
    air = weather || 'sun'; const X = PLACES[name], x0 = -1820, x1 = 3520; lights = []; group(sh, `translate(${-X} 0)`, () => {
      sh.k = 0; backdrop(sh, x0, x1, night); sh.k = 2000; ground(sh, x0, x1);
      Object.entries(PLACES).forEach(([n, x], i) => { if (Math.abs(x - X) < 600) { sh.k = 5000 * (i + 1); at(sh, x, () => { if (air === 'rain' && PUDDLES[n]) puddle(sh, ...PUDDLES[n]); SCENE[n](sh, night); }); } });
      if (air === 'rain' && !night) sh.add(`<path d="M${x0} -960L${x1} -960L${x1} 360L${x0} 360Z" fill="#3b4c6b" opacity="0.14"/>`);
      if (night) { sh.add(`<path d="M${x0} -960L${x1} -960L${x1} 360L${x0} 360Z" fill="${NAVY}" opacity="0.5"/>`); lights.forEach(f => f()); }
    });
  },
  lists: () => ({ hellos: HELLOS, called: Object.fromEntries(FOLK.map(f => [f.cat, called(f.cat)])), street: { start: START, end: END, walkers: WALKERS.map(w => ({ ...w, late: !!w.late, front: !!w.front })), skater: SKATER, chat: CHAT.long }, meets: [...Object.entries(MEET), ...Object.entries(MEET2).map(e => [...e, true])].map(([who, m, late]) => ({ who, late: !!late, at: m.mine.at, chair: !!m.mine.chair, long: long(m.does), gap: m.gap || 0, says: m.says.filter(s => s[0] === 'mine').map(s => [s[2], s[3]]), low: who === 'Tabby' || m.does[1] && m.does[1][1] === 'Doze' ? m.does[0][2] : 0 })), places: Object.keys(PLACES), sights: SIGHTS, wet: Object.fromEntries(Object.entries(PUDDLES).map(([n, [x, y, w]]) => [n, { puddle: [x - w, y - 14, w * 2, 28] }])), white: { 'Front yard': { snowcat: [-124, -154, 100, 164] } }, seat: SEAT, west: PLACES.Woods - 280, folk: [false, true].flatMap(late => about(late).map(f => ({ place: f.place, cat: f.cat, at: f.at, clip: f.clip || [], late, front: !!f.front }))) }) };
})(typeof module !== 'undefined' ? module.exports : window);
