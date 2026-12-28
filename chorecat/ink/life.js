// What the cat gets up to by itself, and the soft toys it sleeps with. Everything is drawn round the cat's feet at 0,0.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker, House = root.House || require('./house.js').House;
const { TAU, lerp, clamp, ease, span, rotAt, f1, limb, curve, flat } = Ink.kit, { drawCat, sit, seat, shadow, star, heart, puff, group, B } = M.kit, { put, mug, TABLE } = House;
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
const plush = (sh, n, x, y, k, a = 0) => put(sh, x, y, k, () => (PLUSH[n] || PLUSH.Fish)(sh), a);

// ---------- the cat from behind, for looking out of the window ----------
function back(sh, cat, fit, t, o) {
  const c = typeof cat === 'object' ? cat : M.CATS[cat] || M.CATS.Marmalade, F = M.OUTFITS[fit] || {}, tilt = o.tilt || 0, ears = cat === 'Siamese' || cat === 'Ragdoll', col = c.painted || ears ? c.base : c.coat, sy = 1 + .012 * Math.sin(t * 3.4);
  const T = q => [q[0] * -1 - q[1] * tilt * .001 * -40, q[1] * sy - (o.ear && q[1] < -210 && q[0] > 0 ? 7 * o.ear : 0), q[2]], P = (c.body || B.head).map(T);
  [[-28, 0], [26, 0]].forEach(([x, y]) => { sh.shape([[x - 12, y - 24], [x - 13, y - 6], [x - 4, y - 1], [x + 8, y - 1], [x + 14, y - 6], [x + 12, y - 24]], F.shoes || F.legs || c.paws || c.base); });
  sh.fill(P, col);
  sh.inside(P, () => {
    if (c.painted) c.draw.forEach(d => d(sh)); else { if (ears) { sh.fill([[-120, -260, 1], [120, -260, 1], [104, -178], [40, -190], [0, -170], [-40, -190], [-104, -178]], c.coat); } if (cat === 'Calico') { sh.fill([[-130, -250], [-10, -210], [-26, -130], [-130, -110]], '#5a5560'); sh.fill([[20, -120], [120, -110], [120, -10], [40, -20]], c.base); } if (!c.plainTail && cat !== 'Calico' && cat !== 'Siamese') [[-196, 30], [-176, 40], [-156, 30]].forEach(([y, w]) => sh.line([[-w, y - 4], [0, y + 5], [w, y - 4]], { col: c.dark, w: 2.6 })); }
    if (F.arm) sh.fill([[-140, -92, 1], [0, -84], [140, -92, 1], [140, 20, 1], [-140, 20, 1]], F.arm);
    if (F.arm) sh.line([[-140, -92], [0, -84], [140, -92]], { w: .9 });
  });
  sh.line(P, { closed: true }); if (F.hat) { sh.add('<g transform="translate(2 -192)">'); F.hat(sh, t); sh.add('</g>'); }
  const w = Math.sin(t * 1.9), tail = [[6, -34], [40, -14 - w * 4], [84, -20 - w * 14], [104 + w * 10, -62 - w * 12]], Q = []; for (let i = 0; i < 9; i++) { const u = i / 8, v = 1 - u; Q.push([0, 1].map(d => v * v * v * tail[0][d] + 3 * v * v * u * tail[1][d] + 3 * v * u * u * tail[2][d] + u * u * u * tail[3][d])); }
  limb(sh, Q, 20, 18, c.coat, { round: 1, tip: c.tip || c.base, marks: c.plainTail ? null : c.tailMarks ? (m, nn) => c.tailMarks(sh, m, nn) : null });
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
let CHAIR = false;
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
function brew(sh, c, fit, t) {
  const [X, Y, K] = House.BARISTA, on = ease(span(t, .7, 1.05)), off = ease(span(t, 7, 7.35)), go = ease(span(t, 0, .55)) * (1 - ease(span(t, 7.55, 8.2))), dx = -46 * go, H = 60, lift = H * on * (1 - off) + 16 * (Math.sin(span(t, .7, 1.05) * Math.PI) + Math.sin(span(t, 7, 7.35) * Math.PI)), step = ease(span(t, .35, .65)) * (1 - ease(span(t, 7.5, 7.75)));
  const to = (x, y) => [-((x - X) / K - dx), (y - Y) / K + lift], pull = ease(span(t, 1.9, 2.2)), going = t > 2.2 && t < 5.3, got = t > 6.1, lever = to(-134, -184 + pull * 18), cup = to(-144, -146), rest = mix([80, -36], [128, -92], ease(span(t, 1, 1.3)) * (1 - ease(span(t, 6.2, 6.6)))), chest = [106, -76], k = ease(span(t, 1.3, 1.75)) * (1 - ease(span(t, 2.5, 3))), g = ease(span(t, 5.6, 6.1)), back = ease(span(t, 6.2, 6.8));
  const R = got ? mix(cup, chest, back) : t > 5.4 ? mix(rest, cup, g) : mix(rest, lever, k), L = got ? mix([101, -84], [96, -58], back) : mix([-68, -33], [101, -84], ease(span(t, .95, 1.3))), moving = (go > 0 && go < 1) ? Math.sin(t * 16) : 0;
  shadow(sh, dx, 80); group(sh, `translate(${f1(dx)} 0)`, () => stepUp(sh, step * H / 40));
  group(sh, `translate(${f1(dx)} ${f1(-lift)}) scale(${t > 7.5 ? 1 : -1} 1)`, () => M.kit.side(sh, c, fit, t, { blink: !going, look: [1, got ? .7 : going ? .55 : k > .3 ? -.4 : .2], sy: 1 + .01 * Math.sin(t * (going ? 7 : 3)), legs: moving ? [[-18 + moving * 14, 0], [30 - moving * 14, 0]] : null, R, L,
    hold: () => { if (t < 7.5) group(sh, `scale(-1 1) translate(${f1(-dx)} ${f1(lift)}) scale(${1 / K}) translate(${-X} ${-Y})`, () => { const q = going ? Math.sin(t * 60) * .7 : 0; group(sh, `translate(${f1(q)} 0)`, () => House.counter(sh, MACHINE, got));
      if (going) { sh.line([[-162, -168], [-162, -152]], { w: 2.2, col: '#6b3f22', pen: { taper: 0 } }); [0, 1, 2].forEach(j => sh.line([[-240, -206 + j * 14], [-249, -208 + j * 14]], { w: Math.sin(t * 24 + j) > 0 ? 1.1 : .5 })); } if (t > 3 && !got) steam(sh, -164, -152, t); }); if (got) mug(sh, R[0] + 12, R[1] + 14, ROSE, 1.2); }, over: () => { if (back > .9) steam(sh, R[0] + 12, R[1] - 22, t); } }));
}
// Frying at the stove, on the same step so the pan is level with the top of it.
function stoveFry(sh, c, fit, t) { stepUp(sh, 1); group(sh, 'translate(0 -40)', () => M.kit.fry(sh, c, fit, t, -112)); }
// Turns to something beside it and reaches in: the fridge, the washer, the cakes.
const reach = left => (sh, c, fit, t) => { const k = ease(span(t, .35, .8)) * (1 - ease(span(t, 1.6, 2))), w = Math.sin(t * 9) * 4 * k; shadow(sh, 0, 86); group(sh, left ? 'scale(-1 1)' : 'scale(1 1)', () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, .2 * k], lean: .06 * k, R: [lerp(80, 142, k), lerp(-36, -100 + w, k)] })); };

const LIFE = {
  'Make coffee': [8.4, brew], 'Fry a fish': [7.2, stoveFry], 'Reach left': [2.2, reach(true)], 'Reach right': [2.2, reach(false)],
  'Loaf': [12, loaf], 'Belly up': [10, belly],
  // Leans back with its paws on the arms, yawns, then looks about.
  'Relax': [12, (sh, c, fit, t) => {
    const x = ease(span(t, 6.4, 7)) * (1 - ease(span(t, 8.4, 9))) - ease(span(t, 9.2, 9.8)) * (1 - ease(span(t, 10.6, 11))), yawn = t > 3.6 && t < 5.1;
    settle(sh, c, fit, t, { face: yawn ? 'Yawning' : 'Bored', turn: x * .6, look: [x * .8, 0], pitch: yawn ? .5 : 0, sy: 1 + .012 * Math.sin(t * 2.6) + (yawn ? .03 : 0), L: [-84, -30], R: yawn ? [44, -104] : [86, -30], bend: yawn ? [10, -14] : [10, -10] });
  }],
  'Sip coffee': [5.6, (sh, c, fit, t) => {
    const k = ease(span(t, 1.1, 1.6)) * (1 - ease(span(t, 2.9, 3.4))), sip = t > 1.6 && t < 2.9, after = t > 3.3 && t < 4.9, q = [lerp(50, 40, k), lerp(-58, -98, k)]; 
    settle(sh, c, fit, t, { face: sip ? 'Sipping' : 'Bored', blink: false, look: after ? [.9, 0] : [.3, .9], pitch: sip ? .12 : 0, sy: 1 + .012 * Math.sin(t * 3), L: [-58, -40], R: q, S: [[-70, -76], [72, -78]], bend: [8, -12], hold: () => { mug(sh, q[0] - 16, q[1] + 15, ROSE, 1.5); }, over: () => { if (!sip) steam(sh, q[0] - 15, q[1] - 26, t); } });
  }],
  'Read': [7, (sh, c, fit, t) => {
    const flip = span(t, 3, 3.6), x = Math.sin(t * 1.9) * .5, wow = t > 5 && t < 6.4;
    settle(sh, c, fit, t, { face: 'Bored', blink: !wow, look: [x, .95], pitch: -.42, turn: x * .12, S: [[-72, -74], [72, -74]], L: [-54, -50], R: flip > 0 && flip < 1 ? [54 * Math.cos(flip * Math.PI), -64 - Math.sin(flip * Math.PI) * 14] : [56, -50], bend: [12, -12], hold: () => book(sh, 0, -44, flip) });
  }],
  'Look out': [6, (sh, c, fit, t) => { shadow(sh, 0, 86); back(sh, c, fit, t, { ear: Math.max(0, Math.sin(t * 9)) * (t % 3 > 2.4 ? 1 : 0) }); }],
  'Water the plant': [5, (sh, c, fit, t) => {
    const k = ease(span(t, .5, 1.1)) * (1 - ease(span(t, 3.7, 4.3))), wet = span(t, 1.2, 2) * (1 - span(t, 3.6, 4.6)), q = [116, lerp(-66, -124, k)]; shadow(sh, -44, 86); shadow(sh, 168, 34); pot(sh, 168, 0, t, wet);
    group(sh, 'translate(-44 0)', () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, .2], lean: .03 * k, R: q, L: [lerp(-68, 96, k), lerp(-33, -100, k)], hold: () => can(sh, q[0] + 16, q[1] - 2, 24 * k) }));
    if (k > .9) each(7, i => { const g = (t * 1.8 + i / 7) % 1; sh.oval(144 + (i % 3) * 9 + g * 10, -122 + g * 58, 2.8, 4.4, '#7db8e6', { w: .5 }); });
  }],
  // Uses the coffee table that stands in the living room; the cat stands to the left of it.
  'Push a cup': [7.5, (sh, c, fit, t) => {
    const X = TABLE[0] + 34, Y = TABLE[2] + 1, n = [.9, 1.9, 2.9].map(a => ease(span(t, a, a + .3))), slide = (n[0] + n[1] + n[2]) * 7, f = span(t, 3.3, 3.75), down = f * f, broke = t > 3.75, reach = t > .5 && t < 3.6 ? 1 : 0, hit = [.9, 1.9, 2.9].some(a => t > a - .1 && t < a + .3), k = ease(span(t, .4, .7)) * (1 - ease(span(t, 3.7, 4.1)));
    const cx = X + slide * .5, cy = Y - 1 + slide * .5 + down * 58; shadow(sh, -8, 86); const sly = t > 4.5;   // it stares at what it did, then turns round, pleased with itself
    if (sly) group(sh, 'translate(-8 0)', () => drawn(sh, c, fit, t, { face: 'Smug', blink: false, turn: lerp(.45, -.25, ease(span(t, 4.5, 4.9))), look: [t < 5.9 ? -.6 : .8, 0], L: [-64, -36], R: [68, -36], S: [[-66, -74], [74, -78]], bend: [7, -7] }));
    else group(sh, 'translate(-8 0)', () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, t > 3.4 ? .9 : hit ? .6 : .3], R: [lerp(80, cx - 20 + (hit ? 6 : 0), k * reach + (t >= 3.6 ? k : 0) * (1 - reach)), lerp(-36, Y - 20 + slide * .3, k)] }));
    if (!broke) put(sh, cx, cy, 1.15, () => mug(sh, 0, 0, '#ffffff', 1), f * 70);
    else { [[-18, 0, .3], [2, 4, -.4], [20, -1, .9]].forEach(([p, q, a]) => sh.shape(rotAt([[-9, 5, 1], [-4, -8, 1], [8, -5, 1], [9, 6, 1]], cx + p, 28 + q, a), '#ffffff', { w: .9 })); const p = span(t, 3.75, 4.3); if (p < 1) [-1, 1].forEach(d => puff(sh, cx + d * (14 + p * 26), 24 - p * 8, 11 * (1 - p * .5))); }
  }],
  'Pour a coffee': [6, (sh, c, fit, t) => {
    const pour = t > .9 && t < 3.6, k = ease(span(t, .5, .9)) * (1 - ease(span(t, 3.6, 4))), art = ease(span(t, 2.6, 3.8)), up = ease(span(t, 4, 4.5)) * (1 - ease(span(t, 5.6, 6))), w = Math.sin(t * 9) * (pour ? 2.5 : 0), cy = -46 - up * 26; shadow(sh, 0, 86);
    drawn(sh, c, fit, t, { face: 'Bored', blink: false, look: [.1, .95], pitch: t > 4 ? .1 : -.35, L: [-46, cy + 2], R: [58 + w, lerp(-48, -86, k)], S: [[-72, -76], [72, -78]], bend: [10, -12], hold: () => {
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
root.Life = { draw(sh, n, c, fit, t, chair, which) { const [len, f] = LIFE[n]; CHAIR = !!chair; MACHINE = which; f(sh, c, n === 'Fry a fish' && fit === 'Auto' ? 'Chef' : dressed(fit), ((t % len) + len) % len); }, sleep: (sh, c, fit, t, toy, bed) => sleep(sh, c, fit === 'Auto' || !fit ? 'Pyjamas' : fit, ((t % 4.8) + 4.8) % 4.8, toy, bed), plush: (sh, n) => plush(sh, n, 0, 0, 1), NAMES: Object.keys(LIFE), SECONDS: Object.fromEntries(Object.entries(LIFE).map(([n, l]) => [n, l[0]])), PLUSHES: Object.keys(PLUSH) };
})(typeof module !== 'undefined' ? module.exports : window);
