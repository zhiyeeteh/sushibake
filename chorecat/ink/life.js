// What the cat gets up to by itself, and the soft toys it sleeps with. Everything is drawn round the cat's feet at 0,0.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker, House = root.House || require('./house.js').House;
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
const reach = left => (sh, c, fit, t) => {
  const arm = t => keys(t, [[0, [70, 54]], [.2, [70, 54]], [.42, [94, 50]], [.78, [-25, 58]], [.96, [-14, 55]], [1.5, [-14, 55]], [1.64, [-20, 50]], [1.98, [77, 53]], [2.2, [70, 54]]]);
  const b = keys(t, [[0, 0], [.14, 0], [.36, -.35], [.7, 1.08], [.9, 1], [1.46, 1], [1.88, -.08], [2.1, 0]]), feel = WAVE(t, .9, 1.55), [d, r] = arm(t), v = d - arm(t - .07)[0], w = Math.sin(t * 13) * feel; shadow(sh, 5 * b, 86);
  group(sh, left ? 'scale(-1 1)' : 'scale(1 1)', () => group(sh, `translate(${f1(5 * b)} 0)`, () => M.kit.side(sh, c, fit, t, { blink: false, look: [1, .25 * b + .1 * w], lean: .08 * b, sx: 1, sy: 1 + .015 * b, sway: .2 - .7 * b, L: [-68 - 7 * b, -33 - 4 * Math.max(0, b)], R: swing(M.kit.EDGE, [d + w * 5, r + w * 2]), elbow: [null, [-1, .9]], wrist: [0, clamp(-v * .012, -.6, .6) + w * .3] })));
};

const LIFE = {
  'Make coffee': [8.4, brew], 'Fry a fish': [7.2, stoveFry], 'Reach left': [2.2, reach(true)], 'Reach right': [2.2, reach(false)],
  'Loaf': [12, loaf], 'Belly up': [10, belly],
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
root.Life = { draw(sh, n, c, fit, t, chair, which) { const [len, f] = LIFE[n]; CHAIR = !!chair; MACHINE = which; f(sh, c, n === 'Fry a fish' && fit === 'Auto' ? 'Chef' : dressed(fit), ((t % len) + len) % len); }, sleep: (sh, c, fit, t, toy, bed) => sleep(sh, c, fit === 'Auto' || !fit ? 'Pyjamas' : fit, ((t % 4.8) + 4.8) % 4.8, toy, bed), plush: (sh, n) => plush(sh, n, 0, 0, 1), NAMES: Object.keys(LIFE), SECONDS: Object.fromEntries(Object.entries(LIFE).map(([n, l]) => [n, l[0]])), PLUSHES: Object.keys(PLUSH) };
})(typeof module !== 'undefined' ? module.exports : window);
