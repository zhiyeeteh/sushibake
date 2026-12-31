// What the cat gets up to by itself, and the soft toys it sleeps with. Everything is drawn round the cat's feet at 0,0.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker, House = root.House || require('./house.js').House, Food = () => root.Food || require('./food.js').Food;
const { TAU, lerp, clamp, ease, span, rotAt, f1, limb, curve, flat } = Ink.kit, { keys, swing, ARC, arcTo, act, drawCat, sit, seat, shadow, star, heart, puff, group, B } = M.kit, { put, mug, TABLE } = House;
const RED = '#e2543a', ROSE = '#ef5160', PINK = '#f7a6c2', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', WOOD = '#c98b52', DWOOD = '#a9693c', GREEN = '#4f9d62', LEAF2 = '#7cc47f', DLEAF = '#2f7a52', MINT = '#8fd6bd', LILAC = '#b9a5ec', GREY = '#c9d2d8';
const box = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], each = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const steam = (sh, x, y, t, c = '#ffffff') => [0, 1].forEach(i => { const k = (t * .6 + i * .5) % 1; sh.add(`<g opacity="${f1(Math.min(1, k * 5, (1 - k) * 2.5))}">`); sh.line([[0, 0], [5, -8], [-3, -16], [4, -25]].map(p => [x + i * 11 - 5 + p[0], y - k * 16 + p[1]]), { col: c, w: 1.4 }); sh.add('</g>'); });

// ---------- soft toys, sitting on y=0, about 100 tall ----------
const stitch = (sh, a, b) => { sh.line([a, b], { w: .6 }); each(3, i => { const k = (i + .7) / 3.4, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k); sh.line([[x - 3, y - 4], [x + 3, y + 4]], { w: .5 }); }); };
const eyes = (sh, x0, x1, y) => [x0, x1].forEach(x => { sh.dot(x, y, 4.2); sh.dot(x + 1.4, y - 1.6, 1.3, '#fff'); }), cheeks = (sh, x0, x1, y) => [x0, x1].forEach(x => sh.blob(x, y, 6, 4, '#f58fb0aa'));
const PLUSH = {
  Fish(sh) { sh.shape([[28, -40], [58, -70, 1], [54, -40], [60, -8, 1]], BLUE); sh.shape([[-60, -40], [-40, -66], [-6, -74], [24, -58], [36, -40], [22, -18], [-8, -6], [-42, -14]], '#8fd0ea'); sh.shape([[-14, -72], [0, -88], [18, -66]], BLUE); sh.line([[-20, -66], [-12, -40], [-20, -12]], { w: .8 }); eyes(sh, -42, -29, -44); sh.line([[-54, -30], [-48, -26], [-42, -30]], { w: .8 }); stitch(sh, [2, -52], [16, -36]); cheeks(sh, -46, -28, -34); },
  Bear(sh) { [-1, 1].forEach(d => { sh.oval(d * 24, -92, 13, 13, '#c98b52'); sh.oval(d * 24, -91, 6, 6, '#f3cf9e', { w: .6 }); sh.oval(d * 34, -34, 11, 16, '#c98b52', { rot: -d * .5 }); sh.oval(d * 22, -8, 16, 12, '#c98b52'); }); sh.oval(0, -30, 30, 29, '#c98b52'); sh.oval(0, -27, 17, 17, '#f3cf9e', { w: .6 }); sh.oval(0, -72, 34, 29, '#c98b52'); sh.oval(0, -62, 14, 11, '#f3cf9e', { w: .7 }); eyes(sh, -14, 14, -76); sh.oval(0, -66, 4.5, 3.4, '#4b4a57', { w: .4 }); sh.line([[-5, -58], [0, -56], [5, -58]], { w: .7 }); sh.shape([[-18, -48, 1], [0, -43], [18, -48, 1], [18, -39, 1], [0, -34], [-18, -39, 1]], ROSE, { w: .8 }); },
  Bunny(sh) { [-1, 1].forEach(d => { const a = d < 0 ? -.12 : .5; sh.shape(rotAt([[-9, 0], [-12, -30], [0, -52], [12, -30], [9, 0]], d * 14, -84, a), CREAM); sh.fill(rotAt([[-4, -6], [-6, -28], [0, -42], [6, -28], [4, -6]], d * 14, -84, a), PINK); sh.oval(d * 30, -32, 9, 15, CREAM, { rot: -d * .5 }); sh.oval(d * 20, -7, 17, 11, CREAM); }); sh.oval(0, -28, 28, 28, CREAM); sh.oval(0, -68, 32, 27, CREAM); eyes(sh, -13, 13, -72); sh.shape([[-4, -63], [4, -63], [0, -58]], PINK, { w: .5 }); sh.line([[-6, -53], [0, -57], [6, -53]], { w: .7 }); cheeks(sh, -21, 21, -62); sh.fill(heart(0, -26, 10), ROSE); },
  Octopus(sh) { [-46, -27, -9, 9, 27, 46].forEach((x, i) => sh.shape([[x * .6 - 8, -34], [x - 9, -12], [x - 7, -1], [x + 7, -1], [x + 9, -12], [x * .6 + 8, -34]], i % 2 ? '#a48fe0' : LILAC, { w: .9 })); sh.shape([[-40, -30], [-46, -62], [-28, -90], [0, -98], [28, -90], [46, -62], [40, -30], [0, -22]], LILAC); eyes(sh, -15, 15, -56); sh.line([[-6, -46], [0, -42], [6, -46]], { w: .8 }); cheeks(sh, -25, 25, -46); [[-14, -84, 5], [2, -90, 3.5], [16, -80, 4]].forEach(([x, y, r]) => sh.dot(x, y, r, '#cfc0f5')); sh.shape([[24, -92], [38, -104], [36, -90], [48, -84], [32, -82]], YEL, { w: .7 }); },
};
// These only come out of the claw machine in the arcade.
const smile = (sh, x, y, w = 6) => sh.line([[x - w, y - 2], [x, y + 3], [x + w, y - 2]], { w: .8 });
const PRIZES = {
  Penguin(sh) { [-1, 1].forEach(d => sh.oval(d * 17, -5, 16, 8, '#ffb14a')); sh.shape([[-38, -44], [-54, -30], [-52, -14], [-36, -24]], '#4c5f9e'); sh.shape([[38, -44], [54, -30], [52, -14], [36, -24]], '#4c5f9e'); sh.shape([[0, -100], [30, -92], [42, -62], [42, -26], [26, -6], [0, -2], [-26, -6], [-42, -26], [-42, -62], [-30, -92]], '#4c5f9e'); sh.shape([[0, -76], [14, -84], [28, -74], [28, -54], [30, -28], [18, -10], [0, -7], [-18, -10], [-30, -28], [-28, -54], [-28, -74], [-14, -84]], '#ffffff', { w: .7 }); eyes(sh, -15, 15, -64); cheeks(sh, -21, 21, -54); sh.shape([[-9, -60], [0, -65], [9, -60], [0, -50]], '#ffb14a', { w: .8 }); sh.shape([[-31, -48, 1], [0, -41], [31, -48, 1], [32, -37, 1], [0, -30], [-32, -37, 1]], ROSE, { w: .9 }); sh.shape([[12, -36, 1], [26, -38, 1], [27, -17, 1], [15, -16, 1]], ROSE, { w: .9 }); },
  Dinosaur(sh) { sh.shape([[26, -34], [52, -26], [70, -6], [62, 0], [30, -2], [14, -10]], LEAF2); [[-8, -99, -14], [18, -92, 24], [36, -70, 58], [36, -44, 74]].forEach(([x, y, a]) => sh.shape(rotAt([[-10, 4, 1], [0, -16, 1], [10, 4, 1]], x, y, a / 57.3), '#ffb14a', { w: .9 })); sh.oval(18, -7, 17, 9, LEAF2); sh.shape([[-34, -92], [-8, -100], [18, -92], [34, -70], [36, -36], [32, -8], [0, -2], [-28, -8], [-30, -40], [-54, -50], [-62, -66], [-54, -82]], LEAF2); sh.shape([[-22, -38], [-4, -44], [10, -34], [10, -12], [-4, -5], [-24, -9]], '#e6f3bd', { w: .7 }); sh.oval(-20, -6, 17, 9, LEAF2); sh.shape([[-34, -40], [-44, -36], [-42, -27], [-28, -28]], LEAF2, { w: .9 }); eyes(sh, -36, -10, -74); sh.dot(-56, -69, 1.8); sh.line([[-54, -57], [-40, -55], [-26, -60]], { w: .8 }); cheeks(sh, -30, -4, -63); stitch(sh, [14, -66], [26, -50]); },
  Shark(sh) { const G = '#8fa9c9'; sh.add('<g transform="translate(-5 0)">'); sh.shape([[44, -34], [62, -66, 1], [64, -40], [72, -12, 1], [46, -22]], G); sh.shape([[-8, -66, 1], [16, -98, 1], [26, -62, 1]], G); const P = [[-64, -34], [-50, -60], [-14, -72], [24, -62], [52, -32], [28, -8], [-16, -2], [-52, -12]]; sh.fill(P, G); sh.inside(P, () => sh.fill([[-80, -34], [-40, -26], [0, -24], [60, -34], [60, 10, 1], [-80, 10, 1]], '#ffffff')); sh.line(P, { closed: true }); sh.shape([[-2, -26, 1], [24, -22, 1], [18, 0, 1], [6, -8]], G, { w: .9 }); eyes(sh, -40, -20, -46); sh.line([[-54, -28], [-40, -20], [-24, -24]], { w: .8 }); [-46, -36].forEach(x => sh.shape([[x - 4, -24, 1], [x + 4, -21, 1], [x + 1, -13, 1]], '#ffffff', { w: .5 })); cheeks(sh, -48, -16, -36); [0, 7, 14].forEach(x => sh.line([[8 + x, -50], [5 + x, -36]], { w: .7 })); sh.add('</g>'); },
  Duck(sh) { sh.shape([[34, -40], [58, -54, 1], [54, -28], [36, -14]], YEL); sh.oval(0, -26, 44, 26, YEL); sh.shape([[6, -38], [30, -36], [40, -22], [20, -14], [4, -22]], '#ffc52e', { w: .8 }); sh.oval(-12, -70, 32, 29, YEL); sh.shape([[-18, -98], [-26, -110], [-12, -104], [-8, -113], [-4, -98]], YEL, { w: .9 }); eyes(sh, -28, -4, -74); sh.shape([[-32, -62], [-16, -68], [0, -62], [-8, -54], [-16, -56], [-24, -54]], '#ff9a3c', { w: .9 }); cheeks(sh, -35, 5, -64); [-16, 14].forEach(x => sh.oval(x, -4, 15, 7, '#ff9a3c')); sh.shape([[-32, -48], [-12, -42], [12, -48], [12, -40], [-12, -33], [-32, -40]], SKY, { w: .8 }); },
  Strawberry(sh) { [-1, 1].forEach(d => { sh.oval(d * 16, -5, 11, 7, '#ff8f97'); sh.oval(d * 43, -40, 8, 12, '#ff8f97', { rot: d * .6 }); }); sh.shape([[0, -88], [28, -86], [46, -66], [40, -34], [18, -8], [0, -3], [-18, -8], [-40, -34], [-46, -66], [-28, -86]], ROSE); [[-26, -72], [0, -76], [26, -72], [-32, -34], [32, -34], [-14, -18], [14, -18]].forEach(([x, y]) => sh.shape([[x, y - 5], [x + 3, y + 1], [x, y + 4], [x - 3, y + 1]], '#fff0a8', { w: .3 })); sh.shape([[0, -82], [-14, -72, 1], [-20, -84], [-42, -82, 1], [-28, -96], [0, -100], [28, -96], [42, -82, 1], [20, -84], [14, -72, 1]], LEAF2); sh.line([[0, -99], [4, -112]], { w: 2.4, col: GREEN }); eyes(sh, -16, 16, -52); smile(sh, 0, -43); cheeks(sh, -26, 26, -43); },
  Avocado(sh) { [-1, 1].forEach(d => { sh.oval(d * 18, -5, 12, 7, '#5f9b52'); sh.shape([[d * 34, -46], [d * 52, -54], [d * 54, -42], [d * 40, -32]], '#5f9b52'); }); sh.shape([[0, -106], [20, -98], [28, -72], [44, -46], [42, -20], [22, -4], [0, -1], [-22, -4], [-42, -20], [-44, -46], [-28, -72], [-20, -98]], '#5f9b52'); sh.shape([[0, -96], [13, -90], [20, -68], [34, -44], [33, -22], [18, -10], [0, -8], [-18, -10], [-33, -22], [-34, -44], [-20, -68], [-13, -90]], '#e9f0a0', { w: .8 }); sh.oval(0, -30, 19, 19, '#a9693c'); sh.blob(-6, -37, 5, 4, '#c98b52'); eyes(sh, -12, 12, -70); smile(sh, 0, -61, 5); cheeks(sh, -18, 18, -60); },
  Mushroom(sh) { [-1, 1].forEach(d => sh.oval(d * 14, -5, 13, 7, CREAM)); sh.shape([[-24, -54], [24, -54], [30, -26], [22, -5], [0, -2], [-22, -5], [-30, -26]], CREAM); sh.shape([[-60, -52], [-50, -84], [-24, -104], [0, -108], [24, -104], [50, -84], [60, -52], [34, -44], [0, -42], [-34, -44]], RED); [[-32, -76, 10], [2, -92, 11], [34, -72, 9], [-6, -62, 7], [50, -56, 5], [-50, -56, 5]].forEach(([x, y, r]) => sh.oval(x, y, r, r * .9, '#ffffff', { w: .6 })); eyes(sh, -11, 11, -28); smile(sh, 0, -20, 5); cheeks(sh, -19, 19, -20); },
  Cactus(sh) { sh.shape([[-20, -58], [-36, -56], [-38, -74], [-48, -76], [-52, -58], [-46, -42], [-20, -40]], LEAF2); sh.shape([[20, -48], [36, -46], [38, -62], [48, -64], [52, -48], [46, -32], [20, -30]], LEAF2); sh.shape([[-26, -24], [-27, -74], [-16, -98], [0, -103], [16, -98], [27, -74], [26, -24]], LEAF2); [[-16, -86], [0, -92], [16, -84], [-19, -44], [19, -42], [-46, -64], [46, -52]].forEach(([x, y]) => [-1, 1].forEach(d => sh.line([[x, y + 3], [x + d * 3, y - 3]], { w: .6, col: DLEAF }))); each(5, i => sh.oval(12 + Math.cos(i / 5 * TAU) * 8, -103 + Math.sin(i / 5 * TAU) * 7, 6, 6, PINK, { w: .5 })); sh.dot(12, -103, 4.5, YEL); eyes(sh, -11, 11, -66); smile(sh, 0, -57, 5); cheeks(sh, -18, 18, -57); sh.shape([[-30, -28, 1], [30, -28, 1], [24, 0], [-24, 0]], '#f07a5e'); sh.shape(box(-34, -36, 34, -24), '#f59a80'); stitch(sh, [-10, -18], [6, -6]); },
};
Object.assign(PLUSH, PRIZES);
// A soft toy of a friend is called "Little" and its name. friend looks up which cat that is.
let friend = () => null;
function little(sh, cat) {
  put(sh, 0, 0, .46, () => plump(sh, cat, 'None', 1, { body: LOAF, sx: 1.16, sy: .86, blink: false, face: 'Calm' }));
  sh.shape([[44, -20, 1], [62, -26, 1], [66, -12, 1], [48, -7, 1]], YEL, { w: .7 }); stitch(sh, [-40, -26], [-24, -12]); sh.fill(heart(56, -17, 4), ROSE);
}
const plush = (sh, n, x, y, k, a = 0) => put(sh, x, y, k, () => { const c = !PLUSH[n] && friend(n); c ? little(sh, c) : (PLUSH[n] || PLUSH.Fish)(sh); }, a);

// ---------- the cat from behind, for looking out of the window ----------
function back(sh, cat, fit, t, o) {
  const c = typeof cat === 'object' ? cat : M.CATS[cat] || M.CATS.Marmalade, F = M.outfit(fit), tilt = o.tilt || 0, id = c.id || cat, ears = id === 'Siamese' || id === 'Ragdoll', col = c.painted || ears ? c.base : c.coat, sy = 1 + .012 * Math.sin(t * 3.4);
  const T = q => [q[0] * -1 - q[1] * tilt * .001 * -40, q[1] * sy - (o.ear && q[1] < -210 && q[0] > 0 ? 7 * o.ear : 0), q[2]], P = (c.body || B.head).map(T);
  [[-28, 0], [26, 0]].forEach(([x, y]) => { sh.shape([[x - 12, y - 24], [x - 13, y - 6], [x - 4, y - 1], [x + 8, y - 1], [x + 14, y - 6], [x + 12, y - 24]], F.shoes || F.legs || c.paws || c.base); });
  sh.fill(P, col);
  sh.inside(P, () => {
    if (c.painted) c.draw.forEach(d => d(sh)); else { if (ears) { sh.fill([[-120, -260, 1], [120, -260, 1], [104, -178], [40, -190], [0, -170], [-40, -190], [-104, -178]], c.coat); } if (id === 'Calico') { sh.fill([[-130, -250], [-10, -210], [-26, -130], [-130, -110]], '#5a5560'); sh.fill([[20, -120], [120, -110], [120, -10], [40, -20]], c.base); } if (!c.plainTail && id !== 'Calico' && id !== 'Siamese') [[-196, 30], [-176, 40], [-156, 30]].forEach(([y, w]) => sh.line([[-w, y - 4], [0, y + 5], [w, y - 4]], { col: c.dark, w: 2.6 })); }
    const top = () => { if (!F.cloth) return; const hem = F.long ? 20 : -26; sh.fill([[-140, -92, 1], [0, -84], [140, -92, 1], [140, hem, 1], [-140, hem, 1]], F.cloth); sh.line([[-140, -92], [0, -84], [140, -92]], { w: .9 }); if (!F.long) sh.line([[-140, hem], [140, hem]]); };
    if (!F.long) top(); if (F.pants) sh.shape([[-140, -40, 1], [0, -34], [140, -40, 1], [140, 20, 1], [-140, 20, 1]], F.pants); if (F.long) top();
  });
  sh.line(P, { closed: true }); if (F.hat) { sh.add('<g transform="translate(2 -192)">'); F.hat(sh, t, true); sh.add('</g>'); }
  M.kit.worn(c, 'ear').forEach(e => { const p = M.kit.earAt(P, -e.side); put(sh, p[0], p[1], .9, () => e.draw(sh), -e.side * 12); }); const pack = M.kit.worn(c, 'back');
  const w = Math.sin(t * 1.9), tail = [[6, -34], [40, -14 - w * 4], [84, -20 - w * 14], [104 + w * 10, -62 - w * 12]], Q = []; for (let i = 0; i < 9; i++) { const u = i / 8, v = 1 - u; Q.push([0, 1].map(d => v * v * v * tail[0][d] + 3 * v * v * u * tail[1][d] + 3 * v * u * u * tail[2][d] + u * u * u * tail[3][d])); }
  limb(sh, Q, 20, 18, c.coat, { round: 1, tip: c.tip || c.base, marks: c.plainTail ? null : c.tailMarks ? (m, nn) => c.tailMarks(sh, m, nn) : null });
  pack.forEach(e => put(sh, 0, -14, 1.02, () => e.draw(sh, true)));
}

// ---------- pieces the cat uses ----------
const pot = (sh, x, y, t, wet) => put(sh, x, y, .92, () => { const w = Math.sin(t * 7) * wet * 5; [[-26, -84, -.5], [0, -106, 0], [26, -80, .5]].forEach(([p, q, a], i) => { sh.line([[p * .2, -36], [p * .6 + w * .5, (q - 36) / 2], [p + w, q]], { w: 1.3, col: DLEAF }); sh.shape(rotAt([[0, 12, 1], [-15, -4], [0, -26 - wet * 5, 1], [15, -4]], p + w, q, a), i % 2 ? LEAF2 : GREEN, { w: .9 }); }); sh.shape([[-24, -40, 1], [24, -40, 1], [18, 0, 1], [-18, 0, 1]], ROSE); sh.shape(box(-28, -50, 28, -38), ROSE); });
function can(sh, x, y, a) { put(sh, x, y, 1, () => { sh.line([[-14, -20], [-30, -10], [-26, 8], [-14, 14]], { w: 2 }); sh.shape([[16, 2, 1], [46, -22, 1], [52, -14, 1], [18, 16, 1]], BLUE); sh.shape(rotAt(box(-4, -10, 4, 10), 50, -19, -.6), YEL, { w: .8 }); sh.shape([[-18, -22, 1], [18, -22, 1], [21, 20, 1], [-21, 20, 1]], BLUE); sh.line([[-12, -26], [0, -36], [13, -24]], { w: 1.8 }); }, a); }
// Held open towards the cat, so what shows is the cover, with the page being turned rising over the top.
function book(sh, x, y, flip) { put(sh, x, y, 1, () => {
  if (flip > 0 && flip < 1) { const p = Math.cos(flip * Math.PI) * 44, h = Math.sin(flip * Math.PI); sh.shape([[0, -34, 1], [p * .5, -48 - h * 20], [p, -42 - h * 24, 1], [p, -20, 1], [0, -20, 1]], '#fff', { w: .8 }); }
  sh.shape([[-47, -47, 1], [-22, -48], [0, -39, 1], [22, -48], [47, -47, 1], [47, -30, 1], [-47, -30, 1]], '#fffdf6', { w: .8 });
  sh.shape([[-54, -41, 1], [-5, -35, 1], [5, -35, 1], [54, -41, 1], [52, 12, 1], [5, 19, 1], [-5, 19, 1], [-52, 12, 1]], PURPLE); [-5, 5].forEach(q => sh.line([[q, -35], [q, 19]], { w: .7 })); sh.shape([[14, -28, 1], [44, -31, 1], [43, -10, 1], [14, -6, 1]], CREAM, { w: .7 }); sh.fill([[20, -18], [27, -23], [34, -19], [39, -24, 1], [39, -13, 1], [34, -17], [27, -12]], '#ff9a3c'); sh.fill(star(-30, -10, 9), YEL); }); }
const PURPLE = '#6f5cc0';

// Sits on the floor like a cat, or on a chair like a person. The chair is set just before drawing.
let CHAIR = false, WAVES = false, ITEM = '', TO = null, LOW = false;   // TO is the point a paw goes to, when two cats touch
const settle = (sh, c, fit, t, o) => { if (CHAIR) seat(sh, c, fit, t, o); else { shadow(sh, 0, 104); sit(sh, c, fit, t, o); } };
const drawn = (sh, cat, fit, t, o) => drawCat(sh, cat, fit, t, o);
// ---------- lying down: the whole cat is one plump oval with a face, two ears and a tail ----------
// e0 and e1 are where an ear starts and ends, as angles from the top; the tip is at tx, ty.
function oval(e0, e1, tx, ty) {
  const p = a => [Math.sin(a) * 100, -95 - Math.cos(a) * 95], R = [p(0)]; if (e0 > .5) R.push(p(.32)); R.push([...p(e0), 1], [tx, ty, 1], [...p(e1), 1]);
  [1.15, 1.5, 1.8, 2.1, 2.5, 2.85].filter(a => a > e1 + .12).forEach(a => R.push(p(a))); R.push([0, 0]); return [...R, ...R.slice(1, -1).reverse().map(([x, y, k]) => [-x, y, k])];
}
const LOAF = oval(.3, .78, 56, -224), FLAT = oval(.68, 1.08, 104, -178);
const nub = (sh, cat, P) => { const c = typeof cat === 'object' ? cat : M.CATS[cat] || M.CATS.Marmalade; limb(sh, flat(curve(P)), c.tailW ? 21 : 16, c.tailW ? 23 : 15, c.coat, { round: 1, tip: c.tip || c.base }); };
const plump = (sh, cat, fit, t, o) => drawCat(sh, cat, fit, t, { legs: [], arms: false, tail: false, faceK: .86, faceY: fit === 'None' ? 12 : 0, ...o });
// Dozes, breathing slowly, then opens its eyes for a look round.
function loaf(sh, cat, fit, t) {
  const b = Math.sin(t / 12 * TAU * 4), look = ease(span(t, 5, 5.5)) * (1 - ease(span(t, 7.4, 7.9))), shut = t < 4.8 || t > 9, flick = Math.max(0, Math.sin(t * 6)) * (t % 4 > 3 ? 1 : 0); shadow(sh, 0, 106);
  nub(sh, cat, [[94, -26], [124, -14], [146, -22 - flick * 6], [150, -42 - flick * 12]]);
  plump(sh, cat, fit, t, { body: LOAF, sx: 1.2 + b * .012, sy: .7 + b * .012, blink: !shut, face: shut ? 'Calm' : 'Bored', turn: look * .6, look: [look * .8, 0] });
}
// Fast asleep, curled up small.
function doze(sh, cat, fit, t) {
  const b = Math.sin(t / 2.4 * TAU), r = 9 + 8 * (b + 1) / 2; shadow(sh, 0, 106); nub(sh, cat, [[94, -26], [124, -14], [146, -22], [150, -42]]);
  plump(sh, cat, fit, t, { body: LOAF, sx: 1.2 - .012 * b, sy: .7 + .018 * b, blink: false, face: 'Asleep' }); sh.oval(16 + r * .8, -82 + r * .5, r, r, '#d6effb', { w: .6 }); sh.dot(16 + r * .5, -86 + r * .3, r * .2, '#fff');
}
// Rolled over with its belly up, rocking from side to side. It goes still for a while with its eyes shut.
function belly(sh, cat, fit, t) {
  const still = ease(span(t, 4, 4.8)) * (1 - ease(span(t, 7.3, 7.6))), k = 1 - still, r = Math.sin(t / 10 * TAU * 5) * 9 * k, wow = t > 7.5 && t < 9; shadow(sh, r, 104);
  nub(sh, cat, [[92 + r, -34], [126 + r, -22], [148 + r, -30 - k * 5], [152 + r, -50 - r]]);
  group(sh, `translate(${f1(r * 1.6)} -66) rotate(${f1(180 + r)}) translate(0 66)`, () => plump(sh, cat, fit, t, { body: FLAT, sx: 1.2, sy: .7, blink: false, noHat: true, face: !wow && still > .5 ? 'Calm' : 'Bored', look: [Math.sin(t * 2) * .7, 0] }));
}

// Goes round the end of the coffee bar, gets up on a step beside the machine, pulls the lever, watches it pour, and takes the cup.
// It faces the machine all along. The bar is the room's own, drawn again in front of the cat, and without the cup once the cat has it.
let MACHINE = '';
const stepUp = (sh, k) => { if (k > .02) put(sh, 0, 4, k, () => { [-44, 44].forEach(x => sh.shape([[x - 7, -30, 1], [x + 7, -30, 1], [x + 10, 0, 1], [x - 4, 0, 1]], '#a9693c')); sh.shape([[-60, -42, 1], [60, -42, 1], [66, -30, 1], [-66, -30, 1]], '#c98b52'); }); };
const mix = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
// One arm does all of it, and the other stays at its side, so they never cross.
function brew(sh, c, fit, t) {
  const [X, Y, K] = House.BARISTA, on = ease(span(t, .7, 1.05)), off = ease(span(t, 7, 7.35)), go = ease(span(t, 0, .55)) * (1 - ease(span(t, 7.55, 8.2))), DX = -56, dx = DX * go, H = 62, lift = H * on * (1 - off) + 16 * (Math.sin(span(t, .7, 1.05) * Math.PI) + Math.sin(span(t, 7, 7.35) * Math.PI)), step = ease(span(t, .35, .65)) * (1 - ease(span(t, 7.5, 7.75)));
  const to = (x, y) => [-((x - X) / K - DX), (y - Y) / K + H], SIDE = [70, 54], BAR = ARC([134, -89]), TOP = ARC(to(-134, -174)), LOW = ARC(to(-134, -156)), CUP = ARC(to(-144, -146)), CHEST = ARC([122, -88]), off2 = (p, a, r) => [p[0] + a, p[1] + r];
  const arm = t => keys(t, [[0, SIDE], [.95, SIDE], [1.05, off2(SIDE, 8, -3)], [1.34, off2(BAR, -10, 2)], [1.46, BAR], [1.56, off2(BAR, 9, -5)], [1.92, TOP], [2.02, TOP], [2.24, LOW], [2.5, LOW], [2.86, off2(BAR, -10, 0)], [3, BAR], [5.3, BAR], [5.44, off2(BAR, 10, -6)], [5.88, CUP], [6.1, CUP], [6.24, off2(CUP, -8, -4)], [6.76, off2(CHEST, 5, 0)], [6.95, CHEST], [8.4, CHEST]]);
  const lean = keys(t, [[0, 0], [1.46, 0], [1.58, -.02], [1.9, .1], [2.02, .1], [2.26, .03], [2.5, .03], [2.9, 0], [5.3, 0], [5.44, -.02], [5.86, .09], [6.1, .09], [6.7, -.03], [7, 0], [8.4, 0]]), far = clamp(lean * 10, -1, 1);
  const going = t > 2.2 && t < 5.3, got = t > 6.1, moving = (go > 0 && go < 1) ? Math.sin(t * 16) : 0, pat = t > 3.5 && t < 4.7 ? Math.max(0, Math.sin((t - 3.5) * 10.5)) : 0, sy = 1 + .01 * Math.sin(t * (going ? 7 : 3)), [d, r] = arm(t), v = d - arm(t - .07)[0];   // it pats the bar while it waits
  const P = swing(M.kit.EDGE, [d - pat * 9 + (t < 1 ? moving * 7 : 0), r]), R = [P[0] + P[1] / sy * lean, P[1] / sy]; shadow(sh, dx, 80); group(sh, `translate(${f1(dx)} 0)`, () => stepUp(sh, step * H / 40));   // R does not move when the body leans
  group(sh, `translate(${f1(dx)} ${f1(-lift)}) scale(${t > 7.5 ? 1 : -1} 1)`, () => M.kit.side(sh, c, fit, t, { blink: !going, look: [1, got ? .7 : going ? .55 : t > 1.5 && t < 2.2 ? -.4 : .2], sy, sx: 1, lean, legs: moving ? [[-18 + moving * 14, 0], [30 - moving * 14, 0]] : null, R, L: [-68 - 6 * far - moving * 5, -33 - 4 * Math.max(0, far)], floor: t < 7.5 ? (-122 - Y) / K + lift + 7 : null, elbow: [null, [-.6, 1, 6]], wrist: [0, clamp(-v * .01, -.5, .5) - pat * .35],
    carry: q0 => { if (got) group(sh, `translate(${f1(q0[0] + 24)} ${f1(q0[1] + 14)}) scale(-1 1)`, () => mug(sh, 0, 0, ROSE, 1.2)); },
    hold: () => { if (t < 7.5) group(sh, `scale(-1 1) translate(${f1(-dx)} ${f1(lift)}) scale(${1 / K}) translate(${-X} ${-Y})`, () => { const q = going ? Math.sin(t * 60) * .7 : 0; group(sh, `translate(${f1(q)} 0)`, () => House.counter(sh, MACHINE, got));
      if (going) { sh.line([[-162, -168], [-162, -152]], { w: 2.2, col: '#6b3f22', pen: { taper: 0 } }); [0, 1, 2].forEach(j => sh.line([[-240, -206 + j * 14], [-249, -208 + j * 14]], { w: Math.sin(t * 24 + j) > 0 ? 1.1 : .5 })); } if (t > 3 && !got) steam(sh, -164, -152, t); }); }, over: q0 => { if (t > 6.7 && (t < 7.02 || t > 7.5)) steam(sh, q0[0] + 24, q0[1] - 22, t); } }));
}
// Frying at the stove, on the same step so the pan is level with the top of it.
function stoveFry(sh, c, fit, t) { stepUp(sh, 1); group(sh, 'translate(0 -40)', () => M.kit.fry(sh, c, fit, t, -112)); }
// Turns to something beside it and reaches in: the fridge, the washer, the cakes.
const WAVE = (t, a, b) => ease(span(t, a, a + .2)) * (1 - ease(span(t, b - .2, b)));
// How far off the ground it is while it jumps.
const hop = t => t > .28 && t < .9 ? Math.sin(span(t, .28, .9) * Math.PI) * 60 : 0;
const reach = left => (sh, c, fit, t) => {
  const arm = t => keys(t, [[0, [70, 54]], [.2, [70, 54]], [.42, [94, 50]], [.78, [-25, 58]], [.96, [-14, 55]], [1.5, [-14, 55]], [1.64, [-20, 50]], [1.98, [77, 53]], [2.2, [70, 54]]]);
  const b = keys(t, [[0, 0], [.14, 0], [.36, -.35], [.7, 1.08], [.9, 1], [1.46, 1], [1.88, -.08], [2.1, 0]]), feel = WAVE(t, .9, 1.55), [d, r] = arm(t), v = d - arm(t - .07)[0], w = Math.sin(t * 13) * feel; shadow(sh, 5 * b, 86);
  group(sh, left ? 'scale(-1 1)' : 'scale(1 1)', () => group(sh, `translate(${f1(5 * b)} 0)`, () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, .25 * b + .1 * w], lean: .08 * b, sx: 1, sy: 1 + .015 * b, sway: .2 - .7 * b, L: [-68 - 7 * b, -33 - 4 * Math.max(0, b)], R: swing(M.kit.EDGE, [d + w * 5, r + w * 2]), elbow: [null, [-1, .9]], wrist: [0, clamp(-v * .012, -.6, .6) + w * .3] })));
};

// ---------- with another cat ----------
// Side on, facing right, saying something with one paw. mood: what its face does.
const REST = [70, 54];
const chat = (mood, talks) => (sh, c, fit, t) => {
  const k = talks ? act(t, .3, .6, 1.5, 1.8) : 0, v = Math.sin(t * 9) * k, nod = talks ? 0 : Math.max(0, Math.sin(t * 5)) * .1, ha = mood === 'Laughing' ? Math.abs(Math.sin(t * 9)) : 0; shadow(sh, 0, 86);
  M.kit.side(sh, c, fit, t, { face: talks && Math.sin(t * 13) > -.2 && t > .3 && t < 1.8 ? 'Nibble' : mood, blink: true, look: [1, nod * 3], pitch: -nod, sx: 1, sy: 1 + .012 * Math.sin(t * 3) + ha * .025, lean: .02 + .03 * k, R: swing(M.kit.EDGE, [lerp(REST[0], -8, k) + v * 14, 54]), L: [-68, -33], wrist: [0, v * .3] });
};
// Whacks the other cat's paw, which is at TO.
function highFive(sh, c, fit, t) {
  const p = TO || [112, -134], [a, r] = ARC(p), [d, l] = keys(t, [[0, REST], [.2, REST], [.55, [a + 62, r * .8]], [.7, [a, r]], [.92, [a, r]], [1.25, [a + 60, r * .85]], [1.6, REST]]), hit = span(t, .7, 1.05); shadow(sh, 0, 86);
  M.kit.side(sh, c, fit, t, { face: t > .72 ? 'Happy' : 'Bored', blink: false, look: [1, -.3], sx: 1, sy: 1 + .03 * act(t, .5, .7, .9, 1.2), lean: .06 * act(t, .45, .7, .9, 1.3), pin: 1, R: swing(M.kit.EDGE, [d, l]), L: [-70, -34] });
  if (p[2] && hit > 0 && hit < 1) each(7, i => { const q = i / 7 * TAU + .3, r0 = 16 + hit * 14, r1 = r0 + 15 * (1 - hit); sh.line([[p[0] + Math.cos(q) * r0, p[1] + Math.sin(q) * r0], [p[0] + Math.cos(q) * r1, p[1] + Math.sin(q) * r1]], { w: 1.5 }); });
}

// ---------- other ways to say hello ----------
// Turned towards somebody on its right, standing, sitting down or on a chair, with both arms free.
const facing = (sh, c, fit, t, o) => {
  if (!CHAIR && !LOW) { shadow(sh, 0, 86); return M.kit.side(sh, c, fit, t, o); }
  const k = span((o.L || [-68, 0])[0], -60, 80), p = { turn: .9, far: 1, elbow: [k > 0 ? [-.3, 1, 14] : null, [-.6, 1, 12]], bend: [lerp(7, 8, k), 0], ...o, S: [[lerp(-57, 34, k), lerp(-64, -60, k)], M.kit.EDGE] };
  if (CHAIR) seat(sh, c, fit, t, p); else { shadow(sh, 0, 104); sit(sh, c, fit, t, p); }
};
// A paw rolled up, and one with a toe pointing and a thumb up.
const curled = (sh, x, y, a, col, r, toes) => { sh.shape(rotAt([[-r * .6, -r * .8], [r * .2, -r * 1.12], [r * 1.02, -r * .86], [r * 1.24, 0], [r * 1.02, r * .9], [r * .2, r * 1.14], [-r * .6, r * .8]], x, y, a), col); toes.forEach(q => sh.line(rotAt([[r * 1.18, r * q], [r * .5, r * q * .94]], x, y, a), { w: .72 })); };
const fist = (sh, x, y, a, col, r) => { curled(sh, x, y, a, col, r * 1.06, [-.36, .34]); sh.line(rotAt([[-r * .1, r * .74], [r * .32, r * .3], [r * .42, -r * .3]], x, y, a), { w: .72 }); };
const gun = (sh, x, y, a, col, r) => {
  sh.shape(rotAt([[-r * .36, -r * .5], [-r * .3, -r * 1.7], [r * .06, -r * 2.05], [r * .42, -r * 1.7], [r * .46, -r * .5]], x, y, a), col); sh.shape(rotAt([[r * .3, -r * 1.02], [r * 2.2, -r * .94], [r * 2.62, -r * .5], [r * 2.2, -r * .08], [r * .3, 0]], x, y, a), col); curled(sh, x, y, a, col, r, [.22, .66]);
};
// Both paws come up, and each fires a little heart, with a wink.
function fingerGuns(sh, c, fit, t) {
  const up = act(t, .3, .62, 1.9, 2.2), SHOT = [1.42, .98], kick = SHOT.map(a => t < a ? 0 : Math.exp(-(t - a) * 9)), tips = [], hand = i => up > .4 ? (sh, x, y, a, col, r) => { gun(sh, x, y, a, col, r); tips[i] = [rotAt([[r * 3, -r * .5]], x, y, a)[0], a]; } : null;
  facing(sh, c, fit, t, { face: t > .8 && t < 1.95 ? 'Wink' : t >= 1.95 ? 'Happy' : 'Bored', blink: false, look: [1, -.1], sx: 1, sy: 1 + .02 * up, lean: .05 * up - .05 * (kick[0] + kick[1]), hand: [hand(0), hand(1)], wrist: [-.5 * kick[0] - .1 * up, -.5 * kick[1]],
    L: [lerp(-68, 88 - 9 * kick[0], up), lerp(-33, -58, up)], R: swing(M.kit.EDGE, [lerp(REST[0], -12, up) - 9 * kick[1], lerp(54, 57 - 12 * kick[1], up)]) });
  SHOT.forEach((at, i) => { const k = span(t, at, at + .62); if (!tips[i] || k <= 0 || k >= 1) return; const [[x, y]] = tips[i], s = Math.sin(Math.min(1, k * 1.5) * Math.PI * .75) * 9; if (k < .3) [-.6, 0, .6].forEach(q => sh.line([[x + 5, y + q * 9], [x + 14 - Math.abs(q) * 4, y + q * 20]], { w: 1.2 })); sh.add(`<g opacity="${f1(Math.min(1, (1 - k) * 2.5))}">`); sh.shape(heart(x + 14 + k * 34, y - k * 16, s), ROSE, { w: .8 }); sh.add('</g>'); });
}
// Draws a fist back and bumps the other one at TO. When that is too far away it holds the fist out. Then the paw flies open.
function fistBump(sh, c, fit, t) {
  const p = TO ? [TO[0], TO[1] - (LOW && !CHAIR ? 14 : 0)] : swing(M.kit.EDGE, [-8, 57]), [a, r] = ARC(p), touch = TO && TO[2], [d, l] = keys(t, [[0, REST], [.2, REST], [.62, [a + 44, Math.max(26, r * .5)]], [.8, [a + 44, Math.max(26, r * .5)]], [.95, [a, r]], [1.3, [a, r]], [1.62, [a - 6, r * .74]], [1.85, [a - 6, r * .74]], [2.25, REST], [2.4, REST]]), hit = span(t, .95, 1.35), open = span(t, 1.36, 1.75); let q = null;
  facing(sh, c, fit, t, { face: t > .97 ? 'Happy' : 'Bored', blink: false, look: [1, -.15], sx: 1, sy: 1 + .02 * act(t, .75, .95, 1.2, 1.5), lean: -.03 * act(t, .3, .6, .75, .95) + .06 * act(t, .8, .96, 1.25, 1.5), pin: 1, far: Math.hypot(p[0] - 82, p[1] + 84) > 46 ? 1 : 0, R: swing(M.kit.EDGE, [d, l]), L: [-70, -34], hand: [null, t > .3 && t < 1.4 ? fist : null], over: R => { q = R; } });
  const lines = (x, y, n, r0, r1) => each(n, i => { const w = i / n * TAU + .3; sh.line([[x + Math.cos(w) * r0, y + Math.sin(w) * r0], [x + Math.cos(w) * r1, y + Math.sin(w) * r1]], { w: 1.5 }); }), g = [p[0] + Math.cos(a / 360 * TAU) * 13, p[1] + Math.sin(a / 360 * TAU) * 13 + (LOW && !CHAIR ? 14 : 0)];
  if (touch && hit > 0 && hit < 1) lines(...g, 8, 19 + hit * 14, 19 + hit * 14 + 14 * (1 - hit)); if (open > 0 && open < 1 && q) lines(q[0] + 6, q[1] + (LOW && !CHAIR ? 14 : 0), 7, 17 + open * 13, 17 + open * 13 + 9 * (1 - open));
}

// Sits at the edge of the pond, staring down. It wiggles, slaps the water, and the fish jumps right over it. The water is at its feet.
function fishing(sh, c, fit, t) {
  const HIT = [2.2, 5.2], hit = HIT.map(a => act(t, a - .5, a, a + .12, a + .5)), slap = Math.max(...hit), ready = HIT.some(a => t > a - 1.3 && t < a - .3), j = span(t, 2.5, 3.9), jump = j > 0 && j < 1, fx = lerp(120, -128, j), fy = 24 - Math.sin(j * Math.PI) * 300, wet = t > 6 && t < 7.6, shake = wet ? Math.sin(t * 34) : 0;
  shadow(sh, 0, 104);
  sit(sh, c, fit, t, { face: jump ? 'Shocked' : wet ? 'Sulking' : 'Bored', blink: false, turn: jump ? lerp(.7, -.7, j) : shake * .25, look: jump ? [lerp(.9, -.9, j), -.9] : [Math.sin(t * 1.6) * .5, .95], pitch: jump ? .3 : -.42 - .1 * slap, lean: ready ? Math.sin(t * 15) * .025 : shake * .03, sy: 1 - .04 * slap, sx: 1.02 + .02 * slap,
    S: [[-34, -66], [66, -74]], R: [lerp(ready ? 78 : 19, 52, slap), lerp(ready ? -104 : -20, 14, slap)], elbow: [null, [1, .3, 10]] });
  HIT.forEach(a => { const k = span(t, a, a + .6); if (k > 0 && k < 1) { sh.add(`<g opacity="${f1(1 - k * .7)}">`); sh.line([[52 - 46 * k, 22], [52, 27 + 4 * k], [52 + 46 * k, 22]], { w: 1.2, col: '#ffffff' }); sh.add('</g>'); each(7, i => { const d = (i - 3) * 15; sh.oval(52 + d * (.4 + k), 16 - Math.sin(k * Math.PI) * (44 - Math.abs(i - 3) * 8), 4, 5.4, '#bfe6f7', { w: .6 }); }); } });
  if (jump) put(sh, fx, fy, 1, () => { sh.shape([[-27, 0], [-12, -14], [7, -8], [25, -17, 1], [21, 0], [25, 17, 1], [7, 8], [-12, 14]], '#ff9a3c'); sh.dot(-15, -3, 2.6); sh.line([[-5, -8], [-1, 0], [-5, 8]], { w: .7 }); }, lerp(62, -62, j));
  if (wet) each(6, i => { const k = (t * 2.4 + i / 6) % 1, d = i % 2 ? 1 : -1; sh.oval(d * (84 + k * 54), -150 + i * 16 + k * k * 34, 3.4, 4.6, '#bfe6f7', { w: .5 }); });
}
// Pushes dough about on a counter, shapes it, and there is a loaf. The counter is somebody else's: it hides everything below the paws.
function knead(sh, c, fit, t) {
  const a = t < 6 ? Math.sin(t * 5.2) : 0, k = Math.abs(a), roll = span(t, 6, 6.5), bread = t > 6.7, up = ease(span(t, 6.7, 7.2)) * (1 - ease(span(t, 9.4, 9.9))), y = -80 - up * 16, p = d => [d * (30 + up * 16) + a * 8, bread ? y + 4 : -90 + (a * d > 0 ? 9 * k : -7 * k)]; shadow(sh, 0, 86);
  drawn(sh, c, fit, t, { face: bread ? 'Happy' : 'Bored', blink: !bread, look: [a * .25, .95], pitch: bread ? 0 : -.3, lean: a * .035, sy: 1 - .02 * k, L: p(-1), R: p(1), S: [[-74, -78], [74, -78]], elbow: [[-1, .5, 13], [1, .5, 13]], hold: () => {
    if (!bread) { group(sh, 'translate(0 18)', () => { const w = lerp(46 + 9 * k, 40, roll), h = lerp(17 - 5 * k, 20, roll); sh.shape([[-w + a * 7, -88], [-w * .8 + a * 7, -92 - h], [a * 9, -94 - h * 1.25], [w * .8 + a * 7, -92 - h], [w + a * 7, -88], [0, -82]], '#fbeccb'); sh.line([[-14 + a * 9, -100], [a * 11, -97], [16 + a * 9, -101]], { w: .6 }); }); }
    else put(sh, 0, y + 8, 1.7, () => { sh.shape([[-25, 0, 1], [-28, -14], [-16, -22], [16, -22], [28, -14], [25, 0, 1]], '#e0a35a'); [-12, 0, 12].forEach(q => sh.line([[q - 4, -18], [q + 4, -9]], { w: .7 })); });
  }, over: () => { if (bread) steam(sh, 0, y - 36, t); else if (k > .8) [-1, 1].forEach(d => sh.blob(a * 9 + d * 58, -88, 7, 5, '#ffffffaa')); } });
}
const skewer = (sh, n = 3) => { sh.line([[0, 34], [0, -36]], { w: 1.8, col: '#d9a566' }); for (let i = 0; i < n; i++) sh.shape([[-10, 8 - i * 17], [-6, 0 - i * 17], [7, -1 - i * 17], [11, 8 - i * 17], [5, 15 - i * 17], [-7, 14 - i * 17]], i % 2 ? '#c9793f' : '#a85a2c', { w: .8 }); };
// Looks after a grill with one paw and fans it with the other. The grill is on a cart in front of it, about level with its chest.
function grill(sh, c, fit, t) {
  const f = Math.sin(t * 11), q = t % 4, turn = act(q, .4, .8, 1.5, 1.9), x = lerp(-88, -62, act(t % 8, 3.9, 4.3, 7.4, 7.8)); shadow(sh, 0, 86);
  drawn(sh, c, fit, t, { face: 'Bored', blink: true, look: [q > 2.6 ? .8 : -.4, q > 2.6 ? 0 : .8], pitch: q > 2.6 ? 0 : -.2, turn: q > 2.6 ? .3 : -.1, sy: 1 + .01 * Math.sin(t * 3), L: [x, -122 - turn * 16], R: [104 + f * 5, -128 - f * 7], S: [[-74, -78], [76, -80]], elbow: [[-1, .4, 12], [1, .4, 14]], wrist: [0, f * .3],
    over: (R, L) => { put(sh, L[0] - 2, L[1] - 12, .8, () => skewer(sh), turn * 60); put(sh, R[0] + 4, R[1] - 6, 1, () => { sh.shape([[-5, 4, 1], [-30, -34, 1], [-14, -46], [6, -49], [24, -42], [34, -28, 1], [5, 4, 1]], YEL); [-16, 4, 20].forEach((p, i) => sh.line([[0, 0], [p, -38 + Math.abs(i - 1) * 4]], { w: .6 })); }, f * 16); } });
}
// Holds a skewer up and eats it bit by bit.
function eatSkewer(sh, c, fit, t) {
  const B = [1, 2.3, 3.6], left = 3 - B.filter(b => t > b + .15).length, near = Math.max(0, ...B.map(b => 1 - Math.abs(t - b - .1) / .4)), up = ease(clamp(near)), chew = t > 1.3 && t < 4.8 && near < .1 ? Math.abs(Math.sin(t * 11)) : 0, R = [lerp(62, 50, up), lerp(-70, -96, up)]; shadow(sh, 0, 86);
  drawn(sh, c, fit, t, { face: t > 4.8 ? 'Happy' : near > .25 ? 'Nibble' : 'Bored', blink: false, look: t > 4.8 ? [0, 0] : [.4, .7], sy: 1 - .02 * chew, L: [-66, -34], R, S: [[-72, -76], [78, -78]], elbow: [null, [1, .7, 15]], hold: () => put(sh, R[0] - 8, R[1] - 12, 1, () => skewer(sh, left), lerp(8, -52, up)) });
}
// Rides a bicycle with a loaf in the basket. It rings its bell, or waves at somebody.
function cycle(sh, c, fit, t) {
  const cat = typeof c === 'object' ? c : M.CATS[c] || M.CATS.Marmalade, a = t * 7, b = Math.sin(t * 14) * 1.2, UP = 52, foot = q => [2 + Math.cos(q) * 14, -34 + Math.sin(q) * 14], hi = WAVES, shin = q => { const f = foot(q); limb(sh, flat(curve([[2, -72], [22, -62 + Math.sin(q) * 5], [f[0] + 4, f[1] - 4]])), 19, 17, cat.armRc || cat.coat, { round: 1 }); sh.shape([[f[0] - 9, f[1] - 9], [f[0] + 8, f[1] - 9], [f[0] + 17, f[1] - 1], [f[0] + 14, f[1] + 5], [f[0] - 8, f[1] + 5]], cat.paws || cat.base); };
  const tube = (P, col, w = 5) => { sh.line(P, { w, pen: { taper: 0 } }); sh.line(P, { w: (w - 1.9) / 1.4, col, pen: { taper: 0 } }); };
  shadow(sh, 0, 104); [-36, -84, -132].forEach((y, i) => { const q = ((t * 2.4 + i * .37) % 1) * 60; sh.line([[-128 - q, y], [-160 - q - i * 8, y]], { w: 1 }); });
  group(sh, `translate(0 ${f1(b)})`, () => {
    shin(a + Math.PI);
    [-66, 68].forEach(x => { sh.oval(x, -32, 32, 32, '#ffffff66', { w: 2.4 }); sh.line([[x - 27, -32], [x - 27, -32.1]], { w: .1 }); each(3, i => { const q = a * .8 + i / 3 * Math.PI, u = Math.cos(q) * 29, v = Math.sin(q) * 29; sh.line([[x - u, -32 - v], [x + u, -32 + v]], { w: .55 }); }); sh.oval(x, -32, 5, 5, GREY, { w: .7 }); });
    tube([[-66, -32], [2, -34], [56, -74], [-22, -66], [-66, -32]], ROSE); tube([[-28, -76], [2, -34]], ROSE); tube([[68, -32], [54, -96], [44, -104]], ROSE); sh.oval(2, -34, 8, 8, YEL, { w: .8 }); sh.shape([[-48, -80], [-30, -86], [-8, -80], [-16, -74], [-42, -73]], '#5a4632');
    put(sh, 92, -72, .9, () => { put(sh, 8, -20, 1.2, () => { sh.shape([[-7, 16, 1], [-11, -34], [-2, -46], [9, -36], [8, 16, 1]], '#e0a35a'); [-28, -16, -4].forEach(y => sh.line([[-6, y], [5, y - 5]], { w: .7 })); }, 18); sh.shape([[-24, -20, 1], [28, -20, 1], [21, 16, 1], [-17, 16, 1]], WOOD); [-7, 5].forEach(y => sh.line([[-20, y], [24, y]], { w: .6 })); [-8, 4, 16].forEach(x => sh.line([[x, -19], [x * .8 + 1, 15]], { w: .6 })); });
    group(sh, `translate(-20 ${-UP})`, () => M.kit.side(sh, c, fit, t, { face: hi ? 'Happy' : 'Bored', blink: !hi, turn: hi ? .5 : .85, look: [1, .1], sx: .94, sy: .95 + .01 * Math.sin(a), lean: .07, legs: [], L: [72, -50], R: hi ? [112 + Math.sin(t * 12) * 12, -140] : [74, -56], elbow: [[-.2, 1, 10], [hi ? 1 : -.3, 1, 10]], sway: -1 }));
    shin(a);
  });
}

const LIFE = {
  'Fish': [8, fishing], 'Knead': [10, knead], 'Grill': [8, grill], 'Eat a skewer': [6, eatSkewer], 'Cycle': [4, cycle],
  // One paw up, side to side. On a chair or standing.
  'Wave': [2.4, (sh, c, fit, t) => {
    const k = act(t, .25, .6, 1.8, 2.1), v = Math.sin(t * 12) * k, S = [[-72, -76], [76, -80]], o = { face: k > .5 ? 'Happy' : 'Bored', blink: false, turn: .3, look: [.6, -.2], sy: 1 + .015 * k, S, L: CHAIR ? [-58, -40] : [-66, -34], R: arcTo(S[1], CHAIR ? [60, -40] : [78, -34], [112 + v * 12, -140], k), elbow: [null, [1, .2, 14]], wrist: [0, v * .35] };
    if (CHAIR) seat(sh, c, fit, t, o); else { shadow(sh, 0, 86); drawn(sh, c, fit, t, o); }
  }],
  'Talk': [2, chat('Bored', true)], 'Listen': [2, chat('Bored', false)], 'Laugh': [2, chat('Laughing', false)], 'High five': [2, highFive], 'Finger guns': [2.4, fingerGuns], 'Fist bump': [2.4, fistBump],
  // Reaches out for a croissant and brings it back to its chest.
  'Take': [2.6, (sh, c, fit, t) => {
    const p = ARC(TO || [118, -124]), [d, r] = keys(t, [[0, REST], [.5, REST], [1.05, p], [1.5, p], [2.05, [14, 44]], [2.6, [14, 44]]]), k = act(t, .6, 1.05, 1.5, 1.95); shadow(sh, 0, 86);
    M.kit.side(sh, c, fit, t, { face: t > 1.5 ? 'Happy' : 'Bored', blink: false, look: [1, -.3 * k], sx: 1, lean: .06 * k, R: swing(M.kit.EDGE, [d, r]), L: [-68, -33], carry: q => { if (t > 1.45) ITEM === 'skewer' ? put(sh, q[0] + 4, q[1] - 14, 1, () => skewer(sh)) : put(sh, q[0] + 12, q[1] + 12, .8, () => Food().draw(sh, ITEM || 'Croissant')); } });
  }],
  // Bobs from side to side with its paws going up in turn.
  'Dance': [3.2, (sh, c, fit, t) => {
    const s = Math.sin(t / 1.6 * TAU), b = Math.abs(Math.sin(t / .8 * TAU / 2)), S = [[-76, -78], [76, -78]], up = d => arcTo(S[d < 0 ? 0 : 1], [d * 92, -44], [d * 112, -136], (1 + d * s) / 2); shadow(sh, 0, 86);
    drawn(sh, c, fit, t, { face: 'Bored', blink: false, turn: s * .35, look: [s * .8, .2], lean: s * .07, sy: 1 - .04 * b, L: up(-1), R: up(1), S, elbow: [[-1, .4, 13], [1, .4, 13]], sway: s, legs: [[-24, -Math.max(0, -s) * 9], [24, -Math.max(0, s) * 9]] });
  }],
  // Jumps up and lands in a puddle, and the water goes everywhere.
  'Splash': [1.6, (sh, c, fit, t) => {
    const up = hop(t), low = t > .9 ? 1 - ease(span(t, .9, 1.2)) : ease(span(t, .08, .26)) * (1 - ease(span(t, .26, .38))), wet = span(t, .86, 1.5), arms = 1 - low * .6; shadow(sh, 0, 86 - up * .5);
    if (wet > 0 && wet < 1) sh.line(Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * TAU) * (50 + wet * 62), 3 + Math.sin(i / 16 * TAU) * (6 + wet * 9)]), { w: 1.4 * (1 - wet), col: '#ffffff' });
    group(sh, `translate(0 ${f1(-up)})`, () => drawn(sh, c, fit, t, { face: up > 14 ? 'Happy' : wet > 0 && wet < .6 ? 'Happy' : 'Bored', blink: false, sy: 1 - .1 * low, L: [-104, lerp(-48, -112, up / 60 * arms)], R: [104, lerp(-48, -112, up / 60 * arms)], S: [[-76, -78], [76, -78]], elbow: [[-1, .4, 13], [1, .4, 13]], legs: [[-24, 0], [24, 0]] }));
    if (wet > 0 && wet < 1) each(10, i => { const a = -Math.PI * (.06 + .88 * i / 9), v = 82 + (i * 37 % 40), x = Math.cos(a) * (48 + v * wet), y = 2 + Math.sin(a) * v * 1.35 * wet + 150 * wet * wet; if (y < 12) sh.oval(x, y, 5.6 - 2.4 * wet, 7 - 3 * wet, '#bfe0f2', { w: .7 }); });
  }],
  'Make coffee': [8.4, brew], 'Fry a fish': [7.2, stoveFry], 'Reach left': [2.2, reach(true)], 'Reach right': [2.2, reach(false)],
  'Loaf': [12, loaf], 'Belly up': [10, belly], 'Doze': [4.8, doze],
  // Looks up at the night sky. Near the end it sees something, and points.
  'Stargaze': [12, (sh, c, fit, t) => {
    const k = act(t, 7.1, 7.5, 9.2, 9.8), wow = t > 7 && t < 9.4, x = wow ? lerp(.55, -.45, ease(span(t, 7.2, 8.2))) : Math.sin(t / 12 * TAU) * .4, S = [[-72, -76], [74, -78]];
    settle(sh, c, fit, t, { face: t > 7.2 && t < 10 ? 'Starstruck' : 'Begging', blink: !wow, turn: x, look: [x, -.95], pitch: .62 + .12 * k, sy: 1 + .012 * Math.sin(t * 2.6) + .02 * k, S, L: [-84, -30], R: arcTo(S[1], [86, -30], [104, -158], k), elbow: [[-1, .2, 11], [1, .2, 14]] });
  }],
  // Leans back with its paws on the arms, yawns, then looks about.
  'Relax': [12, (sh, c, fit, t) => {
    const x = ease(span(t, 6.4, 7)) * (1 - ease(span(t, 8.4, 9))) - ease(span(t, 9.2, 9.8)) * (1 - ease(span(t, 10.6, 11))), yawn = t > 3.6 && t < 5.1, k = act(t, 3.3, 3.75, 4.95, 5.45), S = [[-72, -76], [74, -78]];
    settle(sh, c, fit, t, { face: yawn ? 'Yawning' : 'Bored', turn: x * .6, look: [x * .8, 0], pitch: yawn ? .5 : 0, sy: 1 + .012 * Math.sin(t * 2.6) + (yawn ? .03 : 0), S, L: [-84, -30], R: arcTo(S[1], [86, -30], [44, -106], k), elbow: [[-1, .2, 11], [1, .1, 14]], wrist: [0, -.3 * k] });
  }],
  'Sip coffee': [5.6, (sh, c, fit, t) => {
    const k = act(t, 1.05, 1.55, 2.9, 3.4), sip = t > 1.6 && t < 2.9, after = t > 3.3 && t < 4.9, q = [lerp(50, 40, k), lerp(-58, -98, k)]; 
    settle(sh, c, fit, t, { face: sip ? 'Sipping' : 'Bored', blink: false, look: after ? [.9, 0] : [.3, .9], pitch: sip ? .12 : 0, sy: 1 + .012 * Math.sin(t * 3), L: [-58, -40], R: q, S: [[-70, -76], [76, -78]], elbow: [[-1, .4, 10], [1, .8, 15]], hold: () => { mug(sh, q[0] - 16, q[1] + 15, ROSE, 1.5); }, over: () => { if (!sip) steam(sh, q[0] - 15, q[1] - 26, t); } });
  }],
  'Read': [7, (sh, c, fit, t) => {
    const flip = span(t, 3, 3.6), paw = keys(t, [[2.55, [56, -50]], [2.8, [60, -48]], [3, [54, -62]], [3.32, [6, -78]], [3.45, [2, -74]], [3.95, [58, -53]], [4.15, [56, -50]]]), x = Math.sin(t * 1.9) * .5, wow = t > 5 && t < 6.4;
    settle(sh, c, fit, t, { face: 'Bored', blink: !wow, look: [x, .95], pitch: -.42, turn: x * .12, S: [[-72, -74], [72, -74]], L: [-54, -50], R: paw, elbow: [[-1, .6, 13], [.8, 1, 15]], hold: () => book(sh, 0, -44, flip) });
  }],
  'Look out': [6, (sh, c, fit, t) => { shadow(sh, 0, 86); back(sh, c, fit, t, { ear: Math.max(0, Math.sin(t * 9)) * (t % 3 > 2.4 ? 1 : 0) }); }],
  'Water the plant': [5, (sh, c, fit, t) => {
    const at = t => act(t, .5, 1.05, 3.75, 4.3), k = at(t), tip = 24 * keys(t, [[.7, 0], [1.25, 1.12], [1.45, 1], [3.6, 1], [3.95, 0]]) - (k - at(t - .08)) * 26, wet = span(t, 1.3, 2) * (1 - span(t, 3.6, 4.6)), sway = Math.sin(t * 2.6) * 2 * k; shadow(sh, -44, 86); shadow(sh, 168, 34); pot(sh, 168, 0, t, wet);
    const q = arcTo(M.kit.EDGE, [114, -44], [118, -124], k); q[1] += sway; group(sh, 'translate(-44 0)', () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, .2], lean: .05 * k, sx: 1, pin: 1, R: q, L: [-68 - 6 * k, -33 - 3 * k], wrist: [0, -.2 * k], carry: R => can(sh, R[0] + 16, R[1] - 2, tip) }));
    if (t > 1.2 && t < 3.72) each(7, i => { const g = (t * 1.8 + i / 7) % 1; sh.oval(146 + (i % 3) * 9 + g * 10, -122 + sway + g * 58, 2.8, 4.4, '#7db8e6', { w: .5 }); });
  }],
  // Uses the coffee table that stands in the living room; the cat stands to the left of it.
  'Push a cup': [7.5, (sh, c, fit, t) => {
    const X = TABLE[0] + 34, Y = TABLE[2] + 1, n = [.9, 1.9, 2.9].map(a => ease(span(t, a, a + .3))), slide = (n[0] + n[1] + n[2]) * 7, f = span(t, 3.3, 3.75), down = f * f, broke = t > 3.75, hit = [.9, 1.9, 2.9].some(a => t > a - .1 && t < a + .3), at = t => keys(t, [[.1, 0], [.28, -.1], [.66, 1.03], [.78, 1], [3.75, 1], [4.15, 0]]), k = at(t);
    const gap = keys(t, [[.6, 14], [.76, 19], [.9, 2], [1.2, 0], [1.5, 15], [1.74, 20], [1.9, 2], [2.2, 0], [2.5, 15], [2.72, 24], [2.9, 2], [3.2, -8], [3.5, -2]]), cx = X + slide * .5, cy = Y - 1 + slide * .5 + down * 58; shadow(sh, -8, 86); const sly = t > 4.5;   // it stares at what it did, then turns round, pleased with itself
    const turn = lerp(.9, -.25, ease(span(t, 4.5, 5)));   // its arm comes back to the front as it turns to face us
    if (sly) group(sh, 'translate(-8 0)', () => drawn(sh, c, fit, t, { face: 'Smug', blink: false, turn, far: turn > .3 ? 1 : 0, look: [t < 5.9 ? -.6 : .8, 0], L: [-66, -34], R: [lerp(72, 98, clamp(turn)), -34], S: [[-60, -66], [lerp(68, 82, clamp(turn)), -80]], bend: [7, -7] }));
    else group(sh, 'translate(-8 0)', () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, t > 3.4 ? .9 : hit ? .6 : .3], lean: .05 * k - gap * .0015 * k, sx: 1, pin: 1, R: arcTo(M.kit.EDGE, [100, -33], [Math.min(cx, X + 11) - 14 - gap, Y - 18 + slide * .3 - Math.max(0, gap) * .55], k), wrist: [0, (gap - 6) * -.02 * k], L: [-68 - 5 * k, -33 - 2 * k] }));
    if (!broke) put(sh, cx, cy, 1.15, () => mug(sh, 0, 0, '#ffffff', 1), f * 70);
    else { [[-18, 0, .3], [2, 4, -.4], [20, -1, .9]].forEach(([p, q, a]) => sh.shape(rotAt([[-9, 5, 1], [-4, -8, 1], [8, -5, 1], [9, 6, 1]], cx + p, 28 + q, a), '#ffffff', { w: .9 })); const p = span(t, 3.75, 4.3); if (p < 1) [-1, 1].forEach(d => puff(sh, cx + d * (14 + p * 26), 24 - p * 8, 11 * (1 - p * .5))); }
  }],
  'Pour a coffee': [6, (sh, c, fit, t) => {
    const pour = t > .9 && t < 3.6, k = act(t, .42, .84, 3.6, 4.05), art = ease(span(t, 2.6, 3.8)), up = ease(span(t, 4, 4.5)) * (1 - ease(span(t, 5.6, 6))), w = Math.sin(t * 9) * (pour ? 2.5 : 0), cy = -46 - up * 26; shadow(sh, 0, 86);
    drawn(sh, c, fit, t, { face: 'Bored', blink: false, look: [.1, .95], pitch: t > 4 ? .1 : -.35, L: [-46, cy + 2], R: [58 + w, lerp(-48, -86, k)], S: [[-72, -76], [80, -80]], elbow: [[-1, .5, 12], [1, .5, 15]], hold: () => {
      if (pour) sh.line([[24 + w, -96], [10 + w, -84], [2, cy - 16]], { w: 2.4, col: '#ffffff', pen: { taper: 0 } });
      sh.shape([[-34, cy - 26, 1], [30, cy - 26, 1], [20, cy + 8], [-24, cy + 8]], YEL); sh.oval(-2, cy - 26, 32, 10, '#8a5734'); if (art > 0) sh.fill(heart(-2, cy - 26, 13 * art).map(p => [p[0], cy - 26 + (p[1] - cy + 26) * .5, p[2]]), '#fff6e6');
    }, over: R => { put(sh, R[0] - 14, R[1] + 8, 1, () => { sh.shape([[-18, -26, 1], [14, -26, 1], [18, 10, 1], [-14, 10, 1]], GREY); sh.shape([[-18, -26, 1], [-28, -30, 1], [-16, -14, 1]], GREY, { w: .9 }); }, -38 * k); if (t > 4.2) steam(sh, -2, cy - 38, t); } });
  }],
};
// Asleep on its cushion with a soft toy in its arms, or tucked up in its bed beside it.
function inBed(sh, cat, fit, t, toy, bed) {
  const b = Math.sin(t / 2.4 * TAU), r = 9 + 8 * (b + 1) / 2, [X, Y, K] = House.BED; plush(sh, toy, 112, 4 + b, .84, 10);
  drawCat(sh, cat, fit, t, { face: 'Asleep', sy: .8 + .014 * b, sx: 1.12 - .01 * b, legs: [], arms: false, tail: false, blink: false });
  group(sh, `scale(${1 / K}) translate(${-X} ${-Y})`, () => House.tuck(sh, bed, 1.5 * b)); const c = typeof cat === 'object' ? cat : M.CATS[cat] || M.CATS.Marmalade; [-40, 34].forEach(x => { const y = -58 - 2 * b; sh.oval(x, y, 15, 11, c.paws || c.base); [-5, 4].forEach(q => sh.line([[x + q, y + 9], [x + q, y + 2]], { w: .65 })); });
  sh.oval(16 + r * .8, -96 + r * .5, r, r, '#d6effb', { w: .6 }); sh.dot(16 + r * .5, -100 + r * .3, r * .2, '#fff');
}
function sleep(sh, cat, fit, t, toy, bed) {
  if (bed) return inBed(sh, cat, fit, t, toy, bed);
  const b = Math.sin(t / 2.4 * TAU), r = 9 + 8 * (b + 1) / 2; shadow(sh, 6, 132);
  sh.shape([[-128, -4], [-134, -20], [-60, -28], [60, -28], [138, -20], [132, -4], [0, 2]], BLUE); [-90, -30, 30, 90].forEach(x => sh.line([[x, -24], [x + 3, -4]], { col: '#fff', w: 1.4 }));
  group(sh, 'translate(0 -6)', () => drawCat(sh, cat, fit, t, { face: 'Asleep', sy: .72 + .018 * b, sx: 1.2 - .012 * b, legs: [], blink: false, L: [24, -26], R: [88, -34], S: [[-56, -50], [70, -56]], bend: [8, 9], tail: [[-78, -36], [-116, -22], [-140, -44], [-128, -84]], sway: b * .4, hold: () => plush(sh, toy, 66, 6 + b, .74, 11) }));
  sh.oval(16 + r * .8, -92 + r * .5, r, r, '#d6effb', { w: .6 }); sh.dot(16 + r * .5, -96 + r * .3, r * .2, '#fff');
}
const dressed = f => f === 'Auto' || !f ? 'None' : f;
root.Life = { hop, draw(sh, n, c, fit, t, chair, which, to, waves, item, low) { const [len, f] = LIFE[n]; CHAIR = !!chair; MACHINE = which; TO = to || null; WAVES = !!waves; ITEM = item || ''; LOW = !!low; f(sh, c, n === 'Fry a fish' && fit === 'Auto' ? 'Chef' : dressed(fit), ((t % len) + len) % len); }, sleep: (sh, c, fit, t, toy, bed) => sleep(sh, c, fit === 'Auto' || !fit ? 'Pyjamas' : fit, ((t % 4.8) + 4.8) % 4.8, toy, bed), plush: (sh, n) => plush(sh, n, 0, 0, 1), friends: f => { friend = f; }, NAMES: Object.keys(LIFE), SECONDS: Object.fromEntries(Object.entries(LIFE).map(([n, l]) => [n, l[0]])), PLUSHES: Object.keys(PLUSH).filter(n => !PRIZES[n]), PRIZES: Object.keys(PRIZES) };
})(typeof module !== 'undefined' ? module.exports : window);
