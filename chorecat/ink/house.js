// The cat's house: seven rooms, the furniture in them, and the mess that chores clear away.
// A room is 560 wide (x from -280 to 280). The cat's feet are at y=0, the wall meets the floor at y=-48.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker;
const { lerp, TAU, rotAt, f1, fish } = Ink.kit, { drawCat, star, heart, group, B, INK } = M.kit;
const box = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
const RED = '#e2543a', CORAL = '#f07a5e', PINK = '#f7a6c2', ROSE = '#ef5160', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', WOOD = '#c98b52', DWOOD = '#a9693c', GREEN = '#4f9d62', MINT = '#8fd6bd', LILAC = '#b9a5ec', PURPLE = '#6f5cc0', GREY = '#c9d2d8', DARK = '#4b4a57';
const each = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const paw = (sh, x, y, r, c) => { sh.blob(x, y + r * .3, r * .62, r * .5, c); [-.75, -.25, .25, .75].forEach(k => sh.dot(x + k * r, y - r * (.62 - Math.abs(k) * .45), r * .23, c)); };
const spots = (sh, dx, dy, f) => { let r = 0; for (let y = -70; y > -920; y -= dy, r++) for (let x = -270 + (r % 2) * dx / 2; x < 300; x += dx) f(x, y); };
const wall = (sh, c) => sh.fill(box(-300, -920, 300, -46), c);

// Wallpaper and rugs fit any room. A price of 0 means everyone has it.
const WALLS = {
  'Mint stripes': [0, sh => { wall(sh, '#8fcdbd'); for (let x = -290; x < 300; x += 56) sh.fill(box(x, -920, x + 22, -46), '#76b8a7'); }],
  'Lemon checks': [0, sh => { wall(sh, '#ffe9a8'); for (let x = -290; x < 300; x += 48) sh.fill(box(x, -920, x + 16, -46), '#ffdc7a'); for (let y = -70; y > -920; y -= 48) sh.add(`<path d="M-300 ${y}L300 ${y}L300 ${y + 16}L-300 ${y + 16}Z" fill="#ffc93c" opacity="0.35"/>`); }],
  'Lilac dots': [0, sh => { wall(sh, '#c9bdf0'); spots(sh, 62, 44, (x, y) => sh.dot(x, y, 6, '#e6defc')); }],
  'Sky tiles': [0, sh => { wall(sh, '#bfe3f2'); for (let x = -300; x < 300; x += 50) sh.line([[x, -920], [x, -48]], { col: '#94cbe2', w: .7 }); for (let y = -48; y > -920; y -= 50) sh.line([[-300, y], [300, y]], { col: '#94cbe2', w: .7 }); }],
  'Peach bands': [0, sh => { wall(sh, '#ffc9a3'); sh.fill(box(-300, -190, 300, -46), '#f7a677'); sh.fill(box(-300, -214, 300, -202), '#fff6e6'); }],
  'Latte stripes': [0, sh => { wall(sh, '#f3dcc0'); for (let x = -290; x < 300; x += 64) { sh.fill(box(x, -920, x + 26, -46), '#e6c49c'); sh.fill(box(x + 34, -920, x + 38, -46), '#fff3e2'); } }],
  'Sunny yellow': [0, sh => { wall(sh, '#ffefb5'); spots(sh, 70, 54, (x, y) => { sh.dot(x, y, 4, '#ffd96b'); each(6, i => sh.dot(x + Math.cos(i / 6 * TAU) * 9, y + Math.sin(i / 6 * TAU) * 9, 2.6, '#ffe28a')); }); }],
  'Pink hearts': [40, sh => { wall(sh, '#ffc4d6'); spots(sh, 74, 58, (x, y) => sh.fill(heart(x, y, 11), '#f58fb0')); }],
  'Fish scales': [50, sh => { wall(sh, '#6bb7c9'); spots(sh, 52, 26, (x, y) => sh.line([[x - 26, y - 13], [x - 18, y + 5], [x, y + 13], [x + 18, y + 5], [x + 26, y - 13]], { col: '#a8dbe5', w: .9 })); }],
  'Leafy': [50, sh => { wall(sh, '#dcebc2'); spots(sh, 86, 62, (x, y) => { sh.line([[x, y + 20], [x + 3, y - 18]], { col: '#7fae62', w: .8 }); [[-10, 6, -.9], [12, 0, .9], [-8, -8, -.8], [11, -14, .8]].forEach(([a, b, r]) => sh.fill(rotAt([[0, 12, 1], [-6, 0], [0, -12, 1], [6, 0]], x + a, y + b, r), '#8cbf6d')); }); }],
  'Paw prints': [60, sh => { wall(sh, '#ffd9a0'); spots(sh, 84, 62, (x, y) => paw(sh, x, y, 15, '#f2b45f')); }],
  'Night stars': [60, sh => { wall(sh, '#3d4a86'); spots(sh, 78, 54, (x, y) => sh.fill(star(x, y, (x + y) % 4 ? 6 : 11), '#ffe88f')); }],
};
const oval = (sh, k, c, o) => sh.shape([[-190 * k, 18], [-150 * k, 18 - 24 * k], [0, 18 - 32 * k], [150 * k, 18 - 24 * k], [190 * k, 18], [150 * k, 18 + 24 * k], [0, 18 + 32 * k], [-150 * k, 18 + 24 * k]], c, o);
const mat = [[-168, -10, 1], [168, -10, 1], [200, 46, 1], [-200, 46, 1]];
const RUGS = {
  'Red rug': [0, sh => { oval(sh, 1, ROSE); oval(sh, .8, null, { col: '#ffd9a0', w: 1.4 }); }],
  'Checked mat': [0, sh => { sh.fill(mat, '#fff'); sh.inside(mat, () => { for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) { const y0 = -10 + j * 19, y1 = y0 + 19, X = (u, y) => (u / 10 - .5) * (336 + (y + 10) / 56 * 64); sh.fill([[X(i, y0), y0, 1], [X(i + 1, y0), y0, 1], [X(i + 1, y1), y1, 1], [X(i, y1), y1, 1]], CORAL); } }); sh.line(mat, { closed: true }); }],
  'Cloud rug': [0, sh => { sh.shape([[-186, 22], [-170, 0], [-120, -6], [-70, -14], [0, -12], [70, -16], [130, -6], [176, 2], [190, 24], [150, 44], [90, 48], [20, 52], [-60, 46], [-130, 46]], '#fff'); [[-110, 20], [-20, 34], [80, 18]].forEach(([x, y]) => sh.line([[x - 20, y], [x, y - 8], [x + 20, y]], { col: '#c9bdf0' })); }],
  'Bath mat': [0, sh => { sh.shape(mat, '#fff'); sh.line([[-158, -1, 1], [158, -1, 1], [180, 37, 1], [-180, 37, 1]], { closed: true, col: BLUE, w: 1.4 }); }],
  'Yoga mat': [0, sh => { sh.shape([[-196, 0, 1], [176, 0, 1], [196, 40, 1], [-216, 40, 1]], LILAC); sh.oval(188, 20, 16, 24, '#a48fe0'); sh.line([[188, 20], [194, 14], [186, 8], [178, 20], [188, 34]], { w: .7 }); }],
  'Cocoa rug': [0, sh => { oval(sh, 1, '#a9693c'); oval(sh, .78, '#e6c49c', { w: .7 }); oval(sh, .5, '#a9693c', { w: .7 }); }],
  'Straw rug': [0, sh => { oval(sh, 1, '#ecd09a'); [.82, .62, .42, .2].forEach(k => oval(sh, k, null, { col: '#c9a25f', w: 1 })); }],
  'Fish rug': [40, sh => { sh.shape([[-196, 18], [-140, -12], [-20, -16], [90, 6], [176, -14, 1], [160, 18], [184, 50, 1], [90, 32], [-20, 52], [-140, 46]], '#8fb7e8'); sh.dot(-150, 10, 6); [-90, -40, 10].forEach(x => sh.line([[x - 8, -4], [x + 6, 18], [x - 8, 38]], { col: '#fff', w: 1.2 })); }],
  'Flower rug': [40, sh => { each(9, i => { const a = i / 9 * TAU + .3; sh.oval(Math.cos(a) * 138, 18 + Math.sin(a) * 22, 50, 14, PINK); }); sh.fill(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * 138, 18 + Math.sin(i / 12 * TAU) * 22]), PINK); sh.oval(0, 18, 72, 13, YEL); }],
  'Paw rug': [50, sh => { sh.oval(0, 28, 118, 24, CORAL); [[-150, 14, -.2], [-62, -8, 0], [62, -8, 0], [150, 14, .2]].forEach(([x, y, r]) => sh.oval(x, y, 38, 13, CORAL, { rot: r })); }],
  'Rainbow rug': [60, sh => { [[1, ROSE], [.84, '#ffb14a'], [.68, YEL], [.52, '#6fc48a'], [.36, BLUE], [.2, LILAC]].forEach(([k, c]) => oval(sh, k, c, { w: .7 })); }],
};

// ---------- pieces ----------
const legs = (sh, xs, y, h, c = WOOD) => xs.forEach(x => sh.shape(box(x - 5, y, x + 5, y + h), c, { w: .8 }));
const frame = (sh, c, draw) => { sh.shape(box(-246, -376, -126, -262), c); const P = box(-234, -364, -138, -274); sh.fill(P, CREAM); sh.inside(P, draw); sh.line(P, { closed: true, w: .8 }); };
const potted = (sh, x, y, c, k = 1) => { [[-22, -40, -.5], [-8, -62, -.15], [10, -58, .2], [22, -36, .55]].forEach(([a, b, r]) => sh.shape(rotAt([[0, 34 * k, 1], [-13 * k, 4], [0, -40 * k, 1], [13 * k, 4]], x + a * k, y - 50 * k + b * k, r), GREEN)); sh.shape([[x - 28 * k, y - 62 * k, 1], [x + 28 * k, y - 62 * k, 1], [x + 21 * k, y, 1], [x - 21 * k, y, 1]], c); sh.shape(box(x - 32 * k, y - 74 * k, x + 32 * k, y - 58 * k), CORAL); };
const fridge = (sh, c, d, extra) => { legs(sh, [-240, -150], -26, 10, DARK); sh.shape([[-262, -26, 1], [-262, -232], [-250, -244], [-140, -244], [-128, -232], [-128, -26, 1]], c); sh.line([[-262, -168], [-128, -168]]); sh.line([[-144, -222], [-144, -186]], { w: 1.8, col: d }); sh.line([[-144, -152], [-144, -96]], { w: 1.8, col: d }); extra(); };
const stove = (sh, c, d, extra) => { sh.shape(box(112, -118, 262, -22), c); sh.shape(box(106, -128, 268, -114), d); const P = box(130, -84, 244, -36); sh.shape(P, '#3f3f47'); sh.inside(P, () => { sh.fill([[140, -30, 1], [160, -66], [172, -48], [190, -74], [206, -48], [220, -62], [236, -30, 1]], '#ffb14a'); }); sh.line(P, { closed: true }); each(4, i => sh.oval(138 + i * 33, -100, 6, 6, YEL, { w: .7 })); if (extra) extra(); };
const pot = (sh, x, y, c) => { sh.shape([[x - 28, y - 30, 1], [x + 28, y - 30, 1], [x + 25, y, 1], [x - 25, y, 1]], c); sh.shape([[x - 32, y - 30], [x, y - 42], [x + 32, y - 30]], c); sh.dot(x, y - 44, 5); [[-12, 0], [10, 6]].forEach(([a, b]) => sh.line([[x + a, y - 56 - b], [x + a + 6, y - 66 - b], [x + a - 2, y - 76 - b], [x + a + 5, y - 88 - b]], { col: '#ffffff', w: 1.2 })); };
// The bed is side-on, with the pillow at the left. The duvet is separate, so it can be drawn again over a cat that is in it.
const BEDS = { 'Wooden bed': [MINT, '#ffffff'], 'Blue bed': [BLUE, '#ffffff'], 'Four-poster': [ROSE, YEL] }, BED = [-98, -76, .8];
function tuck(sh, n, up) {   // up: how far the cat's breathing lifts it. Left out when the bed is empty.
  const [c, d] = BEDS[n] || BEDS['Wooden bed'], full = up != null, u = up || 0, P = full ? [[-204, -36, 1], [-206, -104], [-170, -122 - u], [-98, -126 - u], [-20, -122 - u], [18, -108], [58, -98], [70, -84], [68, -36, 1]] : [[-150, -36, 1], [-152, -92], [-120, -104], [-40, -100], [30, -102], [62, -96], [70, -84], [68, -36, 1]];
  sh.fill(P, c); sh.inside(P, () => { for (let x = -190; x < 70; x += 44) for (let y = -84, r = 0; y < -30; y += 24, r++) sh.dot(x + (r % 2) * 22, y, 5, '#ffffff55'); const T = P.slice(1, -2).map(([x, y]) => [x, y + 15]); sh.fill([...(full ? [[-230, -140, 1]] : [[-170, -120, 1]]), [90, -140, 1], [90, -84, 1], ...T.reverse()], d); sh.line(T, { w: .7 }); }); sh.line(P, { closed: true });
}
function bed(sh, n, w) {
  sh.shape(box(-272, -190, -248, -10), w); sh.oval(-260, -196, 13, 11, w); sh.shape(box(-250, -92, 66, -40), CREAM); sh.shape([[-246, -90], [-242, -128], [-216, -138], [-172, -134], [-156, -112], [-162, -90]], '#fff'); sh.line([[-228, -120], [-204, -126]], { w: .6 }); tuck(sh, n); sh.shape(box(-252, -50, 66, -26), w); sh.shape(box(62, -128, 84, -10), w); sh.oval(73, -133, 12, 10, w);
}
const closet = (sh, c, draw) => put(sh, 187, -22, .88, () => group(sh, 'translate(-187 22)', () => { legs(sh, [134, 238], -28, 12); sh.shape(box(114, -236, 260, -26), c); const P = box(114, -236, 260, -26); if (draw) { sh.inside(P, draw); sh.line(P, { closed: true }); } sh.line([[187, -236], [187, -26]]); sh.shape(box(106, -248, 268, -232), DWOOD); [178, 196].forEach(x => sh.dot(x, -130, 5, YEL)); }));
const washer = (sh, x0, y0, c, d) => { const x1 = x0 + 134, m = (x0 + x1) / 2; sh.shape(box(x0, y0 - 116, x1, y0), c); sh.line([[x0, y0 - 92], [x1, y0 - 92]], { w: .8 }); sh.oval(x0 + 20, y0 - 104, 6, 6, YEL, { w: .7 }); sh.oval(x0 + 40, y0 - 104, 6, 6, d, { w: .7 }); sh.line([[x1 - 50, y0 - 104], [x1 - 14, y0 - 104]], { w: 1.2, col: d }); sh.oval(m, y0 - 46, 38, 38, GREY); const G = Array.from({ length: 12 }, (_, i) => [m + Math.cos(i / 12 * TAU) * 27, y0 - 46 + Math.sin(i / 12 * TAU) * 27]); sh.fill(G, SKY); sh.inside(G, () => { sh.fill([[m - 40, y0 - 44], [m - 14, y0 - 52], [m + 10, y0 - 42], [m + 40, y0 - 50], [m + 40, y0, 1], [m - 40, y0, 1]], '#7db8e6'); sh.fill([[m - 16, y0 - 40], [m, y0 - 52], [m + 14, y0 - 36], [m, y0 - 26]], ROSE); sh.dot(m - 8, y0 - 60, 4, '#fff'); sh.dot(m + 10, y0 - 62, 3, '#fff'); }); sh.line(G, { closed: true }); };
const shelf = (sh, y = -282) => { sh.shape(box(-256, y, -116, y + 12), WOOD); [-236, -136].forEach(x => sh.line([[x, y + 12], [x, y + 28], [x + 10, y + 12]], { w: .8 })); };
const jar = (sh, x, y, w, h, c, lid) => { sh.shape(box(x, y - h, x + w, y), c, { w: .9 }); sh.shape(box(x - 2, y - h - 8, x + w + 2, y - h + 1), lid, { w: .8 }); };
const bell = (sh, x, y, k, c) => { sh.shape(box(x - 26 * k, y - 4 * k, x + 26 * k, y + 4 * k), GREY, { w: .8 }); [-1, 1].forEach(d => sh.shape(box(x + d * 26 * k - 8 * k, y - 14 * k, x + d * 26 * k + 8 * k, y + 14 * k), c, { w: .9 })); };
const sock = (sh, x, y, c, k = 1, a = 0) => { const P = rotAt([[-10, -30, 1], [10, -30, 1], [10, 0], [26, 10], [24, 22], [2, 22], [-10, 8]].map(p => [p[0] * k, p[1] * k, p[2]]), x, y, a); sh.fill(P, '#fff'); sh.inside(P, () => { sh.fill(rotAt(box(-14 * k, -34 * k, 14 * k, -18 * k), x, y, a), c); sh.dot(...rotAt([[26 * k, 16 * k]], x, y, a)[0].slice(0, 2), 9 * k, c); }); sh.line(P, { closed: true, w: .9 }); };

// ---------- plants. Each stands on 0,0 and is moved and sized by put. ----------
function put(sh, x, y, k, fn, a = 0) { const pen = sh.pen; sh.pen = { ...pen, w: pen.w / Math.pow(k, .8) }; group(sh, `translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${k.toFixed(3)})`, fn); sh.pen = pen; }
const LEAF = '#4f9d62', LEAF2 = '#7cc47f', DLEAF = '#2f7a52';
const leaf = (sh, x, y, l, w, a, c = LEAF, vein = 1) => { sh.shape(rotAt([[0, 0, 1], [-w, -l * .45], [0, -l, 1], [w, -l * .45]], x, y, a), c, { w: .8 }); if (vein) sh.line(rotAt([[0, -l * .1], [0, -l * .72]], x, y, a), { w: .45 }); };
const pt = (sh, c, w = 24, h = 40) => { sh.shape([[-w, -h, 1], [w, -h, 1], [w * .74, 0, 1], [-w * .74, 0, 1]], c); sh.shape(box(-w - 4, -h - 10, w + 4, -h + 2), c); };
const PLANT = {
  snake(sh, c = YEL) { [[-14, -.2, 92, LEAF], [12, .16, 104, LEAF2], [-3, -.04, 128, LEAF], [18, .34, 70, LEAF], [-20, -.4, 62, LEAF2]].forEach(([x, a, l, k]) => { const P = rotAt([[-8, 0, 1], [-10, -l * .5], [0, -l, 1], [10, -l * .5], [8, 0, 1]], x, -40, a); sh.fill(P, k); sh.inside(P, () => { for (let y = 12; y < l; y += 15) sh.line(rotAt([[-12, -y], [0, -y - 5], [12, -y]], x, -40, a), { col: DLEAF, w: .7 }); }); sh.line(P, { closed: true, w: .9 }); }); pt(sh, c); },
  monstera(sh, c = RED) {
    [[-62, -112, -.75], [-24, -156, -.2], [36, -164, .3], [70, -116, .85], [6, -104, .05]].forEach(([x, y, a], i) => { sh.line([[0, -44], [x * .4, y * .6 - 10], [x, y]], { w: 1.3, col: DLEAF }); const q = i === 4 ? .8 : 1, P = rotAt([[0, 16, 1], [-22, 14], [-34, -4], [-22, -6, 1], [-33, -20], [-18, -18, 1], [-20, -36], [0, -46, 1], [20, -36], [18, -18, 1], [33, -20], [22, -6, 1], [34, -4], [22, 14]].map(v => [v[0] * q, v[1] * q, v[2]]), x, y, a); sh.shape(P, i % 2 ? LEAF2 : LEAF, { w: .9 }); sh.line(rotAt([[0, 12], [0, -32]], x, y, a), { w: .5 }); }); pt(sh, c, 30, 46); },
  tulips(sh, c = BLUE) { [[-15, -78, -.12, ROSE], [2, -98, 0, YEL], [18, -76, .14, PINK]].forEach(([x, y, a, k]) => { sh.line([[x * .4, -36], [x, y]], { w: 1.2, col: DLEAF }); sh.shape(rotAt([[-10, -18, 1], [-4, -10, 1], [0, -21, 1], [4, -10, 1], [10, -18, 1], [10, -2], [0, 6], [-10, -2]], x, y, a), k, { w: .8 }); }); leaf(sh, -6, -36, 34, 6, -.6); leaf(sh, 7, -36, 36, 6, .55); pt(sh, c, 20, 34); },
  succulent(sh, c = CORAL) { [-1.1, -.55, 0, .55, 1.1].forEach((a, i) => leaf(sh, 0, -26, 30 + (2 - Math.abs(i - 2)) * 5, 9, a, i % 2 ? MINT : LEAF2, 0)); pt(sh, c, 18, 24); },
  herb(sh, c = '#fff') { [[-12, -.3], [0, 0], [12, .3], [-5, -.12], [7, .16]].forEach(([x, a], i) => { const q = rotAt([[0, -34 - (i % 3) * 6]], x, -28, a)[0]; sh.line([[x * .6, -28], q], { w: .9, col: DLEAF }); [-1, 1].forEach(d => { sh.oval(q[0] + d * 7, q[1] + 6, 7, 5, i % 2 ? LEAF2 : LEAF, { w: .6, rot: d * .5 }); }); sh.oval(q[0], q[1] - 4, 6, 7, i % 2 ? LEAF2 : LEAF, { w: .6 }); }); pt(sh, c, 18, 28); },
  cactus(sh, c = LILAC) { sh.shape([[-15, -34, 1], [-19, -92], [0, -112], [19, -92], [15, -34, 1]], LEAF2); sh.shape([[-17, -66], [-34, -66], [-36, -90], [-26, -90], [-25, -78], [-17, -78]], LEAF2, { w: .9 }); sh.shape([[17, -58], [32, -60], [34, -80], [25, -80], [24, -70], [17, -70]], LEAF2, { w: .9 }); [[-6, -50], [6, -62], [-5, -78], [7, -90], [-2, -98]].forEach(([x, y]) => { sh.line([[x - 3, y - 3], [x + 3, y + 3]], { w: .5 }); sh.line([[x + 3, y - 3], [x - 3, y + 3]], { w: .5 }); }); [0, 1, 2, 3, 4].forEach(i => sh.dot(Math.cos(i / 5 * TAU) * 6, -114 + Math.sin(i / 5 * TAU) * 6, 5, PINK)); sh.dot(0, -114, 4, YEL); pt(sh, c, 21, 30); },
  trail(sh, c = PINK) { [[-1, 26, 62], [-1, 12, 88], [1, 22, 74], [1, 8, 50]].forEach(([d, x, l], j) => { const P = [[d * 6, -40], [d * (x + 6), -48], [d * (x + 10), -14], [d * (x + 4), l * .5], [d * (x + 9), l]]; sh.line(P, { w: 1, col: DLEAF }); for (let i = 0; i < 5; i++) { const k = i / 4, y = -34 + k * (l + 30); leaf(sh, d * (x + 8 + (i % 2 ? 3 : -2)), y, 17, 7, (i % 2 ? 1 : -1) * (1.9 - k * .3), (i + j) % 2 ? LEAF : LEAF2, 0); } }); [[-.7, 24], [0, 30], [.7, 24]].forEach(([a, l]) => leaf(sh, 0, -34, l, 9, a)); pt(sh, c, 22, 32); },
};
const plant = (sh, n, x, y, k, c) => put(sh, x, y, k, () => PLANT[n](sh, c));
const hang = (sh, x, y, top, k, c) => { sh.line([[x - 20 * k, y - 38 * k], [x, y - 92 * k], [x, top]], { w: .8 }); sh.line([[x + 20 * k, y - 38 * k], [x, y - 92 * k]], { w: .8 }); plant(sh, 'trail', x, y, k, c); };

// ---------- the coffee corner ----------
const mug = (sh, x, y, c, k = 1) => put(sh, x, y, k, () => { sh.line([[11, -20], [21, -19], [20, -7], [10, -5]], { w: 1.4 }); sh.shape([[-12, -24, 1], [12, -24, 1], [10, 0, 1], [-10, 0, 1]], c); });
const COUNTERS = { 'Silver machine': [WOOD, '#f3e3cb'], 'Red machine': [CREAM, MINT], 'Copper machine': [DARK, '#5f7fb8'] };
function counter(sh, n, taken) { const [c, front] = COUNTERS[n] || COUNTERS['Silver machine']; bar(sh, c, front, () => { machine(sh, ...(MACHINES[n] || MACHINES['Silver machine']), taken); if (n === 'Copper machine') sh.shape([[-250, -122, 1], [-254, -150], [-248, -176, 1], [-236, -176, 1], [-230, -150], [-234, -122, 1]], '#e0935c', { w: .9 }); }); }
const bar = (sh, c, front, extra) => { sh.shape(box(-266, -112, -84, -20), front); [-206, -146].forEach(x => sh.line([[x, -102], [x, -28]], { w: .7 })); [-236, -176, -116].forEach(x => sh.dot(x, -92, 3.4, YEL)); sh.shape(box(-274, -122, -76, -108), c); extra(); };
function machine(sh, c, d, taken) {   // taken: the cup is not on it
  sh.shape(box(-228, -134, -118, -122), DARK); sh.shape(box(-222, -206, -124, -184), c); sh.shape(box(-222, -190, -196, -132), c); sh.fill(box(-196, -184, -124, -134), d); sh.line(box(-196, -184, -124, -134), { closed: true, w: .8 }); sh.shape(box(-230, -218, -116, -204), c);
  sh.shape(box(-178, -186, -144, -174), GREY, { w: .8 }); sh.line([[-162, -174], [-162, -166]], { w: 1.6 }); sh.line([[-178, -178], [-196, -170]], { w: 2 }); sh.line([[-136, -186], [-134, -160]], { w: 1.2, col: '#8d99a3' }); [-212, -198].forEach((x, i) => sh.oval(x + 2, -197, 5, 5, i ? YEL : ROSE, { w: .6 })); sh.oval(-150, -195, 8, 7, '#fff', { w: .7 }); sh.line([[-150, -195], [-146, -199]], { w: .7 });
  if (!taken) mug(sh, -162, -134, ROSE, .92); [[-214, SKY], [-190, '#fff'], [-166, PINK], [-142, '#fff']].forEach(([x, q]) => sh.shape([[x - 9, -218, 1], [x - 11, -234, 1], [x + 11, -234, 1], [x + 9, -218, 1]], q, { w: .8 }));
}
const stool = (sh, x, c) => { [-12, 12].forEach(d => sh.line([[x + d * .7, -58], [x + d * 1.3, -14]], { w: 1.8 })); sh.line([[x - 13, -30], [x + 13, -30]], { w: 1 }); sh.shape([[x - 22, -58], [x - 18, -70], [x + 18, -70], [x + 22, -58], [x, -54]], c); };
const slab = (sh, x, y, c, top) => { sh.shape([[x - 24, y - 20, 1], [x + 24, y - 20, 1], [x + 24, y, 1], [x - 24, y, 1]], c, { w: .8 }); sh.shape([[x - 26, y - 14], [x - 26, y - 24], [x, y - 28], [x + 26, y - 24], [x + 26, y - 14], [x + 14, y - 18], [x + 4, y - 12], [x - 8, y - 18], [x - 18, y - 12]], top, { w: .8 }); };
const dome = (sh, x, y) => { sh.add(`<path d="M${x - 36} ${y}L${x - 36} ${y - 28}L${x - 20} ${y - 48}L${x + 20} ${y - 48}L${x + 36} ${y - 28}L${x + 36} ${y}Z" fill="#eaf7fc" opacity="0.45"/>`); sh.line([[x - 36, y], [x - 36, y - 26], [x - 20, y - 47], [x + 20, y - 47], [x + 36, y - 26], [x + 36, y]], { w: .9 }); sh.oval(x, y - 53, 6, 6, YEL, { w: .8 }); sh.line([[x - 25, y - 14], [x - 24, y - 30]], { col: '#fff', w: 1.4 }); };
// The low table in the living room. Life uses the same place for the cup the cat pushes off.
const TABLE = [106, 236, -34, 16];
// Big enough for the cat to sit in like a person. The seat is at y=-84.
function armchair(sh, c, light) { legs(sh, [-256, -80], -30, 16); sh.shape([[-254, -70, 1], [-256, -178], [-230, -212], [-106, -212], [-80, -178], [-82, -70, 1]], c); sh.line([[-214, -196], [-168, -199], [-122, -196]], { w: .7 }); sh.shape(box(-242, -94, -94, -68), light); sh.shape(box(-240, -70, -96, -28), c); [-256, -80].forEach(x => sh.shape([[x - 20, -28, 1], [x - 22, -112], [x, -130], [x + 22, -112], [x + 20, -28, 1]], c)); }
// A plain wooden chair and a round cafe one, in the middle of the room.
function chair(sh, x, y, c, cloth, round) {
  const p = q => q.map(([a, b, k]) => [x + a, y + b, k]); [-56, 56].forEach(a => sh.shape(p(box(a - 5, -70, a + 5, -14)), DWOOD, { w: .9 }));
  if (round) { sh.line(p([[-72, -72], [-80, -150], [-46, -206], [0, -216], [46, -206], [80, -150], [72, -72]]), { w: 4.4 }); sh.line(p([[-72, -72], [-80, -150], [-46, -206], [0, -216], [46, -206], [80, -150], [72, -72]]), { w: 2.4, col: c }); sh.line(p([[-46, -76], [-48, -140], [0, -178], [48, -140], [46, -76]]), { w: 1.6 }); }
  else { [-74, 74].forEach(a => sh.shape(p([[a - 7, -70, 1], [a - 7, -206], [a, -214], [a + 7, -206], [a + 7, -70, 1]]), c)); [-198, -158, -118].forEach(b => sh.shape(p(box(-68, b, 68, b + 20)), c, { w: .9 })); }
  sh.shape(p([[-82, -72], [-70, -88], [70, -88], [82, -72], [76, -64], [-76, -64]]), cloth); [-68, 68].forEach(a => sh.shape(p([[a - 6, -65, 1], [a - 5, 0, 1], [a + 5, 0, 1], [a + 6, -65, 1]]), c)); sh.shape(p(box(-62, -40, 62, -32)), c, { w: .8 });
}
const coffeeTable = sh => { const [x0, x1, y0, y1] = TABLE; [x0 + 12, x1 - 12].forEach(x => sh.shape(box(x - 5, y0 + 8, x + 5, y1), DWOOD, { w: .9 })); sh.shape([[x0 + 12, y0 - 14, 1], [x1 - 8, y0 - 14, 1], [x1 + 4, y0, 1], [x0 - 4, y0, 1]], WOOD); sh.shape(box(x0 - 4, y0, x1 + 4, y0 + 10), WOOD); sh.shape([[x0 + 58, y0 - 8, 1], [x0 + 94, y0 - 8, 1], [x0 + 97, y0 - 2, 1], [x0 + 55, y0 - 2, 1]], BLUE, { w: .8 }); plant(sh, 'tulips', x1 - 18, y0 - 4, .5, '#fff'); };

const MACHINES = { 'Silver machine': ['#dfe6ea', '#a9b4bd'], 'Red machine': [RED, '#ffd9a0'], 'Copper machine': ['#e0935c', '#8a4f2c'] };
// Each room: price, floor, the names of its three spots, what it starts with, and the pieces for each spot.
const COFFEE = { price: 0, floor: 'cream', labels: ['Machine', 'Treats', 'Wall'], start: ['Latte stripes', 'Cocoa rug'], left: {
    'Silver machine': [0, sh => counter(sh, 'Silver machine')],
    'Red machine': [90, sh => counter(sh, 'Red machine')],
    'Copper machine': [140, sh => counter(sh, 'Copper machine')],
  }, right: {
    'Cake stand': [0, sh => { stool(sh, 118, CORAL); stool(sh, 262, CORAL); sh.shape([[160, -18], [190, -26], [220, -18], [190, -10]], DWOOD); sh.shape(box(185, -84, 195, -20), DWOOD); sh.shape([[128, -88], [190, -98], [252, -88], [190, -78]], WOOD); sh.shape(box(186, -104, 194, -90), CREAM, { w: .8 }); sh.shape([[148, -108], [190, -113], [232, -108], [190, -102]], CREAM); slab(sh, 190, -108, '#ffd9a0', PINK); sh.dot(190, -138, 5, ROSE); dome(sh, 190, -106); }],
    'Pastry case': [80, sh => { sh.shape(box(112, -74, 268, -20), MINT); sh.line([[112, -46], [268, -46]], { w: .7 }); const P = box(118, -168, 262, -74); sh.fill(P, '#eaf7fc'); sh.line([[118, -122], [262, -122]], { w: 1.2 }); [[142, -76], [190, -76], [238, -76]].forEach(([x, y], i) => i === 1 ? slab(sh, x, y, '#f7dfae', YEL) : sh.shape([[x - 22, y], [x - 16, y - 18], [x, y - 24], [x + 16, y - 18], [x + 22, y], [x, y - 7]], '#e8a852', { w: .9 })); [[142, PINK], [190, '#a9693c'], [238, SKY]].forEach(([x, c]) => { sh.oval(x, -138, 19, 14, '#e8b26c', { w: .8 }); sh.oval(x, -141, 17, 10, c, { w: .7 }); sh.oval(x, -141, 5, 3, '#eaf7fc', { w: .6 }); }); sh.line(P, { closed: true }); sh.line([[128, -160], [128, -132]], { col: '#fff', w: 1.6 }); sh.shape(box(110, -180, 270, -166), WOOD); }],
    'Ice cream cart': [110, sh => { sh.shape(box(183, -262, 191, -110), WOOD, { w: .9 }); const P = [[104, -232, 1], [128, -266], [187, -282], [246, -266], [270, -232, 1]]; sh.fill(P, '#fff'); sh.inside(P, () => each(4, i => sh.fill(box(104 + i * 48, -300, 126 + i * 48, -220), ROSE))); sh.line(P, { closed: true }); [[148, PINK], [187, '#fff6e6'], [226, MINT]].forEach(([x, c]) => { sh.oval(x, -120, 17, 16, c); }); sh.shape(box(114, -116, 260, -46), SKY); sh.fill(heart(187, -80, 15), ROSE); [140, 234].forEach(x => { sh.oval(x, -38, 20, 20, CREAM); sh.oval(x, -38, 5, 5, YEL, { w: .7 }); }); }],
  }, art: {
    'Menu board': [0, sh => { sh.shape(box(-254, -384, -118, -256), WOOD); sh.shape(box(-243, -373, -129, -267), '#3b4a44', { w: .8 }); const o = { col: '#fff6e6', w: .9 }; sh.line([[-226, -352], [-226, -334], [-208, -334], [-208, -352]], o); sh.line([[-208, -348], [-200, -344], [-208, -338]], o); [-350, -340].forEach(y => sh.line([[-190, y], [-146, y]], o)); [-318, -302, -286].forEach((y, i) => { sh.line([[-230, y], [-180 + i * 8, y]], o); sh.line([[-156, y], [-142, y]], { col: '#ffd84a', w: 1 }); }); }],
    'Cup shelf': [40, sh => { shelf(sh, -340); shelf(sh, -276); [[-238, ROSE], [-206, YEL], [-174, BLUE], [-142, '#fff']].forEach(([x, c]) => mug(sh, x, -340, c, .95)); jar(sh, -250, -276, 26, 32, '#7a4a2c', DWOOD); jar(sh, -214, -276, 26, 26, '#a9693c', DWOOD); mug(sh, -160, -276, MINT, 1.05); mug(sh, -130, -276, PINK, .8); }],
    'Cup sign': [50, sh => { sh.line([[-250, -392], [-122, -392]], { w: 1.8 }); [-226, -146].forEach(x => sh.line([[x, -392], [x, -374]], { w: .8 })); sh.oval(-186, -318, 62, 56, CREAM); sh.line([[-154, -330], [-134, -328], [-138, -306], [-158, -302]], { w: 2 }); sh.shape([[-222, -338, 1], [-154, -338, 1], [-164, -292], [-188, -286], [-212, -292]], RED); sh.fill(heart(-188, -314, 11), '#fff'); [-200, -178].forEach(x => sh.line([[x, -346], [x + 5, -353], [x - 1, -360]], { w: 1 })); }],
  }, fixed: (sh, n) => { shopWindow(sh, n, -92, -440, 262, -184); sh.line([[8, -920], [8, -372]], { w: 1.1 }); sh.shape([[-42, -330, 1], [-32, -356], [8, -374], [48, -356], [58, -330, 1]], CORAL); sh.oval(8, -326, 12, 9, '#fff3b0', { w: .8 }); plant(sh, 'tulips', 112, -186, .7, BLUE); }, chair: sh => chair(sh, 2, -4, '#a9693c', CORAL, true) };
const ATTIC = { price: 0, floor: 'wood', labels: ['Big plant', 'Corner', 'Hanging'], start: ['Sunny yellow', 'Straw rug'], left: {
    'Monstera': [0, sh => { plant(sh, 'monstera', -186, -20, 1.02, RED); plant(sh, 'succulent', -108, -16, .9, YEL); }],
    'Lemon tree': [60, sh => { sh.shape(box(-195, -150, -183, -60), DWOOD); [[-226, -164, 40], [-154, -160, 40], [-190, -208, 48], [-190, -156, 44]].forEach(([x, y, r]) => sh.blob(x, y, r + 3, r, INK)); [[-226, -164, 40], [-154, -160, 40], [-190, -208, 48], [-190, -156, 44]].forEach(([x, y, r]) => sh.blob(x, y, r, r - 3, LEAF)); [[-228, -176], [-196, -222], [-150, -170], [-184, -166], [-214, -142], [-164, -204]].forEach(([x, y]) => sh.oval(x, y, 10, 12, YEL, { w: .8, rot: .4 })); put(sh, -189, -20, 1.3, () => pt(sh, BLUE, 27, 38)); }],
    'Cactus corner': [90, sh => { sh.shape(box(-268, -76, -100, -64), WOOD); [-256, -112].forEach(x => sh.shape(box(x - 5, -64, x + 5, -20), DWOOD, { w: .9 })); plant(sh, 'cactus', -232, -76, 1.15, LILAC); plant(sh, 'succulent', -182, -76, 1, ROSE); plant(sh, 'cactus', -134, -76, .8, YEL); plant(sh, 'succulent', -184, -16, 1.15, MINT); }],
  }, right: {
    'Potting bench': [0, sh => { [124, 252].forEach(x => sh.shape(box(x - 6, -84, x + 6, -20), DWOOD)); sh.shape(box(108, -96, 268, -82), WOOD); sh.line([[124, -40], [252, -40]], { w: 1.4 }); plant(sh, 'tulips', 142, -96, .95, ROSE); plant(sh, 'herb', 194, -96, 1, '#fff'); plant(sh, 'snake', 240, -96, .8, BLUE); sh.shape([[170, -40, 1], [206, -40, 1], [202, -64, 1], [174, -64, 1]], '#b98258', { w: .9 }); }],
    'Plant ladder': [70, sh => { sh.shape([[128, -16, 1], [174, -258, 1], [184, -258, 1], [140, -16, 1]], DWOOD); sh.shape([[264, -16, 1], [218, -258, 1], [208, -258, 1], [252, -16, 1]], DWOOD); [[-76, 122, 270], [-146, 138, 254], [-214, 154, 238]].forEach(([y, a, b]) => sh.shape(box(a, y, b, y + 10), WOOD)); plant(sh, 'succulent', 152, -76, .95, YEL); plant(sh, 'herb', 196, -76, .9, ROSE); plant(sh, 'cactus', 242, -76, .5, BLUE); plant(sh, 'tulips', 168, -146, .56, '#fff'); plant(sh, 'succulent', 218, -146, .85, LILAC); plant(sh, 'trail', 196, -214, .58, PINK); }],
    'Sunflowers': [90, sh => { [[150, -214, 28], [204, -262, 32], [246, -196, 26]].forEach(([x, y, r], i) => { sh.line([[198 + (x - 198) * .2, -70], [x, y]], { w: 2.2, col: DLEAF }); leaf(sh, 198 + (x - 198) * .55, -130, 36, 11, i ? 1.1 : -1.1); const P = []; each(20, j => { const a = j / 20 * TAU, q = j % 2 ? r * .74 : r * 1.2; P.push([x + Math.cos(a) * q, y + Math.sin(a) * q, j % 2]); }); sh.shape(P, YEL, { w: .9 }); sh.oval(x, y, r * .5, r * .5, '#8a4f2c', { w: .8 }); }); put(sh, 198, -20, 1.5, () => pt(sh, CORAL, 28, 36)); }],
  }, art: {
    'Hanging pothos': [0, sh => { hang(sh, -196, -300, -528, 1.05, RED); hang(sh, -104, -356, -712, .7, '#fff'); }],
    'Dried flowers': [30, sh => { sh.line([[-280, -388], [-186, -372], [-92, -388]], { w: 1 }); [[-240, PINK, -.1], [-186, YEL, .04], [-132, LILAC, .1]].forEach(([x, c, a]) => group(sh, `translate(${x} -372) rotate(${f1(a * 57)})`, () => { [-10, 0, 10].forEach(q => sh.line([[q * .3, 4], [q, 56]], { w: 1, col: DLEAF })); [[-13, 62], [0, 70], [13, 62], [-6, 52], [7, 52]].forEach(([p, q]) => sh.oval(p, q, 9, 9, c, { w: .7 })); sh.shape(box(-7, 8, 7, 18), WOOD, { w: .7 }); })); }],
    'Flower shelf': [50, sh => { shelf(sh); plant(sh, 'tulips', -230, -282, .82, YEL); plant(sh, 'succulent', -186, -282, 1, ROSE); plant(sh, 'tulips', -142, -282, .82, MINT); }],
  }, fixed: (sh, n) => { [-1, 1].forEach(d => { sh.shape([[d * 330, -330, 1], [d * 292, -330, 1], [0, -922, 1], [0, -960, 1], [d * 330, -960, 1]], WOOD); sh.line([[d * 300, -396], [d * 60, -882]], { w: .7, col: DWOOD }); }); gable(sh, n, -78, 258, -170, -346, -446); }, desk: true, over: null };
// The desk in the attic. The cat sits behind it, facing us, so the chair is drawn first, then the cat, then the desk again on top.
const DESK = [0, -86, .8];   // the seat
function laptopBack(sh) {
  sh.shape([[-66, -26, 1], [66, -26, 1], [70, -18, 1], [-70, -18, 1]], GREY); sh.shape([[-62, -28, 1], [-59, -90], [-54, -95], [54, -95], [59, -90], [62, -28, 1]], '#dfe5e9'); sh.line([[-50, -86], [-52, -60]], { w: 1.4, col: '#ffffff' }); sh.fill([[-17, -61], [-4, -72], [9, -62], [20, -72, 1], [20, -50, 1], [9, -60], [-4, -50]], BLUE);
}
function office(sh) {
  const F = '#4a4957', N = '#8d8b9e';
  [[-60, -20], [-32, -12], [32, -12], [60, -20]].forEach(([x, y]) => { sh.line([[0, -40], [x, y - 8]], { w: 4.2 }); sh.line([[0, -40], [x, y - 8]], { w: 2.4, col: F }); sh.dot(x, y, 7); sh.dot(x, y, 4, N); }); sh.shape(box(-6, -76, 6, -34), GREY); sh.dot(0, -10, 7); sh.dot(0, -10, 4, N);
  sh.shape(box(-7, -284, 7, -240), F); sh.shape([[-40, -268], [-44, -286], [-30, -298], [0, -301], [30, -298], [44, -286], [40, -268], [0, -262]], F);
  const P = [[-80, -100], [-94, -160], [-92, -226], [-70, -250], [0, -256], [70, -250], [92, -226], [94, -160], [80, -100]]; sh.shape(P, N); sh.inside(P, () => { for (let y = -244; y < -100; y += 14) sh.line([[-100, y], [0, y - 5], [100, y]], { w: .6, col: '#b5b3c4' }); }); sh.line(P, { w: 2.8, col: F }); sh.line(P.map(([x, y]) => [x * 1.045, y < -240 ? y - 4 : y]), {});
  [-1, 1].forEach(d => { sh.shape(box(d * 100 - 5, -132, d * 100 + 5, -86), F); sh.shape([[d * 100 - 17, -134], [d * 100 - 15, -143], [d * 100 + 15, -143], [d * 100 + 17, -134], [d * 100, -130]], F); }); sh.shape([[-84, -86], [-78, -100], [0, -104], [78, -100], [84, -86], [66, -74], [-66, -74]], F);
}
function desk(sh, on = [], busy) {   // busy: the cat is using something else, so the laptop is shut
  const T = '#eac28c';
  sh.shape(box(-108, -90, -96, -2), '#fff'); sh.shape(box(58, -90, 110, -2), '#fff'); [-62, -34].forEach(y => sh.line([[58, y], [110, y]], { w: .8 })); [-76, -48, -18].forEach(y => sh.line([[78, y], [90, y]], { w: 1.8, col: '#c98b52' }));
  sh.shape([[-102, -126, 1], [102, -126, 1], [118, -99, 1], [-118, -99, 1]], T); sh.shape(box(-118, -99, 118, -87), WOOD); [[-70, -112, 40], [30, -108, 34]].forEach(([x, y, w]) => sh.line([[x, y], [x + w, y]], { w: .5, col: '#cf9f62' }));
  // lamp and pencils, on the ends where they are out of the way
  sh.line([[-98, -114], [-112, -152], [-94, -184]], { w: 3.4 }); sh.line([[-98, -114], [-112, -152], [-94, -184]], { w: 1.8, col: ROSE }); sh.shape([[-114, -113], [-98, -119], [-82, -113], [-98, -108]], ROSE); sh.shape([[-108, -190, 1], [-90, -198, 1], [-72, -172, 1], [-104, -160, 1]], ROSE); sh.oval(-88, -166, 16, 5, YEL, { rot: -.36, w: .8 });
  [[-4, -.18, YEL], [2, .05, BLUE], [6, .22, GREEN]].forEach(([dx, a, c]) => sh.shape(rotAt(box(-2.6, -40, 2.6, 0), 98 + dx, -118, a), c, { w: .7 })); sh.shape([[88, -134, 1], [110, -134, 1], [107, -108, 1], [91, -108, 1]], CREAM); sh.line([[90, -126], [109, -126]], { w: 1.4, col: ROSE });
  if (on.includes('Laptop') && busy) { sh.shape([[-36, -124, 1], [52, -124, 1], [60, -102, 1], [-38, -102, 1]], '#dfe5e9'); sh.shape(box(-38, -102, 60, -98), GREY, { w: .8 }); sh.fill([[2, -113], [8, -117], [14, -113], [19, -117, 1], [20, -109, 1], [14, -112], [8, -109]], BLUE); } else if (on.includes('Laptop')) put(sh, DESK[0], DESK[1], DESK[2], () => laptopBack(sh));
  if (on.includes('Journal')) { sh.shape([[-80, -112, 1], [-44, -112, 1], [-46, -100, 1], [-86, -100, 1]], '#c33d4c'); sh.shape([[-86, -100, 1], [-46, -100, 1], [-46, -95, 1], [-86, -95, 1]], '#fffdf6', { w: .8 }); sh.line([[-76, -104], [-54, -110]], { w: 2.6 }); sh.line([[-76, -104], [-54, -110]], { w: 1.3, col: YEL }); }
}
const ROOMS = {
  'Living room': { price: 0, floor: 'wood', labels: ['Seat', 'Corner', 'Wall'], start: ['Mint stripes', 'Red rug'], left: {
    'Purple armchair': [0, sh => armchair(sh, '#9a83dc', '#c6b8f0')],
    'Floor cushion': [0, sh => { sh.shape([[-258, -34], [-246, -62], [-190, -70], [-136, -62], [-122, -34], [-140, -18], [-240, -18]], YEL); sh.line([[-244, -42], [-190, -50], [-136, -42]], { w: .8 }); sh.dot(-190, -58, 4); }],
    'Pink armchair': [60, sh => armchair(sh, PINK, '#fbc6d8')],
    'Blue sofa': [80, sh => { legs(sh, [-268, -54], -30, 16); sh.shape([[-276, -70, 1], [-274, -186], [-254, -204], [-68, -204], [-48, -186], [-46, -70, 1]], BLUE); sh.line([[-161, -202], [-161, -92]]); sh.shape(box(-254, -92, -68, -66), '#86aef5'); sh.shape(box(-254, -68, -68, -28), BLUE); [-268, -54].forEach(x => sh.shape([[x - 18, -28, 1], [x - 19, -118], [x, -134], [x + 19, -118], [x + 18, -28, 1]], BLUE)); }],
  }, right: {
    'Pot plant': [0, sh => potted(sh, 214, -20, RED, 1.15)],
    'Floor lamp': [40, sh => { sh.shape([[180, -20], [214, -32], [248, -20], [214, -12]], DARK); sh.shape(box(210, -190, 218, -24), DARK); sh.add('<path d="M170 -190L258 -190L282 -48L146 -48Z" fill="#fff3b0" opacity="0.35"/>'); sh.shape([[192, -258, 1], [236, -258, 1], [262, -188, 1], [166, -188, 1]], YEL); sh.line([[178, -200], [250, -200]], { col: CORAL, w: 1.2 }); }],
    'Cat tree': [120, sh => { sh.shape(box(134, -34, 268, -16), '#d9b98c'); [[160, -120, -34], [236, -204, -34]].forEach(([x, a, b]) => { const P = box(x - 11, a, x + 11, b); sh.fill(P, '#e9cfa0'); sh.inside(P, () => { for (let y = a; y < b; y += 11) sh.line([[x - 14, y + 5], [x + 14, y]], { col: WOOD, w: .7 }); }); sh.line(P, { closed: true }); }); sh.shape(box(124, -134, 212, -118), MINT); sh.shape(box(184, -220, 274, -204), MINT); sh.shape([[194, -220, 1], [194, -252], [230, -270], [266, -252], [266, -220, 1]], MINT); sh.oval(230, -238, 16, 17, DARK); sh.line([[140, -118], [138, -88]], { w: .7 }); sh.oval(138, -80, 9, 9, ROSE); }],
  }, art: {
    'Fish picture': [0, sh => frame(sh, RED, () => fish(sh, B, -188, -318, -.08))],
    'Wall clock': [30, sh => { sh.oval(-186, -318, 52, 52, YEL); sh.oval(-186, -318, 40, 40, '#fff', { w: .9 }); each(12, i => { const a = i / 12 * TAU; sh.dot(-186 + Math.cos(a) * 32, -318 + Math.sin(a) * 32, i % 3 ? 1.6 : 3); }); sh.line([[-186, -318], [-186, -342]], { w: 1.2 }); sh.line([[-186, -318], [-168, -310]], { w: 1.2 }); [-1, 1].forEach(d => sh.shape([[-186 + d * 44, -346, 1], [-186 + d * 42, -376, 1], [-186 + d * 18, -364, 1]], YEL)); }],
    'Bookshelf': [50, sh => { shelf(sh); [[-250, 20, 58, ROSE], [-229, 16, 66, BLUE], [-212, 22, 52, YEL], [-189, 15, 62, GREEN]].forEach(([x, w, h, c]) => { sh.shape(box(x, -282 - h, x + w, -282), c, { w: .9 }); sh.line([[x + 4, -282 - h + 12], [x + w - 4, -282 - h + 12]], { col: '#fff', w: .8 }); }); sh.shape(rotAt(box(-9, -56, 9, 0), -158, -284, .28), LILAC, { w: .9 }); }],
  }, fixed: (sh, n) => { bigWindow(sh, n, -94, -446, 262, -142); hang(sh, 214, -334, -920, .86, YEL); plant(sh, 'succulent', -14, -144, .74, CORAL); }, over: coffeeTable },

  Kitchen: { price: 0, floor: 'cream', labels: ['Fridge', 'Cooker', 'Wall'], start: ['Lemon checks', 'Checked mat'], left: {
    'White fridge': [0, sh => fridge(sh, '#ffffff', DARK, () => { sh.shape(rotAt(box(-14, -16, 14, 16), -216, -204, -.1), '#fff3b0', { w: .7 }); sh.dot(-217, -222, 4, ROSE); })],
    'Mint fridge': [80, sh => fridge(sh, MINT, '#ffffff', () => { sh.fill(heart(-214, -206, 13), ROSE); sh.fill(star(-190, -130, 13), YEL); sh.fill(star(-226, -96, 9), '#fff'); })],
    'Fish fridge': [120, sh => fridge(sh, BLUE, YEL, () => { group(sh, 'translate(-206 -110) scale(.95)', () => fish(sh, B, 0, 0, -.5)); each(5, i => sh.oval(-244 + i * 18, -204 + (i % 2) * 14, 6, 6, SKY, { w: .6 })); })],
  }, right: {
    'Plain stove': [0, sh => { stove(sh, CREAM, GREY); pot(sh, 214, -128, GREY); }],
    'Red range': [90, sh => { stove(sh, RED, DARK, () => sh.shape(box(118, -186, 256, -128), CORAL)); sh.line([[130, -156], [244, -156]], { col: '#fff', w: 1 }); pot(sh, 152, -128, YEL); pot(sh, 222, -128, MINT); }],
    'Noodle stand': [120, sh => { [126, 254].forEach(x => sh.shape(box(x - 5, -226, x + 5, -100), DWOOD, { w: .8 })); sh.shape(box(110, -110, 270, -26), WOOD); sh.line([[110, -68], [270, -68]], { w: .7 }); const P = [[104, -258, 1], [276, -258, 1], [286, -216, 1], [94, -216, 1]]; sh.fill(P, '#fff'); sh.inside(P, () => { each(6, i => sh.fill(box(92 + i * 34, -262, 109 + i * 34, -210), ROSE)); }); sh.line(P, { closed: true }); each(6, i => sh.shape([[94 + i * 32, -216, 1], [100 + i * 32, -202], [110 + i * 32, -198], [120 + i * 32, -202], [126 + i * 32, -216, 1]], i % 2 ? '#fff' : ROSE, { w: .8 })); pot(sh, 160, -110, GREY); sh.shape([[204, -132, 1], [250, -132, 1], [240, -110, 1], [214, -110, 1]], RED); [-6, 4, 14].forEach(x => sh.line([[222 + x, -132], [219 + x, -140], [226 + x, -145]], { col: YEL, w: 1.4 })); }],
  }, art: {
    'Hanging pans': [0, sh => { sh.line([[-258, -368], [-114, -368]], { w: 1.8 }); [[-232, 20, ROSE], [-184, 24, GREY], [-138, 17, BLUE]].forEach(([x, r, c]) => { sh.line([[x, -366], [x, -320]], { w: 1.6 }); sh.oval(x, -320 + r, r, r, c); sh.oval(x, -320 + r, r * .65, r * .65, null, { w: .6 }); }); }],
    'Cat calendar': [30, sh => { sh.shape(box(-232, -378, -140, -258), '#fff'); sh.shape(box(-232, -378, -140, -320), PINK); group(sh, 'translate(-187 -304) scale(.24)', () => drawCat(sh, 'Tuxedo', 'None', 1, { blink: false, face: 'Smug' })); sh.fill(box(-230, -318, -142, -260), '#fff'); sh.line(box(-232, -378, -140, -258), { closed: true }); sh.line([[-232, -320], [-140, -320]]); each(12, i => sh.dot(-219 + (i % 4) * 22, -306 + Math.floor(i / 4) * 17, 4.5, i === 6 ? ROSE : GREY)); }],
    'Spice shelf': [50, sh => { shelf(sh, -340); shelf(sh, -274); [[-248, ROSE], [-218, YEL], [-188, GREEN], [-158, '#ffb14a']].forEach(([x, c], i) => { jar(sh, x, -340, 22, 24, c, DWOOD); jar(sh, x + 2, -274, 20, 28 - (i % 2) * 6, [BLUE, '#fff', PINK, LILAC][i], DARK); }); }],
  }, fixed: (sh, n) => { bigWindow(sh, n, -88, -440, 262, -206, '#fff', ROSE); plant(sh, 'herb', 84, -208, .8, '#fff'); plant(sh, 'herb', -62, -208, .72, YEL); }, chair: sh => chair(sh, -10, -4, WOOD, BLUE) },

  'Coffee corner': COFFEE,

  'Laundry room': { price: 0, floor: 'blue', labels: ['Washer', 'Corner', 'Wall'], start: ['Sky tiles', 'Bath mat'], left: {
    'White washer': [0, sh => { washer(sh, -262, -20, '#fff', BLUE); jar(sh, -250, -136, 26, 26, BLUE, '#fff'); }],
    'Pink washer': [70, sh => { washer(sh, -262, -20, PINK, '#fff'); sh.shape([[-240, -136, 1], [-236, -158], [-196, -164], [-160, -156], [-154, -136, 1]], '#fff'); sh.line([[-236, -148], [-158, -147]], { col: ROSE, w: 1 }); }],
    'Washer tower': [120, sh => { washer(sh, -262, -20, MINT, '#fff'); washer(sh, -262, -138, YEL, '#fff'); }],
  }, right: {
    'Wicker basket': [0, sh => { sh.shape([[158, -112], [184, -134], [214, -126], [246, -132], [262, -108]], '#8fd0ea'); sh.shape([[196, -110], [214, -132], [250, -120], [258, -106]], PINK); sh.shape([[148, -108, 1], [268, -108, 1], [256, -20, 1], [160, -20, 1]], '#e9c188'); [-88, -66, -44].forEach(y => sh.line([[152, y], [264, y]], { w: .6 })); each(5, i => sh.line([[168 + i * 20, -106], [171 + i * 18, -22]], { w: .6 })); }],
    'Ironing board': [50, sh => { sh.line([[150, -20], [238, -112]], { w: 1.8, col: '#8d99a3' }); sh.line([[240, -20], [156, -112]], { w: 1.8, col: '#8d99a3' }); sh.shape([[112, -118], [140, -128], [270, -128, 1], [270, -108, 1], [140, -108]], CORAL); each(4, i => sh.dot(160 + i * 28, -118, 4, '#fff')); sh.shape([[196, -130, 1], [204, -156], [252, -156, 1], [256, -130, 1]], BLUE); sh.line([[212, -160], [216, -176], [246, -176], [248, -160]], { w: 1.8 }); }],
    'Drying rack': [60, sh => { [[128, 176], [212, 260]].forEach(([a, b]) => { sh.line([[a, -20], [b, -190]], { w: 1.4, col: '#8d99a3' }); sh.line([[b, -20], [a, -190]], { w: 1.4, col: '#8d99a3' }); }); [-190, -150].forEach(y => sh.line([[122, y], [268, y]], { w: 1.3, col: '#8d99a3' })); sh.shape([[136, -192, 1], [176, -192, 1], [174, -122, 1], [138, -122, 1]], YEL); sh.shape([[190, -192, 1], [230, -192, 1], [230, -140, 1], [190, -140, 1]], PINK); sock(sh, 248, -160, BLUE, .9); }],
  }, art: {
    'Soap shelf': [0, sh => { shelf(sh); jar(sh, -248, -282, 34, 44, BLUE, '#fff'); jar(sh, -206, -282, 26, 30, PINK, '#fff'); jar(sh, -172, -282, 34, 52, '#fff', ROSE); sh.fill(star(-155, -308, 11), YEL); [[-226, -350, 9], [-206, -364, 6], [-240, -372, 5]].forEach(([x, y, r]) => sh.oval(x, y, r, r, '#e8f7fd', { w: .6 })); }],
    'Duck poster': [30, sh => frame(sh, BLUE, () => { sh.fill(box(-240, -292, -130, -268), '#7db8e6'); sh.shape([[-226, -304], [-210, -322], [-190, -316], [-184, -340], [-164, -348], [-150, -334], [-154, -314], [-160, -290], [-200, -284]], YEL); sh.shape([[-152, -334], [-134, -328], [-152, -322]], '#ff9a3c', { w: .8 }); sh.dot(-166, -334, 3.5); })],
    'Sock line': [40, sh => { sh.line([[-272, -372], [-186, -352], [-100, -372]], { w: .9 }); [[-246, ROSE, -.08], [-206, BLUE, .05], [-166, GREEN, -.05], [-128, PURPLE, .08]].forEach(([x, c, a]) => { sock(sh, x, -322, c, 1, a); sh.shape(box(x - 3, -362, x + 3, -348), WOOD, { w: .6 }); }); }],
  }, fixed: (sh, n) => { roundWindow(sh, n, 88, -292, 140); hang(sh, 232, -352, -920, .72, '#fff'); } },

  Bedroom: { price: 0, floor: 'dark', labels: ['Bed', 'Wardrobe', 'Wall'], start: ['Lilac dots', 'Cloud rug'], left: {
    'Wooden bed': [0, sh => bed(sh, 'Wooden bed', WOOD)],
    'Blue bed': [70, sh => bed(sh, 'Blue bed', '#ffffff')],
    'Four-poster': [140, sh => { bed(sh, 'Four-poster', DWOOD); [-260, 73].forEach(x => { sh.shape(box(x - 6, -262, x + 6, -120), DWOOD); sh.shape(rotAt([[-11, 0], [0, -12], [11, 0], [0, 11]], x, -270, 0), YEL); }); sh.shape(box(-268, -262, 81, -246), DWOOD); each(10, i => sh.shape([[-258 + i * 33, -246, 1], [-254 + i * 33, -230], [-242 + i * 33, -224], [-230 + i * 33, -230], [-226 + i * 33, -246, 1]], PINK, { w: .8 })); sh.shape([[-254, -240, 1], [-222, -240, 1], [-228, -180], [-254, -130, 1]], PINK); }],
  }, right: {
    'Plain wardrobe': [0, sh => closet(sh, WOOD)],
    'Rainbow wardrobe': [80, sh => closet(sh, '#fff', () => [ROSE, '#ffb14a', YEL, '#6fc48a', BLUE, LILAC].forEach((c, i) => sh.fill(box(100, -236 + i * 35, 270, -201 + i * 35), c)))],
    'Moon wardrobe': [110, sh => closet(sh, '#3d4a86', () => { sh.dot(152, -178, 24, YEL); sh.dot(163, -186, 22, '#3d4a86'); [[222, -200, 9], [236, -150, 6], [210, -96, 8], [140, -80, 7], [160, -120, 5], [240, -60, 9]].forEach(([x, y, r]) => sh.fill(star(x, y, r), '#ffe88f')); })],
  }, art: {
    'Cat portrait': [0, sh => frame(sh, YEL, () => { sh.fill(box(-240, -370, -130, -268), SKY); group(sh, 'translate(-186 -262) scale(.36)', () => drawCat(sh, 'Smoke', 'None', 1, { blink: false, face: 'Smug' })); })],
    'String lights': [40, sh => { const P = [[-268, -372], [-230, -330], [-186, -318], [-142, -332], [-104, -372]]; sh.line(P, { w: .9 }); [[-256, -354], [-232, -332], [-206, -321], [-180, -318], [-154, -326], [-128, -343], [-112, -362]].forEach(([x, y], i) => { sh.oval(x, y + 12, 8, 10, [YEL, ROSE, MINT, BLUE][i % 4], { w: .8 }); }); }],
    'Paper moon': [40, sh => { sh.line([[-186, -410], [-186, -372]], { w: .7 }); sh.shape([[-168, -376], [-206, -372], [-232, -338], [-226, -296], [-190, -268], [-156, -276, 1], [-184, -298], [-194, -330], [-184, -360]], YEL); sh.line([[-212, -328], [-205, -324], [-198, -328]], { w: .8 }); [[-150, -340, 12], [-134, -300, 8]].forEach(([x, y, r]) => sh.shape(star(x, y, r), '#fff', { w: .7 })); }],
  }, fixed: (sh, n) => archWindow(sh, n, -92, 262, -226, -330, -452), over: sh => plant(sh, 'trail', 240, -217, .56, CORAL) },

  Gym: { price: 0, floor: 'rubber', labels: ['Kit', 'Corner', 'Wall'], start: ['Peach bands', 'Yoga mat'], left: {
    'Dumbbell rack': [0, sh => { [-256, -124].forEach(x => sh.shape(box(x - 6, -132, x + 6, -18), DARK)); [[-104, ROSE, BLUE], [-52, YEL, GREEN]].forEach(([y, a, b]) => { sh.shape(box(-264, y, -116, y + 10), GREY); bell(sh, -224, y - 13, .9, a); bell(sh, -156, y - 13, .9, b); }); }],
    'Punch bag': [80, sh => { sh.shape([[-250, -18], [-190, -30], [-130, -18], [-190, -10]], DARK); sh.shape(box(-250, -262, -240, -20), DARK); sh.shape(box(-250, -264, -182, -254), DARK); sh.line([[-190, -254], [-190, -232]], { w: 1.4 }); sh.shape([[-216, -226, 1], [-190, -234], [-164, -226, 1], [-160, -92], [-168, -72], [-212, -72], [-220, -92]], RED); sh.line([[-218, -190], [-162, -190]], { col: '#fff', w: 1.8 }); sh.line([[-219, -110], [-161, -110]], { col: '#fff', w: 1.8 }); paw(sh, -190, -150, 17, '#fff'); }],
    'Climbing wall': [130, sh => { const P = [[-274, -18, 1], [-268, -250, 1], [-112, -250, 1], [-96, -18, 1]]; sh.shape(P, '#d9b98c'); [[-244, -222, ROSE], [-196, -232, BLUE], [-144, -216, YEL], [-222, -180, GREEN], [-166, -172, LILAC], [-248, -138, YEL], [-196, -128, ROSE], [-136, -132, MINT], [-228, -88, BLUE], [-164, -82, '#ffb14a'], [-248, -46, GREEN], [-190, -44, YEL], [-128, -48, ROSE]].forEach(([x, y, c], i) => sh.shape([[x - 13, y + 4], [x - 6, y - 11], [x + 8, y - 9 - i % 3], [x + 14, y + 3], [x + 2, y + 11]], c, { w: .9 })); }],
  }, right: {
    'Gym ball': [0, sh => { sh.oval(210, -72, 54, 54, CORAL); sh.line([[164, -88], [210, -76], [256, -90]], { w: .8 }); sh.line([[160, -64], [210, -50], [260, -66]], { w: .8 }); sh.line([[182, -108], [174, -96]], { col: '#fff', w: 1.8 }); }],
    'Water cooler': [50, sh => { sh.shape(box(174, -134, 246, -20), '#fff'); sh.shape(box(186, -112, 234, -78), GREY); [[198, ROSE], [220, BLUE]].forEach(([x, c]) => sh.shape(box(x - 6, -112, x + 6, -98), c, { w: .8 })); sh.shape([[182, -146], [180, -206], [194, -222], [226, -222], [240, -206], [238, -146], [222, -134, 1], [198, -134, 1]], SKY); sh.line([[182, -186], [210, -180], [239, -188]], { col: BLUE, w: 1 }); [[200, -160], [222, -170]].forEach(([x, y]) => sh.oval(x, y, 5, 5, '#fff', { w: .5 })); }],
    'Trophy stand': [100, sh => { [[128, 172, -56, GREY, '3'], [172, 220, -104, YEL, '1'], [220, 264, -76, '#e0a36a', '2']].forEach(([a, b, y, c], i) => { sh.shape(box(a, y, b, -18), CREAM); sh.fill(star((a + b) / 2, (y - 18) / 2, 11), c); const m = (a + b) / 2, s = i === 1 ? 1.25 : .95, q = p => p.map(v => [m + v[0] * s, y + v[1] * s, v[2]]); [-1, 1].forEach(d => sh.line(q([[d * 14, -50], [d * 25, -46], [d * 20, -32], [d * 10, -30]]), { w: 1 })); sh.shape(q([[-16, -56, 1], [16, -56, 1], [12, -30], [4, -20], [4, -8, 1], [12, 0, 1], [-12, 0, 1], [-4, -8, 1], [-4, -20], [-12, -30]]), c); }); }],
  }, art: {
    'Big mirror': [0, sh => { sh.shape(box(-254, -380, -118, -262), WOOD); const P = box(-243, -369, -129, -273); sh.fill(P, '#e3f2f8'); sh.inside(P, () => { [[-240, 22], [-190, 10]].forEach(([x, w]) => sh.fill([[x, -262, 1], [x + 90, -380, 1], [x + 90 + w, -380, 1], [x + w, -262, 1]], '#fff')); }); sh.line(P, { closed: true, w: .8 }); }],
    'Muscle poster': [30, sh => frame(sh, PURPLE, () => { sh.fill(box(-240, -370, -130, -268), YEL); group(sh, 'translate(-186 -268) scale(.33)', () => drawCat(sh, 'Marmalade', 'Gym kit', 1, { blink: false, face: 'Fierce', S: [[-74, -84], [76, -84]], L: [-112, -150], R: [116, -150], bend: [40, -40] })); })],
    'Medals': [40, sh => { sh.shape(box(-256, -372, -116, -362), WOOD); [[-236, ROSE, YEL], [-204, BLUE, GREY], [-168, GREEN, '#e0a36a'], [-136, PURPLE, YEL]].forEach(([x, c, m], i) => { const y = -310 + (i % 2) * 12; sh.shape([[x - 11, -362, 1], [x + 11, -362, 1], [x + 4, y, 1], [x - 4, y, 1]], c, { w: .8 }); sh.oval(x, y + 14, 15, 15, m); sh.fill(star(x, y + 14, 8), '#fff'); }); }],
  }, fixed: (sh, n) => { bigWindow(sh, n, -92, -440, 262, -158); hang(sh, 226, -340, -920, .78, YEL); } },

  Attic: ATTIC,
};

// ---------- windows, floors and the doorway between rooms ----------
// The weather outside the windows: sun, wind, rain or snow.
let air = 'sun'; const grey = () => air === 'rain' || air === 'snow', heaven = night => air === 'rain' ? night ? '#333e69' : '#b3c3cf' : air === 'snow' ? night ? '#55619a' : '#d0dde7' : night ? '#3d4a86' : SKY, CLOUD = night => air === 'rain' ? night ? '#465289' : '#94a7b6' : air === 'snow' ? night ? '#6d79ad' : '#eef3f7' : '#ffffff';
const land = (night, near) => air === 'snow' ? near ? night ? '#a9b9d4' : '#ffffff' : night ? '#93a8c8' : '#edf4f9' : near ? night ? '#274b47' : '#5fae66' : night ? '#2f5a55' : '#7cc47f';
// What is coming down, between x0 and x1, for h above y.
const falling = (sh, night, x0, x1, y, h, k = 1) => { if (!grey()) return; const n = Math.round((x1 - x0) * h / (air === 'rain' ? 900 : 760) / k), r = i => (Math.abs(Math.sin(i * 12.9898) * 43758.5)) % 1; each(n, i => { const x = x0 + r(i + 1) * (x1 - x0), q = y - r(i + 71) * h; if (air === 'rain') sh.line([[x, q], [x - 5 * k, q + 17 * k]], { w: .9 * k, col: night ? '#8fa6dc' : '#ffffffd0' }); else sh.dot(x, q, (1.8 + r(i + 9) * 2) * k, '#ffffff'); }); };
function sky(sh, night, x, y) {   // seen through a window whose middle is x, y
  if (grey()) [[-34, -22, 1.5], [30, -30, 1.7], [4, 6, 1.2]].forEach(([a, b, q]) => sh.fill([[x + a - 30 * q, y + b], [x + a - 18 * q, y + b - 13 * q], [x + a, y + b - 17 * q], [x + a + 18 * q, y + b - 11 * q], [x + a + 30 * q, y + b], [x + a, y + b + 5]], CLOUD(night)));
  else if (night) { sh.dot(x + 28, y - 34, 17, '#fff3b0'); sh.dot(x + 36, y - 39, 15, '#3d4a86'); [[-42, -40], [-18, 8], [14, 22], [48, 8], [-46, 30]].forEach(([a, b]) => sh.fill(star(x + a, y + b, 5), '#fff3b0')); }
  else { sh.oval(x + 40, y - 40, 18, 18, YEL, { w: .8 }); [[-34, 0, 1], [24, 30, .8]].forEach(([a, b, q]) => sh.fill([[x + a - 30 * q, y + b], [x + a - 18 * q, y + b - 15 * q], [x + a, y + b - 19 * q], [x + a + 18 * q, y + b - 12 * q], [x + a + 30 * q, y + b], [x + a, y + b + 5]], '#ffffff')); }
}
const hills = (sh, night, x0, x1, y) => { sh.fill([[x0 - 10, y - 18], [x0 + 26, y - 36], [(x0 + x1) / 2, y - 24], [x1 - 30, y - 40], [x1 + 10, y - 22], [x1 + 10, y + 10, 1], [x0 - 10, y + 10, 1]], land(night)); falling(sh, night, x0, x1 + 8, y + 6, 280); };
// The living room's window: three panes wide.
function bigWindow(sh, night, x0, y0, x1, y1, cloth, trim) {
  const P = box(x0, y0, x1, y1), w = x1 - x0, my = y0 + (y1 - y0) * .42; sh.fill(P, heaven(night));
  sh.inside(P, () => { group(sh, `translate(${f1(x0 + w * .42)} ${f1(y0 + 126)}) scale(1.35)`, () => sky(sh, night, 0, 0)); if (!night && !grey()) group(sh, `translate(${f1(x0 + w * .78)} ${f1(y0 + 74)})`, () => sh.fill([[-40, 14], [-24, -4], [0, -10], [26, 0], [40, 14], [0, 18]], '#ffffff')); hills(sh, night, x0, x1, y1 - 14); sh.fill([[x0 - 10, y1 - 26], [x0 + 70, y1 - 30], [x0 + 170, y1 - 14], [x1 + 10, y1 - 24], [x1 + 10, y1 + 10, 1], [x0 - 10, y1 + 10, 1]], land(night, true)); });
  sh.line(P, { closed: true, w: 1.6 }); [1, 2].forEach(i => sh.line([[x0 + w * i / 3, y0], [x0 + w * i / 3, y1]], { w: 1.1 })); sh.line([[x0, my], [x1, my]], { w: 1.1 }); sh.shape(box(x0 - 14, y1 - 2, x1 + 14, y1 + 13), CREAM);
  if (cloth) [-1, 1].forEach(d => { const e = d < 0 ? x0 - 8 : x1 + 8, m = lerp(y0, y1, .62); sh.shape([[e, y0 - 10, 1], [e - d * 66, y0 - 10, 1], [e - d * 50, lerp(y0, y1, .3)], [e - d * 24, m], [e - d * 30, y1 - 8, 1], [e, y1 - 6, 1]], cloth); sh.line([[e - d * 24, m], [e, m + 4]], { col: trim, w: 2 }); sh.line([[e - d * 34, y0 + 10], [e - d * 24, lerp(y0, y1, .34)]], { w: .6 }); });
}
const view = (sh, night, x0, x1, y0, y1) => { const w = x1 - x0, m = (y0 + y1) / 2; group(sh, `translate(${f1(x0 + w * .52)} ${f1(m - 2)}) scale(1.35)`, () => sky(sh, night, 0, 0)); if (!night && !grey()) group(sh, `translate(${f1(x0 + w * .2)} ${f1(m - 40)})`, () => sh.fill([[-40, 14], [-24, -4], [0, -10], [26, 0], [40, 14], [0, 18]], '#ffffff')); hills(sh, night, x0, x1, y1 - 12); sh.fill([[x0 - 10, y1 - 22], [x0 + 70, y1 - 28], [x0 + w * .55, y1 - 12], [x1 + 10, y1 - 22], [x1 + 10, y1 + 10, 1], [x0 - 10, y1 + 10, 1]], land(night, true)); };
// The coffee corner's: one wide pane, like a cafe, with a row of small ones along the top.
function shopWindow(sh, night, x0, y0, x1, y1) {
  const P = box(x0, y0, x1, y1), my = y0 + (y1 - y0) * .3; sh.shape(box(x0 - 11, y0 - 11, x1 + 11, y1 + 2), DWOOD); sh.fill(P, heaven(night)); sh.inside(P, () => { view(sh, night, x0, x1, my, y1); });
  sh.line(P, { closed: true, w: 1.3 }); sh.line([[x0, my], [x1, my]], { w: 1.4 }); [1, 2, 3, 4].forEach(i => sh.line([[lerp(x0, x1, i / 5), y0], [lerp(x0, x1, i / 5), my]])); sh.line([[(x0 + x1) / 2, my], [(x0 + x1) / 2, y1]]); sh.shape(box(x0 - 16, y1 - 2, x1 + 16, y1 + 12), WOOD);
}
// The bedroom's: a wide arch.
function archWindow(sh, night, x0, x1, y1, shoulder, peak) {
  const m = (x0 + x1) / 2, arch = g => { const r = (x1 - x0) / 2 + g, h = shoulder - peak + g, P = [[m - r, y1, 1]]; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); P.push([m + Math.cos(a) * r, shoulder - Math.sin(a) * h]); } return [...P, [m + r, y1, 1]]; }, P = arch(0), up = x => shoulder - (shoulder - peak) * Math.sqrt(1 - ((x - m) / ((x1 - x0) / 2)) ** 2);
  sh.shape(arch(11), CREAM); sh.fill(P, heaven(night)); sh.inside(P, () => view(sh, night, x0, x1, shoulder - 30, y1)); sh.line(P, { closed: true, w: 1.3 });
  [.25, .5, .75].map(k => lerp(x0, x1, k)).forEach(x => sh.line([[x, up(x)], [x, y1]])); sh.line([[x0, shoulder], [x1, shoulder]]); sh.shape(box(x0 - 20, y1, x1 + 14, y1 + 13), CREAM);
}
// The attic's big window, pointed at the top like the roof. The sill runs along y1.
function gable(sh, night, x0, x1, y1, shoulder, peak) {
  const m = (x0 + x1) / 2, P = [[x0, y1, 1], [x0, shoulder, 1], [m, peak, 1], [x1, shoulder, 1], [x1, y1, 1]], a = (x1 - x0) / 6;
  sh.shape([[x0 - 11, y1, 1], [x0 - 11, shoulder - 6, 1], [m, peak - 14, 1], [x1 + 11, shoulder - 6, 1], [x1 + 11, y1, 1]], CREAM);
  sh.fill(P, heaven(night)); sh.inside(P, () => { group(sh, `translate(${m} ${(y1 + shoulder) / 2 - 8}) scale(1.25)`, () => sky(sh, night, 0, 0)); hills(sh, night, x0, x1, y1); });
  sh.line(P, { closed: true, w: 1.4 }); [-1, 1].forEach(d => sh.line([[m + d * a, y1], [m + d * a, shoulder + (peak - shoulder) * 2 / 3]])); sh.line([[x0, shoulder], [x1, shoulder]]); sh.line([[x0, (y1 + shoulder) / 2 + 4], [x1, (y1 + shoulder) / 2 + 4]]);
  sh.shape(box(x0 - 22, y1, x1 + 22, y1 + 15), CREAM);
}
function roundWindow(sh, night, x, y, r) {
  const C = r => Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 16 * TAU) * r, y + Math.sin(i / 16 * TAU) * r]), P = C(r); sh.shape(C(r + 13), CREAM); sh.fill(P, heaven(night)); sh.inside(P, () => view(sh, night, x - r, x + r, y - r * .8, y + r * .84)); sh.line(P, { closed: true }); sh.line([[x, y - r], [x, y + r]]); sh.line([[x - r, y], [x + r, y]]);
}
const FLOORS = { wood: ['#e3a861', '#cf9048'], dark: ['#b98258', '#9c6843'], cream: ['#fff3da', '#e5cfa4'], blue: ['#e4f1f6', '#a9cbd9'], rubber: ['#8b93a5', '#747c90'] };
function floor(sh, kind) {
  const [c, d] = FLOORS[kind]; sh.fill(box(-300, -48, 300, 370), c); const o = { col: d, w: 1 }, rows = [-48, -18, 18, 62, 116, 180, 256, 346];
  if (kind === 'rubber') { let i = 0; rows.slice(1).forEach((y, r) => { for (let x = -270 + (r % 2) * 40; x < 290; x += 80, i++) sh.dot(x + (i % 3) * 9, y - 8 + (i % 2) * 14, 2.6, i % 4 ? d : YEL); }); return; }
  rows.slice(1).forEach(y => sh.line([[-300, y], [300, y]], o));
  if (kind === 'cream' || kind === 'blue') for (let i = -8; i <= 8; i++) sh.line([[i * 58, -48], [i * 119, 370]], o); else rows.slice(1).forEach((y, r) => { for (let x = -240 + (r % 2) * 110; x < 290; x += 220) sh.line([[x, rows[r]], [x, y]], o); });
}
// A photo of two cats, in a frame on the wall where the picture goes. a is yours and b is the friend, each [cat, outfit].
const PHOTO = [[ROSE, SKY], [YEL, PINK], [BLUE, '#fff3b0'], [MINT, '#ffd9c2'], [LILAC, '#d8f0d0']];
function photo(sh, { a, b, i = 0 }) {
  const [c, back] = PHOTO[i % PHOTO.length]; frame(sh, c, () => {
    sh.fill(box(-240, -370, -130, -268), back); sh.shape([[-244, -262, 1], [-244, -288], [-186, -297], [-128, -286], [-128, -262, 1]], '#a9dc9f', { w: .8 });
    put(sh, -163, -262, .3, () => drawCat(sh, b[0], b[1], 1, { blink: false, face: 'Happy', turn: -.25, look: [-.3, 0], tail: false })); put(sh, -209, -258, .32, () => drawCat(sh, a[0], a[1], 1, { blink: false, face: 'Happy', turn: .25, look: [.3, 0], tail: false }));
  }); sh.fill(heart(-186, -376, 9), ROSE); sh.line(heart(-186, -376, 9), { closed: true, w: .7 });
}
function doorway(sh, x) {   // half of a wall seen end-on, with an opening the cat walks through
  const d = Math.sign(x), P = box(x - d * 15, -920, x + d * 30, -352); sh.fill(P, CREAM); sh.line([[x - d * 15, -920], [x - d * 15, -352, 1], [x + d * 30, -352]]); sh.fill(box(x - d * 7, -352, x + d * 20, -46), '#fffaf0'); sh.line([[x - d * 7, -352], [x - d * 7, -46]], { w: .9 }); sh.fill([[x - d * 7, -48, 1], [x + d * 20, -48, 1], [x + d * 20, 370, 1], [x - d * 32, 370, 1]], '#fffaf0'); sh.line([[x - d * 7, -48], [x - d * 32, 370]], { w: .9 });
}
const SPOTS = ['walls', 'rug', 'left', 'right', 'art'];
const start = n => { const r = ROOMS[n]; return { walls: r.start[0], rug: r.start[1], left: Object.keys(r.left)[0], right: Object.keys(r.right)[0], art: Object.keys(r.art)[0] }; };
const things = (n, spot) => spot === 'walls' ? WALLS : spot === 'rug' ? RUGS : ROOMS[n][spot];
function room(sh, name, night, set, mini, things_on = [], pic) {   // mini: for the whole-house view, where walls are drawn round it
  const s = { ...start(name), ...(set || {}) }, put = k => (things(name, k)[s[k]] || Object.values(things(name, k))[0])[1](sh);
  put('walls'); floor(sh, ROOMS[name].floor); sh.shape(box(-310, -62, 310, -46), CREAM); ROOMS[name].fixed(sh, night); if (pic) photo(sh, pic); else put('art'); put('left'); put('right'); if (ROOMS[name].over) ROOMS[name].over(sh); put('rug'); if (ROOMS[name].chair) ROOMS[name].chair(sh); if (ROOMS[name].desk) { office(sh); desk(sh, things_on); } if (!mini) { doorway(sh, -280); doorway(sh, 280); }
}
// The attic as the house view shows it: under the point of the roof. P is the shape of the roof's inside, in room units.
function loft(sh, night, set, P, on = []) {
  const s = { ...start('Attic'), ...(set || {}) }, get = k => things('Attic', k)[s[k]] || Object.values(things('Attic', k))[0];
  sh.inside(P, () => { group(sh, 'scale(2.2 1)', () => get('walls')[1](sh)); sh.fill(box(-700, -48, 700, 200), FLOORS.wood[0]); sh.line([[-700, -48], [700, -48]], { w: .9 }); gable(sh, night, -130, 130, -136, -264, -346); office(sh); desk(sh, on); get('left')[1](sh); get('right')[1](sh); hang(sh, 196, -214, -920, .8, YEL); plant(sh, 'tulips', -330, -14, 1, YEL); plant(sh, 'succulent', -398, -14, .9, BLUE); plant(sh, 'herb', 330, -14, 1, ROSE); plant(sh, 'succulent', 402, -14, .9, CORAL); });
}
// The outside of the house, in points. rooms are [x, y, w, h]; roof is the inside of the attic; w is the whole width.
function outside(sh, o) {
  const BR = '#c08a55', bw = o.bar, R = o.roof, xs = o.rooms.map(r => r[0]), x0 = Math.min(...xs) - bw, x1 = Math.max(...o.rooms.map(r => r[0] + r[2])) + bw, y1 = Math.max(...o.rooms.map(r => r[1] + r[3])) + bw, eave = R[0][1] + bw, up = R[1][1] - bw * 1.5, mx = R[1][0], lip = bw * 1.6;
  if (o.part === 'back') {
    sh.shape([[x1 - 62, eave - 20, 1], [x1 - 62, up + 12, 1], [x1 - 68, up + 12, 1], [x1 - 68, up - 4, 1], [x1 - 26, up - 4, 1], [x1 - 26, up + 12, 1], [x1 - 32, up + 12, 1], [x1 - 32, eave - 4, 1]], '#a9693c');
    sh.shape(box(x0, eave - 6, x1, y1), BR); sh.shape([[x0 - lip, eave, 1], [mx, up, 1], [x1 + lip, eave, 1]], BR); sh.fill([[x0 + 2, eave - 10, 1], [x1 - 2, eave - 10, 1], [x1 - 2, eave + 4, 1], [x0 + 2, eave + 4, 1]], BR);
    [[.2, .5], [.62, .3], [.4, .8], [.85, .62], [.1, .86], [.9, .16]].forEach(([a, b]) => { const y = eave + (y1 - eave) * b; [x0 + 3, x1 - bw + 3].forEach(x => sh.line([[x, y + a * 20], [x + bw - 7, y + a * 20]], { w: .6, col: '#a27040' })); });
  } else { o.rooms.forEach(([x, y, w, h]) => sh.line(box(x, y, x + w, y + h), { closed: true })); sh.line(R.map(p => [p[0], p[1], 1]), { closed: true }); if (air === 'snow') { const S = [[x0 - lip, eave - 1], [mx, up - 1, 1], [x1 + lip, eave - 1]]; sh.line(S, { w: 9 }); sh.line(S, { w: 7, col: '#f7fbfe' }); } }
}
// One thing by itself, for the shop. Wallpaper is shown as a swatch.
function thing(sh, name, spot, item) {
  if (spot === 'walls') { const P = box(-60, -190, 60, -70); sh.inside(P, () => WALLS[item][1](sh)); sh.line(P, { closed: true }); } else if (name === 'Bedroom' && spot === 'left') group(sh, 'translate(-104 -40) scale(.66)', () => things(name, spot)[item][1](sh)); else things(name, spot)[item][1](sh);
}
const VIEWS = { walls: [-64, -194, 128, 128], rug: [-222, -102, 444, 240], left: [-288, -290, 240, 290], right: [88, -290, 204, 290], art: [-280, -414, 188, 188] };

// ---------- mess. Each one sits on the floor with its middle at 0,0. ----------
// A dust bunny: a soft heap of fluff, made of round puffs, with loose hairs curling out of it. r is half its width.
function dust(sh, x, y, r, seed) {
  const k = r / 96, q = (a, b) => [x + a * 96 * k, y + b * 96 * k], w = Math.sin(seed * 2.1) * .02, big = r > 60;
  const puffs = [[-.66, -.24, .32], [.68, -.23, .31], [-.36, -.58, .36], [.36, -.6, .37], [0, -.78, .38], [-.2, -.22, .4], [.26, -.22, .4]];
  [[[-.5, -.8], [-.72, -1.02], [-.62, -1.2], [-.46, -1.1]], [[.5, -.86], [.64, -1.14], [.86, -1.12]], [[.9, -.3], [1.1, -.42], [1.18, -.26]], [[-.9, -.3], [-1.12, -.34], [-1.16, -.52]]].forEach((l, i) => sh.line(l.map(([a, b]) => q(a + w * i, b)), { w: big ? 1 : .8, col: '#8d879e' }));
  puffs.forEach(([a, b, c]) => { const p = q(a, b); sh.oval(p[0], p[1], c * r, c * r * .92, '#cdc8d4', { w: 2 }); });
  puffs.forEach(([a, b, c]) => { const p = q(a, b); sh.blob(p[0], p[1], c * r, c * r * .92, '#cdc8d4'); });
  puffs.slice(2, 5).forEach(([a, b, c]) => { const p = q(a - .05, b - .08); sh.blob(p[0], p[1], c * r * .62, c * r * .5, '#dedae3'); });
  [[[-.62, -.3], [-.5, -.42], [-.36, -.34], [-.42, -.22]], [[.1, -.5], [.26, -.62], [.42, -.5], [.3, -.38]], [[-.1, -.2], [.06, -.3], [.2, -.2]], ...(big ? [[[.52, -.2], [.66, -.32], [.8, -.2]], [[-.34, -.72], [-.2, -.86], [-.06, -.76]]] : [])].forEach(l => sh.line(l.map(([a, b]) => q(a, b)), { w: .8, col: '#a39db0' }));
}
const MESS = {
  laundry: sh => { sh.shape([[-62, 8], [-56, -18], [-26, -34], [4, -26], [30, -36], [58, -14], [62, 8], [0, 16]], '#8fd0ea'); sh.shape([[-20, 10], [-8, -20], [24, -30], [50, -8], [46, 12]], PINK); sh.line([[-46, -8], [-26, -16], [-14, -8]], { w: .7 }); sock(sh, -34, -20, ROSE, .85, -.5); sock(sh, 26, -18, GREEN, .8, .7); sock(sh, 74, 0, BLUE, .7, 1.5); },
  dishes: sh => { [[0, 6, 46], [4, -5, 42], [-3, -16, 44], [3, -27, 38]].forEach(([x, y, r], i) => { sh.oval(x, y, r, 9, i % 2 ? SKY : '#fff'); }); sh.shape([[-20, -34], [-4, -40], [14, -36], [24, -30], [12, -25], [-16, -26]], RED, { w: .7 }); sh.shape([[-42, -8, 1], [-46, 4], [-38, 8], [-32, -6, 1]], RED, { w: .6 }); sh.shape([[52, -28, 1], [84, -28, 1], [80, 10, 1], [56, 10, 1]], YEL); sh.line([[84, -20], [96, -16], [92, -2], [81, -2]]); sh.line([[-10, -40], [-30, -62]], { col: '#8d99a3', w: 1.6 }); },
  clean: sh => { dust(sh, -46, 10, 27, 1); dust(sh, 12, 13, 36, 2); dust(sh, 62, 10, 20, 3); [[-14, 16], [36, 18], [-78, 12], [86, 14]].forEach(([x, y]) => sh.dot(x, y, 2.6, '#a98a5f')); },
  bins: sh => { sh.shape([[-10, -62, 1], [-26, -80], [-8, -76], [2, -86], [12, -76], [28, -82], [12, -62, 1]], DARK); sh.shape([[-10, -62, 1], [12, -62, 1], [38, -40], [46, -4], [32, 12], [-32, 12], [-44, -4], [-34, -42]], DARK); sh.line([[-26, -34], [-32, -14], [-26, 0]], { col: '#7d7b8c', w: 1.2 }); sh.shape([[-14, -66, 1], [16, -66, 1], [15, -58, 1], [-13, -58, 1]], ROSE, { w: .8 }); sh.shape([[50, 10], [58, -10], [74, -14], [68, -4, 1], [84, -2], [76, 10]], YEL, { w: .8 }); sh.line([[-70, 8], [-58, -6]], { w: 1.4, col: GREEN }); },
  errand: sh => { sh.shape(box(-56, -46, 20, 12), '#d9a86c'); sh.line([[-56, -26], [20, -26]], { w: .7 }); sh.shape(box(-26, -46, -10, 12), '#f0cf9a', { w: .7 }); [[34, -2, .15, '#fff'], [48, 6, -.2, '#fff3d6']].forEach(([x, y, a, c]) => { sh.shape(rotAt(box(-26, -16, 26, 16), x, y, a), c); sh.line(rotAt([[-26, -16], [0, 3], [26, -16]], x, y, a), { w: .8 }); }); },
  // Bills, emails, forms, calls to make and studying all end up in the same heap of paper.
  papers: sh => { [[-44, 6, -.25, '#fff'], [36, 8, .3, SKY], [-6, -2, .06, '#fff'], [-20, -16, -.12, YEL], [14, -20, .16, '#fff']].forEach(([x, y, a, c], i) => { sh.shape(rotAt(box(-34, -20, 34, 20), x, y, a), c); if (i !== 3) [-9, 0, 9].forEach((q, j) => sh.line(rotAt([[-24, q], [20 - j * 9, q]], x, y, a), { w: .7, col: '#8f8ca0' })); }); sh.shape([[58, -8], [70, -22], [86, -14], [84, 4], [66, 8]], '#fff'); sh.line([[66, -8], [74, -4], [80, -12]], { w: .7 }); sh.oval(28, -26, 8, 8, ROSE, { w: .8 }); },
  groceries: sh => { sh.shape([[-34, -40, 1], [-44, -72], [-30, -76], [-18, -40, 1]], '#e0a458'); sh.shape([[2, -40, 1], [0, -62], [14, -74], [24, -60], [22, -40, 1]], GREEN); sh.shape([[-48, -46, 1], [-34, -41, 1], [-20, -46, 1], [-6, -41, 1], [8, -46, 1], [22, -41, 1], [34, -46, 1], [32, 10, 1], [-44, 10, 1]], '#d9a86c'); sh.shape(heart(-6, -14, 10), CREAM, { w: .7 }); sh.oval(52, 0, 13, 13, ROSE); sh.line([[52, -12], [55, -20]], { w: 1 }); sh.shape([[62, 12], [66, 2], [94, -4], [96, 2], [72, 14]], '#f58a3c', { w: .9 }); sh.oval(-66, 2, 12, 11, YEL); },
  plants: sh => { [[[0, -26], [-10, -56], [-34, -62], [-50, -36]], [[2, -26], [10, -62], [36, -66], [52, -40]], [[0, -26], [-2, -66], [12, -80], [26, -72]]].forEach(l => { sh.line(l, { w: 2.6 }); sh.line(l, { w: 1.3, col: '#8aa35a' }); }); [[-52, -26, .2], [54, -30, -.2], [32, -64, -.9]].forEach(([x, y, a]) => sh.shape(rotAt([[0, -16], [10, 0], [0, 20], [-10, 0]], x, y, a), '#a9b25e', { w: .9 })); sh.shape(box(-30, -32, 30, -20), CORAL); sh.shape([[-26, -20, 1], [26, -20, 1], [19, 14, 1], [-19, 14, 1]], CORAL); sh.shape(rotAt([[0, -12], [9, 0], [0, 13], [-9, 0]], 56, 8, 1.4), '#c9a34e', { w: .8 }); sh.shape(rotAt([[0, -12], [9, 0], [0, 13], [-9, 0]], -54, 10, -1.2), '#c9a34e', { w: .8 }); },
  repairs: sh => { sh.shape(rotAt(box(-52, -7, 52, 7), -20, 6, -.12), WOOD); sh.shape(rotAt(box(-46, -7, 46, 7), -14, -8, .16), '#e0b27a'); sh.line([[2, -34], [6, -52], [36, -52], [40, -34]], { w: 3.4 }); sh.shape(box(-8, -36, 52, -18), RED); sh.shape(box(-6, -18, 50, 12), ROSE); sh.shape(box(16, -24, 28, -10), YEL, { w: .8 }); sh.shape([[60, 10], [72, -14, 1], [66, -22], [74, -32], [84, -24], [82, -10], [70, 14]], GREY, { w: .9 }); [[-74, 14], [-60, 18], [92, 12]].forEach(([x, y]) => sh.oval(x, y, 4, 3, GREY, { w: .6 })); },
  workout: sh => { bell(sh, -36, 2, 1.1, ROSE); sh.shape(rotAt(box(-28, -7, 28, 7), 28, -14, -.35), GREY, { w: .8 }); sh.oval(4, -5, 10, 17, BLUE, { rot: -.35 }); sh.oval(52, -23, 10, 17, BLUE, { rot: -.35 }); sh.shape([[40, 14], [56, 0], [84, 4], [92, 16], [60, 20]], '#fff'); sh.line([[56, 8], [78, 12]], { col: BLUE }); },
};
// Where each mess lies: in a room, or out in the front yard. While a room is still locked, its mess lies in the living room.
const PLACES = { laundry: ['Laundry room', -186, 74, 8, 80], dishes: ['Kitchen', -190, 74], bins: ['Front yard', 108, 46], clean: ['Living room', -190, 76], errand: ['Front yard', -128, 48], workout: ['Gym', 170, 70], papers: ['Attic', 172, 70], groceries: ['Kitchen', 176, 76], plants: ['Living room', 186, 78], repairs: ['Laundry room', 180, 76] };

const strip = o => Object.entries(o).map(([name, v]) => ({ name, price: v[0] }));
// Outdoors, behind the house. w and h are the size of the screen in points, y is where the ground starts.
function garden(sh, w, h, y, night) {
  sh.fill(box(-5, -5, w + 5, h + 5), heaven(night)); if (night && !grey()) { each(26, i => sh.dot((i * 97) % w, 14 + (i * 61) % (y * .7), i % 4 ? 1.1 : 1.9, '#fff3b0')); sh.dot(w * .15, 152, 17, '#fff3b0'); sh.dot(w * .15 + 8, 146, 15, '#3d4a86'); }
  else { if (!grey()) sh.oval(w * .14, 150, 19, 19, YEL); (grey() ? [[.8, 96, 1.6], [.36, 88, 1.3], [.06, 190, 1.2], [.97, 230, 1]] : [[.8, 96, 1], [.3, 88, .6], [.04, 210, .7]]).forEach(([a, b, k]) => sh.fill([[-40, 8], [-26, -9], [-6, -17], [16, -11], [36, 8], [0, 13]].map(p => [w * a + p[0] * k, b + p[1] * k]), CLOUD(night))); }
  sh.fill([[-10, y - 26], [w * .2, y - 44], [w * .5, y - 26], [w * .8, y - 46], [w + 10, y - 24], [w + 10, h + 10, 1], [-10, h + 10, 1]], air === 'snow' ? land(night) : night ? '#2f5a55' : '#a5d99a'); sh.fill([[-10, y - 6], [w * .3, y - 10], [w * .7, y - 4], [w + 10, y - 8], [w + 10, h + 10, 1], [-10, h + 10, 1]], air === 'snow' ? land(night, true) : night ? '#274b47' : '#7cc47f'); falling(sh, night, 0, w, h, h, .7);
  if (air !== 'snow') each(9, i => { const x = 14 + i * w / 8.6, q = y + 14 + (i * 23) % 26; if (q < h - 6) { sh.line([[x, q + 9], [x, q]], { w: .5, col: night ? '#1d3a37' : DLEAF }); each(4, j => sh.dot(x + Math.cos(j * TAU / 4) * 3, q - 2 + Math.sin(j * TAU / 4) * 3, 2.3, [ROSE, '#fff', YEL, PINK][i % 4])); sh.dot(x, q - 2, 1.7, YEL); } });
}
// Where the cat sits like a person: by room, or by the piece of furniture that stands on the left. x and y of the seat, and the size of the cat there.
// Where the cat stands to use the coffee machine.
const BARISTA = [18, -12, .8];
const SEATS = { 'Coffee machine': BARISTA, Bed: BED, Attic: DESK, Bedroom: [6, -84, .8], Kitchen: [-10, -86, .8], 'Coffee corner': [2, -86, .8], 'Purple armchair': [-168, -88, .72], 'Pink armchair': [-168, -88, .72], 'Blue sofa': [-161, -88, .76] };
root.House = { weather: w => { air = w || 'sun'; }, photo, kit: { heaven, land, falling, grey, box, each, plant, hang, sock, slab, sky, paw, machine, dome, jar, floor, shopWindow, roundWindow, spots }, room, BED, tuck, counter, desk, laptopBack, DESK, dust, SEATS, BARISTA, loft, garden, outside, put, mug, TABLE, thing, wall: (sh, n) => (WALLS[n] || WALLS['Mint stripes'])[1](sh), mess: (sh, n) => MESS[n](sh), ROOMS, SPOTS, PLACES, start, VIEWS, MESS: Object.keys(MESS), things,
  lists: () => ({ rooms: Object.entries(ROOMS).map(([name, r]) => ({ name, price: r.price, labels: ['Wallpaper', 'Rug', ...r.labels], start: start(name), things: Object.fromEntries(SPOTS.map(s => [s, strip(things(name, s))])) })), places: PLACES, views: VIEWS, spots: SPOTS }) };
})(typeof module !== 'undefined' ? module.exports : window);
