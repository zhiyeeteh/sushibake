// Sixteen things to eat and drink. Each stands on y=0, about 100 tall. Food.eat draws the cat having one.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker;
const Toys = root.Toys || require('./toys.js').Toys;
const { TAU, lerp, clamp, ease, span, rotAt, f1 } = Ink.kit, { keys, arcTo, drawCat, sit, seat, shadow, star, heart, puff } = M.kit, { put, rr } = Toys;
const RED = '#e2543a', ROSE = '#ef5160', PINK = '#f7a6c2', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', GREEN = '#4f9d62', MINT = '#8fd6bd', DARK = '#4b4a57', GOLD = '#eda94f', CRUST = '#c97b34', CHOC = '#7a4a2c';
const box = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
const each = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const outline = (sh, S, col, inner) => { sh.fill(S, col); if (inner) sh.inside(S, inner); sh.line(S, { closed: true }); };
const crisp = (sh, x, y, a = 0, k = 1) => put(sh, x, y, k, () => { sh.oval(0, 0, 17, 12, '#ffcf5c', { w: .8 }); sh.line([[-9, 1], [0, -5], [9, 1]], { w: .5, col: CRUST }); }, a);
const stick = (sh, x, y, a = 0, k = 1, left = 1) => put(sh, x, y, k, () => { sh.shape(rr(-4, -70 * left, 4, 0, 2), '#f3cf8e', { w: .7 }); if (left > .3) { sh.shape(rr(-5, -70 * left, 5, -22, 3), CHOC, { w: .7 }); } }, a);
const truffle = (sh, x, y, k = 1, i = 0) => put(sh, x, y, k, () => { sh.oval(0, 0, 15, 14, ['#5a3420', '#8a5734', '#f3dcc0'][i % 3], { w: .9 }); if (i % 3 === 1) [[-6, -6], [4, -8], [8, 1], [-2, 1], [-9, 3], [3, 7]].forEach(([a, b]) => sh.dot(a, b, 1.7, '#e9c08d')); else sh.line([[-11, -3], [-5, -9], [-3, 2], [3, -9], [5, 2], [11, -5]], { w: 1.2, col: i % 3 ? CHOC : PINK }); });
// A cup you can see into. left says how much is in it, from 1 to 0.
function cup(sh, S, y0, y1, left, col, extra) { sh.fill(S, '#eef8fc'); sh.inside(S, () => { const y = lerp(y1, y0, left); if (left > .02) sh.fill(box(-80, y, 80, 20), col); if (extra) extra(y); sh.fill([[-60, -140, 1], [-24, -140, 1], [-24, 20, 1], [-60, 20, 1]], '#ffffff33'); }); sh.line(S, { closed: true }); }
const straw = (sh, x0, y0, x1, y1, c) => { sh.line([[x0, y0], [x1, y1]], { w: 4.4, pen: { taper: 0 } }); sh.line([[x0, y0], [x1, y1]], { w: 2, col: c, pen: { taper: 0 } }); };
function carton(sh, c, d, draw, left) { straw(sh, 14, -92, 24, -128, YEL); sh.shape([[-34, -78, 1], [-20, -104, 1], [20, -104, 1], [34, -78, 1]], d); sh.shape(box(-22, -114, 22, -102), c); const S = box(-34, -80, 34, 0); outline(sh, S, c, () => { sh.fill(box(-40, -24, 40, 4), d); draw(); }); }

// A croissant: a rolled-up strip of dough bent into a crescent. It is fat in the middle and thin at the ends, and each turn of the roll lies over the next one out.
const ROLL = (() => {
  const mid = u => [53 * Math.sin(u * 1.4), 10 - 47 * Math.cos(u * 1.4)], out = u => [Math.sin(u * 1.4), -Math.cos(u * 1.4)], fat = u => 3.5 + 24.5 * Math.pow(Math.max(0, Math.cos(u * 1.45)), .75), at = (u, k) => { const m = mid(u), n = out(u), h = fat(u) * k; return [m[0] + n[0] * h, m[1] + n[1] * h]; };
  const cuts = [.19, .5, .76, 1], lip = (u, d) => [.93, .5, 0, -.5, -.93].map(k => at(u + d * .08 * (1 - k * k), k));   // where one turn ends: a curve that bulges towards the tip
  const turn = (a, b, d) => { const m = (a + b) / 2; return [at(d * a, .9), at(d * m, 1.1), ...lip(d * b, d), at(d * m, -1.04), at(d * a, -.74)]; };
  const edge = []; for (let i = -10; i <= 10; i++) edge.push(at(i / 10, 1.04)); edge.push(mid(1.09)); for (let i = 10; i >= -10; i--) edge.push(at(i / 10, -1.02)); edge.push(mid(-1.09));
  return { at, cuts, turn, edge };
})();
function croissant(sh) {
  const { at, cuts, turn } = ROLL, line = (u0, u1, k, o) => sh.line([0, .5, 1].map(q => at(lerp(u0, u1, q), k + Math.sin(q * Math.PI) * .06)), o);
  const one = (P, col, inner) => { sh.fill(P, col); sh.inside(P, inner); sh.line(P, { closed: true }); };
  for (let i = 3; i > 0; i--) [-1, 1].forEach(d => { const a = cuts[i - 1] - .05, b = cuts[i]; one(turn(a, b, d), ['', '#eeb052', '#e6a045', '#d88c36'][i], () => {
    sh.fill([at(d * a, -1.2), at(d * a, -.3), at(d * (a + b) / 2, -.38), at(d * (b + .1), -.3), at(d * (b + .1), -1.3)], '#c9782c66'); if (i < 3) line(d * (a + .1), d * (b - .07), .58, { col: '#ffe0a0', w: 1.7 }); }); });
  const side = d => [.95, .5, 0, -.5, -.95].map(k => at(d * (.19 + .09 * (1 - k * k)), k));
  const P = [at(0, 1.1), ...side(1), at(0, -1.08), ...side(-1).reverse()];
  one(P, '#f4bd62', () => { sh.fill([at(-.4, -.45), at(0, -.55), at(.4, -.45), at(.4, -1.3), at(-.4, -1.3)], '#d98a3566'); line(-.13, .12, .6, { col: '#ffe9b8', w: 2 }); });
}

// S is the outline of a solid thing, used for the bites. Anything with a straw is drunk instead.
const FOOD = {
  'Crisps': { sort: 'Snack', way: 'pick', draw(sh, o = {}) {
    const S = [[-36, -98, 1], [36, -98, 1], [40, -80], [37, -50], [42, -8], [38, 0, 1], [-38, 0, 1], [-42, -8], [-37, -50], [-40, -80]]; if (o.open) { crisp(sh, -12, -98, 20, .9); crisp(sh, 12, -102, -30, .9); }
    outline(sh, S, ROSE, () => { sh.fill([[-60, -34], [0, -46], [60, -30], [60, 10, 1], [-60, 10, 1]], YEL); }); sh.line([[-36, -89], [36, -89]], { w: .7 }); sh.line([[-39, -9], [39, -9]], { w: .7 }); sh.oval(0, -56, 23, 20, CREAM, { w: .8 }); crisp(sh, 0, -55, -12, .92);
  } },
  'Onigiri': { sort: 'Snack', S: [[0, -92], [24, -76], [50, -26], [46, -4], [28, 0], [-28, 0], [-46, -4], [-50, -26], [-24, -76]], draw(sh) {
    outline(sh, this.S, '#ffffff', () => [[-14, -66], [10, -72], [-30, -30], [34, -34], [24, -56], [-36, -14], [38, -14]].forEach(([x, y], i) => sh.line([[x - 3, y], [x + 3, y + (i % 2 ? 3 : -2)]], { w: .5, col: '#b9c4c9' }))); sh.shape(box(-19, -42, 19, 1), '#2f4a3c'); sh.oval(0, -58, 7, 6, ROSE, { w: .6 });
  } },
  'Chocolate sticks': { sort: 'Snack', way: 'pick', draw(sh, o = {}) {
    [[-20, -10], [-7, -3], [7, 4], [20, 11]].forEach(([x, a], i) => stick(sh, x, -36, a, 1, i % 2 ? .95 : 1.04)); outline(sh, [[-34, -66, 1], [34, -66, 1], [32, 0, 1], [-32, 0, 1]], '#c33d4c', () => { sh.fill([[-40, -24, 1], [40, -40, 1], [40, 10, 1], [-40, 10, 1]], CHOC); }); sh.fill(heart(-14, -46, 10), CREAM); sh.line([[2, -50], [22, -50]], { w: 1, col: CREAM });
  } },
  'Truffles': { sort: 'Chocolate', way: 'pick', bit: (sh, x, y, k) => truffle(sh, x - 8, y - 6, .95 * k), draw(sh, o = {}) {
    [[-20, -50, 1], [20, -50, 2], [0, -58, 0]].forEach(([x, y, i]) => truffle(sh, x, y, 1, i)); const S = [[-42, -46, 1], [42, -46, 1], [36, 0, 1], [-36, 0, 1]]; outline(sh, S, MINT, () => { sh.fill(box(-60, -50, 60, -36), '#ffffff'); sh.fill(box(-7, -50, 7, 4), YEL); }); sh.line([[-42, -36], [42, -36]], { w: .6 }); [-1, 1].forEach(d => sh.shape([[0, -22], [d * 12, -32], [d * 18, -22], [d * 11, -13]], YEL, { w: .8 })); sh.oval(0, -22, 4.6, 4.6, '#fff3b8', { w: .7 });
  } },
  'Chocolate bar': { sort: 'Chocolate', S: [[-31, -100, 1], [31, -100, 1], [33, 0, 1], [-33, 0, 1]], draw(sh) {
    outline(sh, box(-29, -100, 29, -20), CHOC, () => { sh.fill(box(-29, -100, -22, -20), '#93603c'); }); [-80, -60].forEach(y => sh.line([[-29, y], [29, y]], { w: .8, col: '#4f2c18' })); [-10, 10].forEach(x => sh.line([[x, -99], [x, -44]], { w: .8, col: '#4f2c18' }));
    sh.shape([[-34, -48, 1], [-23, -57, 1], [-12, -47, 1], [0, -57, 1], [12, -47, 1], [23, -57, 1], [34, -48, 1], [34, -36, 1], [-34, -36, 1]], '#dfe6ea', { w: .8 }); sh.shape(box(-34, -42, 34, 0), ROSE); sh.fill(heart(0, -20, 12), CREAM); [-25, 25].forEach(x => sh.dot(x, -21, 2.6, YEL));
  } },
  'Hot chocolate': { sort: 'Drink', way: 'sip', tip: [18, -130], draw(sh, o = {}) {
    const L = o.left == null ? 1 : o.left; sh.line([[30, -66], [48, -64], [50, -38], [30, -26]], { w: 6.4 }); sh.line([[30, -66], [48, -64], [50, -38], [30, -26]], { w: 3.4, col: '#eef8fc' }); straw(sh, 4, -20, 18, -128, ROSE); cup(sh, [[-32, -88, 1], [32, -88, 1], [29, 0, 1], [-29, 0, 1]], -80, -4, L, '#8a5734');
    if (L > .3) { sh.shape([[-33, -86], [-29, -101], [-12, -111], [8, -108], [26, -102], [34, -87], [20, -79], [6, -85], [-8, -78], [-22, -84]], '#ffffff'); [[-14, -98, -10, PINK], [6, -96, 14, '#ffffff'], [-2, -90, 0, PINK]].forEach(([x, y, a, c]) => put(sh, x, y, 1, () => sh.shape(rr(-6, -5, 6, 5, 2), c, { w: .7 }), a)); [[-22, -94], [20, -93], [16, -99]].forEach(([x, y]) => sh.dot(x, y, 1.8, CHOC)); }
  } },
  'Bubble tea': { sort: 'Drink', way: 'sip', tip: [12, -132], draw(sh, o = {}) {
    const L = o.left == null ? 1 : o.left; straw(sh, 2, -20, 12, -130, PINK); cup(sh, [[-34, -92, 1], [34, -92, 1], [26, 0, 1], [-26, 0, 1]], -84, -4, L, '#d9a676', () => [[-16, -7], [-4, -6], [9, -8], [20, -7], [-11, -17], [3, -17], [15, -18], [-20, -18], [-5, -27], [9, -28]].forEach(([x, y], i) => { if (i < 10 * Math.max(L, .15)) sh.dot(x, y, 5.6, '#3f2a20'); })); sh.shape([[-38, -92, 1], [-30, -104], [30, -104], [38, -92, 1]], CREAM); sh.oval(0, -56, 13, 12, '#fff', { w: .7 }); sh.dot(-4, -57, 1.8); sh.dot(5, -57, 1.8); sh.line([[-3, -52], [0, -50], [4, -52]], { w: .5 });
  } },
  'Iced coffee': { sort: 'Drink', way: 'sip', tip: [16, -128], draw(sh, o = {}) {
    const L = o.left == null ? 1 : o.left; straw(sh, 0, -16, 16, -126, MINT); cup(sh, [[-32, -100, 1], [32, -100, 1], [27, 0, 1], [-27, 0, 1]], -90, -4, L, '#8a5734', y => { sh.fill([[-60, y - 2, 1], [60, y - 2, 1], [60, y + 16], [20, y + 26], [-10, y + 14], [-60, y + 24]], '#e9cfae'); [[-14, 10, .3], [10, 6, -.2], [-2, 28, .5], [16, 32, .1]].forEach(([x, d, a]) => { if (y + d < -12) sh.shape(rotAt(box(-9, -9, 9, 9), x, y + d, a), '#ffffffcc', { w: .5 }); }); });
  } },
  'Milk': { sort: 'Milk', way: 'sip', tip: [18, -132], draw(sh, o = {}) {
    const L = o.left == null ? 1 : o.left; straw(sh, 2, -20, 18, -130, ROSE); cup(sh, [[-15, -108, 1], [15, -108, 1], [15, -88], [30, -68], [31, 0, 1], [-31, 0, 1], [-30, -68], [-15, -88]], -86, -4, L, '#ffffff'); sh.shape(rr(-18, -112, 18, -102, 3), SKY, { w: .8 }); sh.shape(rr(-31, -46, 31, -16, 2), BLUE, { w: .7 }); sh.fill([[-10, -22, 1], [-11, -41, 1], [-4, -36, 1], [4, -36, 1], [11, -41, 1], [10, -22, 1]], '#fff');
  } },
  'Strawberry milk': { sort: 'Milk', way: 'sip', tip: [24, -128], draw(sh) { carton(sh, PINK, '#ffdbe7', () => { sh.shape([[0, -28], [-15, -46], [-12, -58], [0, -60], [12, -58], [15, -46]], ROSE, { w: .8 }); [[-6, -50], [5, -52], [0, -40]].forEach(([x, y]) => sh.dot(x, y, 1.6, YEL)); sh.fill([[-9, -58], [0, -68, 1], [9, -58], [3, -56], [0, -60], [-3, -56]], GREEN); }); } },
  'Croissant': { sort: 'Pastry', S: ROLL.edge, draw(sh) { croissant(sh); } },
  'Egg tart': { sort: 'Pastry', S: [[-46, -46], [-30, -60], [0, -65], [30, -60], [46, -46], [32, 0, 1], [-32, 0, 1]], draw(sh) {
    outline(sh, [[-46, -46, 1], [46, -46, 1], [32, 0, 1], [-32, 0, 1]], GOLD, () => { [-30, -15, 0, 15, 30].forEach(x => sh.line([[x * 1.2, -46], [x * .9, 2]], { w: .7, col: CRUST })); }); sh.oval(0, -46, 48, 18, '#f3c174'); sh.oval(0, -47, 37, 12.5, '#ffd84a', { w: .8 }); [[-14, -49, 8, 4], [10, -44, 11, 4.4], [18, -51, 5, 2.6]].forEach(([x, y, a, b]) => sh.blob(x, y, a, b, '#b9702c'));
  } },
  'Cinnamon roll': { sort: 'Pastry', S: [[-48, -30], [-44, -62], [-20, -82], [12, -82], [40, -66], [50, -34], [42, -6], [10, 0], [-24, 0], [-42, -8]], draw(sh) {
    outline(sh, this.S, '#e8b26c'); const P = []; each(30, i => { const a = i / 29 * TAU * 2.4 + .6, r = 38 - i * 1.15; P.push([1 + Math.cos(a) * r, -41 + Math.sin(a) * r * .92]); }); sh.line(P, { w: 1.9, col: '#9c5a2c' }); sh.fill([[-40, -58], [-20, -78], [14, -78], [38, -60], [40, -46], [30, -40], [24, -50], [12, -46], [8, -34], [-2, -36], [-8, -52], [-20, -48], [-26, -36], [-36, -42]], '#ffffff'); sh.line([[-40, -58], [-36, -42], [-26, -36], [-20, -48], [-8, -52], [-2, -36], [8, -34], [12, -46], [24, -50], [30, -40], [40, -46], [38, -60]], { w: .7 });
  } },
  'Strawberry shortcake': { sort: 'Cake', S: [[-46, -58, 1], [-10, -70, 1], [-2, -92], [10, -96], [22, -90], [26, -70, 1], [50, -62, 1], [50, 0, 1], [-46, 0, 1]], draw(sh) {
    const F = box(-46, -58, 50, 0); outline(sh, F, '#ffe3a6', () => { sh.fill(box(-60, -60, 60, -46), '#ffffff'); sh.fill(box(-60, -33, 60, -19), '#ffffff'); [-34, -10, 14, 38].forEach(x => sh.blob(x, -26, 8, 6, ROSE)); }); sh.line([[-46, -46], [50, -46]], { w: .6 }); sh.line([[-46, -33], [50, -33]], { w: .6 }); sh.line([[-46, -19], [50, -19]], { w: .6 }); sh.shape([[-46, -58, 1], [-14, -70], [30, -70], [50, -58, 1], [38, -52], [24, -57], [10, -50], [-6, -57], [-20, -51], [-34, -57]], '#ffffff');
    sh.shape([[10, -62], [-4, -76], [-1, -90], [10, -93], [22, -90], [25, -76]], ROSE); [[5, -82], [15, -84], [10, -73]].forEach(([x, y]) => sh.dot(x, y, 1.7, YEL)); sh.shape([[0, -90], [10, -101, 1], [20, -90], [13, -88], [10, -92], [7, -88]], GREEN, { w: .7 });
  } },
  'Chocolate cake': { sort: 'Cake', S: [[-48, -60, 1], [-12, -72], [6, -92], [22, -78], [50, -64, 1], [50, 0, 1], [-48, 0, 1]], draw(sh) {
    outline(sh, box(-48, -60, 50, 0), CHOC, () => { [-42, -21].forEach(y => sh.fill(box(-60, y, 60, y + 8), PINK)); [[-34, -8], [-8, -28], [16, -6], [36, -27], [-26, -29], [2, -8]].forEach(([x, y]) => sh.dot(x, y, 1.7, '#a87048')); }); [-42, -34, -21, -13].forEach(y => sh.line([[-48, y], [50, y]], { w: .5 }));
    sh.shape([[-50, -60, 1], [-18, -71], [28, -71], [53, -60, 1], [50, -46], [42, -52], [34, -38], [24, -52], [12, -47], [2, -53], [-9, -36], [-20, -52], [-32, -46], [-42, -53]], '#4f2c18'); sh.line([[-28, -63], [-6, -66]], { w: 1.6, col: '#a87048' });
    sh.shape([[-8, -68], [2, -80], [16, -80], [26, -68], [10, -64]], '#ffffff', { w: .9 }); sh.oval(9, -84, 10, 9.5, RED); sh.dot(5, -87, 2, '#ffffffcc'); sh.line([[10, -92], [15, -103], [22, -106]], { w: 1 });
  } },
  'Cheesecake': { sort: 'Cake', S: [[-52, -40, 1], [10, -66, 1], [52, -54, 1], [52, 0, 1], [-52, 0, 1]], draw(sh) {
    sh.shape([[-52, -40, 1], [10, -66, 1], [52, -54, 1], [52, -46, 1], [-52, -36, 1]], '#e9a24a'); outline(sh, [[-52, -40, 1], [52, -50, 1], [52, 0, 1], [-52, 0, 1]], '#ffeeb0', () => { sh.fill(box(-60, -14, 60, 4), '#b9702c'); [[-30, -7], [-6, -5], [20, -8], [40, -5]].forEach(([x, y]) => sh.dot(x, y, 1.8, '#8a4f2c')); }); sh.line([[-52, -14], [52, -14]], { w: .7 }); [[18, -62], [30, -60], [24, -69]].forEach(([x, y]) => sh.oval(x, y, 7, 6.5, '#5b66a6', { w: .7 })); sh.fill([[36, -66], [44, -76], [46, -64]], GREEN);
  } },
};
const TALL = { Crisps: 100, Onigiri: 92, 'Chocolate sticks': 112, 'Bubble tea': 132, 'Iced coffee': 128, Milk: 132, 'Strawberry milk': 128, Croissant: 68, 'Egg tart': 66, 'Cinnamon roll': 84, 'Strawberry shortcake': 102, Cheesecake: 76, Truffles: 72, 'Chocolate bar': 100, 'Hot chocolate': 130, 'Chocolate cake': 106 };

// n bites taken from the top: what is left is drawn inside a shape with a wavy top edge.
function bitten(sh, f, k) {
  if (k <= 0) { f.draw(sh); return; } const S = f.S, top = Math.min(...S.map(p => p[1])), y = lerp(top - 4, 2, k), edge = []; each(4, i => each(5, j => { const a = Math.PI * (j / 4), x = -66 + i * 33 + 16.5 - Math.cos(a) * 16.5; edge.push([x, y + Math.sin(a) * 13 - 5 + (i % 2) * 4, j === 0 || j === 4 ? 1 : 0]); }));
  sh.inside([...edge, [70, 20, 1], [-70, 20, 1]], () => f.draw(sh)); sh.inside(S, () => sh.line(edge, { w: 1 }));
}
const LEN = 6.4, BITE = [1, 1.95, 2.9, 3.85];
function eat(sh, name, cat, fit, t, chair) {
  const f = FOOD[name], n = BITE.filter(b => t >= b + .12).length, done = t > 4.75, near = Math.max(0, ...BITE.map(b => 1 - Math.abs(t - b - .1) / .34)), up = ease(clamp(near)), chew = !done && n > 0 && near < .15 ? Math.abs(Math.sin(t * 11)) : 0, end = ease(span(t, 4.7, 5));
  if (!chair) shadow(sh, 0, 104); const face = done ? 'Bored' : f.way === 'sip' ? (t > .8 ? 'Sipping' : 'Bored') : near > .25 ? 'Nibble' : 'Bored';   // it stays bored however good it is
  const o = { face, look: done ? [.9, .1] : [0, .95], blink: false, sy: 1 - .02 * chew + (done ? .015 * Math.sin(t * 9) : 0), pitch: done ? .15 : -.12 - .2 * up, S: [[-76, -78], [76, -78]], elbow: [[-1, .8, 15], [1, .8, 15]] };
  if (f.way === 'pick') {
    const from = [34, -76], mouth = [30, -104], at = [lerp(from[0], mouth[0], up), lerp(from[1], mouth[1], up)], q = done ? [lerp(at[0], 54, end), lerp(at[1], -44, end)] : at, held = !done && BITE.some(b => t > b - .42 && t < b + .2);
    Object.assign(o, { L: [-48, -38], R: q, hold: () => put(sh, -6, -4, .84, () => f.draw(sh, { open: 1 })), over: () => { if (held) f.bit ? f.bit(sh, ...q, t > 0 ? lerp(1, .7, clamp(near)) : 1) : name === 'Crisps' ? crisp(sh, q[0] - 14, q[1] - 6, 10, .95) : stick(sh, q[0] - 2, q[1] - 2, -62, .72, t > 0 ? lerp(1, .5, clamp(near)) : 1); } });
  } else if (f.way === 'sip') {
    const k = .74, tip = f.tip, left = 1 - span(t, .8, 4.7) * .97, lift = ease(span(t, .3, .8)) * (1 - end), y = lerp(-6, -13, lift), x = lerp(0, 8 - tip[0] * k, lift);
    Object.assign(o, { L: [x - 30, y - 34], R: [x + 32, y - 34], hold: () => put(sh, x, y, k, () => f.draw(sh, { left })) });
    if (t > 1 && !done && Math.sin(t * 9) > .2) o.sy = .99;
  } else {
    const k = [0, .3, .52, .74, 1][n], y = -12 - up * 16 - k * 38, rub = Math.sin(t * 9) * 4 * end; Object.assign(o, done ? { L: [lerp(-44, -36, end), lerp(y - 14, -46 - rub, end)], R: [lerp(48, 40, end), lerp(y - 14, -46 + rub, end)] } : { L: [-44, y - 22 + k * 8], R: [48, y - 22 + k * 8], hold: () => { if (n < 4) put(sh, 3, y, .86, () => bitten(sh, f, k)); } });
  }
  (chair ? seat : sit)(sh, cat, fit, t, { ...o });
  if (!done && f.way !== 'sip') BITE.forEach((b, j) => { const q = (t - b - .1) / .5; if (q > 0 && q < 1) each(5, i => sh.dot(10 + (i - 2) * 16 * (.4 + q), -104 + q * q * 74 - q * 18 + (i % 2) * 8, 3 - q, [GOLD, CRUST, '#ffe3a6'][(i + j) % 3])); });
}
// The cat in its chef's hat finishing one off: a shake of sugar and it is ready.
function make(sh, name, cat, fit, t) {
  const f = FOOD[name], a = t % 4.8, go = a < 3.1, w = go ? Math.sin(a * 13) : 0, x = lerp(-14, 44, .5 - .5 * Math.cos(a / 2.4 * TAU)), up = keys(a, [[3.05, 0], [3.42, 1.06], [3.66, 1], [4.45, 1], [4.8, 0]]), SL = [-74, -80], SR = [76, -82], wave = Math.sin(a * 9) * 6 * clamp(up); shadow(sh, 0, 118);
  drawCat(sh, cat, fit === 'None' ? 'Chef' : fit, t, { face: go ? 'Bored' : 'Happy', blink: false, legs: [], pitch: go ? -.3 : .2, look: [clamp(x / 40), .8], R: arcTo(SR, [x + 18, -112 + w * 6], [112, -126 + wave], up), L: arcTo(SL, [-84, -38], [-112, -126 - wave], up), S: [SL, SR], elbow: [[-1, .6, 14], [1, .6, 15]], wrist: [0, w * .2] });
  sh.shape(box(-128, -26, 128, -12), '#c98b52'); [-108, 108].forEach(q => sh.shape(box(q - 6, -12, q + 6, 6), '#a9693c', { w: .9 })); sh.oval(2, -27, 62, 9, '#ffffff'); put(sh, 2, -28, .72, () => f.draw(sh, {}));
  if (go) { put(sh, x + 2, -112 + w * 6, .8, () => { sh.shape(box(-12, -34, 12, -6), '#ffffff'); sh.shape([[-13, -6, 1], [13, -6, 1], [9, 4, 1], [-9, 4, 1]], '#c9d2d8', { w: .9 }); }, 14); each(9, i => { const q = (a * 1.7 + i * .37) % 1; sh.dot(x - 14 + (i * 13) % 30 + Math.sin(i * 7) * 5, -100 + q * 58, 2.6, '#ffffff'); sh.oval(x - 14 + (i * 13) % 30, -100 + q * 58, 2.6, 2.6, null, { w: .3 }); }); }
  else [[-66, -92], [72, -96], [-50, -58], [60, -56]].forEach(([p, q], i) => sh.fill(star(p, q, 9 + 3 * Math.sin(a * 8 + i)), YEL));
}
root.Food = { croissant, draw: (sh, n, o) => FOOD[n].draw(sh, o), eat: (sh, n, cat, fit, t, chair) => eat(sh, n, cat, fit === 'Auto' || !fit ? 'None' : fit, ((t % LEN) + LEN) % LEN, chair), make: (sh, n, cat, fit, t) => make(sh, n, cat, fit === 'Auto' || !fit ? 'None' : fit, t), NAMES: Object.keys(FOOD), SORT: Object.fromEntries(Object.entries(FOOD).map(([n, f]) => [n, f.sort])), SIPS: Object.keys(FOOD).filter(n => FOOD[n].way === 'sip'), TALL, LEN };
})(typeof module !== 'undefined' ? module.exports : window);
