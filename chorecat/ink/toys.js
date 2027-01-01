// Fourteen toys. Each is drawn once by itself (standing on y=0, about 130 wide) and once with the cat playing with it.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker;
const { TAU, lerp, clamp, ease, span, rotAt, f1 } = Ink.kit, { keys, swing, arcTo, act, drawCat, sit, seat, shadow, star, heart } = M.kit;
const RED = '#e2543a', ROSE = '#ef5160', PINK = '#f7a6c2', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', WOOD = '#c98b52', DWOOD = '#a9693c', GREEN = '#4f9d62', MINT = '#8fd6bd', LILAC = '#b9a5ec', PURPLE = '#6f5cc0', GREY = '#c9d2d8', DARK = '#4b4a57', ORANGE = '#ff9a3c';
const box = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
const rr = (x0, y0, x1, y1, r) => [[x0 + r, y0], [x1 - r, y0], [x1 - r * .25, y0 + r * .25], [x1, y0 + r], [x1, y1 - r], [x1 - r * .25, y1 - r * .25], [x1 - r, y1], [x0 + r, y1], [x0 + r * .25, y1 - r * .25], [x0, y1 - r], [x0, y0 + r], [x0 + r * .25, y0 + r * .25]];
// Moves, turns and scales a drawing, and keeps its outline close to the usual thickness.
function put(sh, x, y, k, fn, a = 0) { const pen = sh.pen; sh.pen = { ...pen, w: pen.w / Math.pow(k, .8) }; sh.add(`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)}) scale(${k.toFixed(3)})">`); fn(); sh.add('</g>'); sh.pen = pen; }
const tube = (sh, p, w, c) => { sh.line(p, { w, pen: { taper: 0 } }); sh.line(p, { w: (w - 1.7) / 1.45, col: c, pen: { taper: 0 } }); };
const note = (sh, x, y, c, two) => { sh.oval(x, y, 7, 5.5, c, { w: .7, rot: -.3 }); sh.line([[x + 6, y - 2], [x + 6, y - 28]], { w: 1 }); if (two) { sh.oval(x + 20, y - 4, 7, 5.5, c, { w: .7, rot: -.3 }); sh.line([[x + 26, y - 6], [x + 26, y - 32]], { w: 1 }); sh.line([[x + 6, y - 28], [x + 26, y - 32]], { w: 2.2 }); } else sh.line([[x + 6, y - 28], [x + 16, y - 20]], { w: 1.4 }); };
const notes = (sh, t, x, y, d = 1) => [0, 1, 2].forEach(i => { const k = (t * .55 + i / 3) % 1; sh.add(`<g opacity="${f1(Math.min(1, k * 6, (1 - k) * 3))}">`); note(sh, x + d * (k * 34 + i * 8) + Math.sin(k * 9 + i) * 7, y - k * 86, [ROSE, BLUE, YEL][i], i === 1); sh.add('</g>'); });

// ---------- the toys ----------
const tile = (sh, x, y, face, a = 0, k = 1) => put(sh, x, y, k, () => {
  sh.shape(rr(-15, -40, 19, 3, 5), GREEN); sh.shape(rr(-19, -43, 15, 0, 5), CREAM);
  if (face === 0) { sh.oval(-2, -21, 9, 9, ROSE, { w: .7 }); sh.dot(-2, -21, 3, CREAM); }
  if (face === 1) [[-9, -30, BLUE], [5, -30, GREEN], [-2, -21, ROSE], [-9, -12, GREEN], [5, -12, BLUE]].forEach(([p, q, c]) => sh.dot(p, q, 3.4, c));
  if (face === 2) [-9, -2, 5].forEach((p, i) => sh.line([[p, -33], [p, -10]], { col: i === 1 ? ROSE : GREEN, w: 1.5 }));
  if (face === 3) { sh.line([[-11, -29], [7, -29]], { col: ROSE, w: 1.2 }); sh.line([[-2, -35], [-2, -8]], { col: ROSE, w: 1.2 }); sh.shape(box(-10, -26, 6, -16), null, { col: ROSE, w: .9 }); }
}, a);
const block = (sh, x, y, c, mark, a = 0) => put(sh, x, y, 1, () => { sh.shape(box(-21, -42, 21, 0), c); sh.line(box(-14, -35, 14, -7), { closed: true, w: .6 }); if (mark === 'fish') { sh.fill([[-9, -21], [0, -28], [7, -21], [13, -27, 1], [13, -15, 1], [7, -21], [0, -14]], CREAM); } if (mark === 'star') sh.fill(star(0, -20, 10), CREAM); if (mark === 'heart') sh.fill(heart(0, -21, 9), CREAM); if (mark === 'dot') sh.dot(0, -21, 7, CREAM); }, a);
const wheels = (sh, xs, y, spin) => xs.forEach(x => { sh.oval(x, y, 9, 9, YEL); sh.dot(x + Math.cos(spin) * 3, y + Math.sin(spin) * 3, 2); });
const DRAW = {
  'Game console'(sh, o = {}) {
    sh.shape([[-40, -66, 1], [-56, -66], [-70, -56], [-72, -34], [-68, -10], [-54, -2], [-40, -2, 1]], ORANGE); sh.shape([[40, -66, 1], [56, -66], [70, -56], [72, -34], [68, -10], [54, -2], [40, -2, 1]], MINT);
    sh.shape(box(-41, -68, 41, 0), DARK); const S = box(-33, -59, 33, -10); sh.fill(S, SKY); sh.inside(S, () => { const x = ((o.t || 0) * 34) % 40; sh.fill([[-60, -18], [-20, -28], [10, -20], [44, -30], [44, 0, 1], [-60, 0, 1]], '#7cc47f'); [0, 40, 80].forEach(q => sh.oval(34 - x + q - 40, -46, 4, 4.5, YEL, { w: .5 })); const j = o.t ? Math.abs(Math.sin(o.t * 5)) * 12 : 5; sh.shape([[-14, -24 - j, 1], [-15, -38 - j, 1], [-10, -34 - j, 1], [-4, -34 - j, 1], [1, -38 - j, 1], [0, -24 - j, 1]], ORANGE, { w: .6 }); }); sh.line(S, { closed: true, w: .7 });
    sh.oval(-56, -48, 6, 6, DARK, { w: .6 }); [[-56, -30], [-56, -18], [-62, -24], [-50, -24]].forEach(([x, y]) => sh.dot(x, y, 2.6)); sh.oval(56, -20, 6, 6, DARK, { w: .6 }); [[56, -52, ROSE], [56, -38, BLUE], [49, -45, YEL], [63, -45, CREAM]].forEach(([x, y, c]) => sh.dot(x, y, 3.2, c));
  },
  Headphones(sh) {
    tube(sh, [[-46, -48], [-52, -86], [-30, -116], [0, -124], [30, -116], [52, -86], [46, -48]], 5.2, ROSE); tube(sh, [[-20, -120], [0, -125], [20, -120]], 7.6, PINK);
    [-1, 1].forEach(d => { sh.oval(d * 40, -34, 13, 29, DARK); sh.oval(d * 52, -34, 15, 33, ROSE); sh.oval(d * 56, -34, 6, 14, PINK, { w: .6 }); });
  },
  'Board game'(sh, o = {}) {
    sh.shape([[-50, -52, 1], [50, -52, 1], [72, -8, 1], [-72, -8, 1]], '#fdf0cf'); sh.shape(box(-72, -8, 72, 0), WOOD); const at = (u, v) => [lerp(lerp(-46, 46, u), lerp(-64, 64, u), v), lerp(-48, -13, v)], cs = [ROSE, YEL, MINT, BLUE, ORANGE, LILAC]; let i = 0;
    const cell = (u, v, du, dv) => sh.shape([[...at(u, v), 1], [...at(u + du, v), 1], [...at(u + du, v + dv), 1], [...at(u, v + dv), 1]], cs[i++ % 6], { w: .5 });
    for (let k = 0; k < 6; k++) cell(k / 6, 0, 1 / 6, .24); for (let k = 0; k < 2; k++) cell(5 / 6, .24 + k * .26, 1 / 6, .26); for (let k = 5; k >= 0; k--) cell(k / 6, .76, 1 / 6, .24); for (let k = 1; k >= 0; k--) cell(0, .24 + k * .26, 1 / 6, .26);
    sh.fill(star(0, -31, 11), YEL); const pawn = (x, y, c) => { sh.shape([[x - 9, y, 1], [x - 3, y - 16], [x + 3, y - 16], [x + 9, y, 1]], c, { w: .8 }); sh.oval(x, y - 20, 6.5, 6.5, c, { w: .8 }); };
    const h = o.hop == null ? null : o.hop; pawn(-38, -36, BLUE); if (h == null) pawn(34, -16, ROSE); else pawn(lerp(-8, 40, h), -16 - Math.sin(h * Math.PI * 3) ** 2 * 16, ROSE);
    if (!o.noDice) put(sh, -14, -14, 1, () => { sh.shape(rr(-9, -17, 9, 1, 3), '#fff', { w: .8 }); [[-4, -12], [4, -4], [0, -8]].forEach(([x, y]) => sh.dot(x, y, 1.8)); }, 8);
  },
  'Mahjong tiles'(sh) { tile(sh, 34, 0, 3); tile(sh, -8, 0, 1); tile(sh, -50, 0, 2); tile(sh, 14, -45, 0, 5); },
  'Film camera'(sh) {
    sh.shape([[-26, -72, 1], [-18, -90, 1], [22, -90, 1], [30, -72, 1]], DARK); sh.shape(box(-52, -80, -34, -72), GREY); sh.shape(rr(-64, -74, 64, 0, 9), GREY); sh.fill([[-64, -56, 1], [64, -56, 1], [64, -16, 1], [-64, -16, 1]], '#b5734a'); sh.line([[-64, -56], [64, -56]], { w: .7 }); sh.line([[-64, -16], [64, -16]], { w: .7 }); sh.line(rr(-64, -74, 64, 0, 9), { closed: true });
    sh.oval(2, -36, 31, 31, DARK); sh.oval(2, -36, 21, 21, '#7db8e6'); sh.dot(-5, -44, 5.5, '#fff'); sh.shape(box(-10, -86, 14, -75), SKY, { w: .7 }); sh.shape(box(38, -70, 56, -60), YEL, { w: .7 });
  },
  Skateboard(sh, o = {}) {
    wheels(sh, [-42, 42], -9, o.spin || .6); [-42, 42].forEach(x => sh.shape(box(x - 8, -22, x + 8, -14), GREY, { w: .7 }));
    sh.shape([[-86, -44], [-74, -40], [-58, -27], [0, -25], [58, -27], [74, -40], [86, -44], [84, -36], [66, -20], [0, -16], [-66, -20], [-84, -36]], ROSE); sh.line([[-54, -21.5], [0, -20], [54, -21.5]], { col: YEL, w: 1 });
  },
  Guitar(sh) {
    put(sh, 0, 0, 1, () => {
      sh.shape(box(-5, -124, 7, -52), DWOOD); sh.shape([[-9, -124, 1], [-12, -146], [1, -152], [14, -146], [11, -124, 1]], WOOD); [[-13, -142], [15, -142], [-12, -131], [14, -131]].forEach(([x, y]) => sh.dot(x, y, 3.6));
      sh.shape([[1, -72], [24, -74], [31, -58], [24, -46], [36, -30], [32, -8], [1, 0], [-30, -8], [-34, -30], [-22, -46], [-29, -58], [-22, -74]], ORANGE); sh.oval(1, -44, 10, 10, DARK, { w: .8 }); sh.shape(box(-12, -20, 14, -14), DWOOD, { w: .7 }); [-3, 1, 5].forEach(x => sh.line([[x, -140], [x, -17]], { w: .35, col: CREAM })); [-110, -96, -82].forEach(y => sh.line([[-5, y], [7, y]], { w: .5 }));
    }, 0);
  },
  Robot(sh, o = {}) {
    const s = Math.sin((o.t || 0) * 8), g = o.t ? s : 0; [-1, 1].forEach(d => { const u = Math.max(0, d * g) * 7; sh.shape(box(d * 17 - 8, -20 - u, d * 17 + 8, -6 - u), GREY, { w: .8 }); sh.shape(rr(d * 17 - 14, -9 - u, d * 17 + 13, 0 - u, 4), DARK, { w: .7 }); });
    [-1, 1].forEach(d => { tube(sh, [[d * 34, -48], [d * 48, -44 + d * g * 5], [d * 50, -30 + d * g * 9]], 3.4, GREY); sh.oval(d * 50, -25 + d * g * 9, 8, 8, YEL, { w: .9 }); });
    sh.shape(rr(-35, -62, 35, -17, 6), BLUE); sh.shape(rr(-20, -52, 20, -28, 4), CREAM, { w: .7 }); [[-10, ROSE], [0, YEL], [10, GREEN]].forEach(([x, c]) => sh.dot(x, -40, 4, c));
    sh.shape(box(-8, -70, 8, -60), GREY, { w: .8 }); sh.shape(rr(-32, -110, 32, -68, 8), SKY); [-13, 13].forEach(x => { sh.oval(x, -91, 9, 9, '#fff', { w: .8 }); sh.dot(x + g * 3, -91, 4); }); sh.line([[-10, -76], [0, -74], [10, -76]], { w: .9 }); sh.line([[0, -110], [0, -124]], { w: 1.1 }); sh.oval(0, -128, 6, 6, o.t && Math.sin(o.t * 12) > 0 ? YEL : ROSE, { w: .9 });
  },
  'Yo-yo'(sh) { sh.line([[4, -84], [14, -108], [-2, -122], [-16, -112], [-8, -100]], { w: .7 }); sh.oval(5, -43, 42, 43, '#c33d4c'); sh.oval(-3, -43, 42, 43, ROSE); sh.oval(-3, -43, 28, 29, YEL, { w: .8 }); sh.fill(star(-3, -42, 19), CREAM); },
  'Record player'(sh, o = {}) {
    const a = (o.t || 0) * 4; sh.shape([[-60, -40, 1], [60, -40, 1], [74, -12, 1], [-74, -12, 1]], MINT); sh.shape(box(-74, -13, 74, 0), '#5fb88e'); [-54, 54].forEach(x => sh.dot(x, -6, 3, YEL));
    sh.shape([[-60, -40, 1], [-66, -108, 1], [54, -108, 1], [60, -40, 1]], MINT); sh.shape([[-51, -48, 1], [-56, -100, 1], [45, -100, 1], [51, -48, 1]], '#5fb88e', { w: .7 }); sh.fill(heart(-4, -74, 13), CREAM);
    sh.oval(-12, -26, 43, 11.5, DARK); sh.oval(-12, -26, 30, 7.6, null, { w: .4, col: '#8a889a' }); sh.oval(-12, -26, 14, 4.2, ROSE, { w: .6 }); sh.dot(-12 + Math.cos(a) * 9, -26 + Math.sin(a) * 2.6, 1.9, '#fff'); sh.oval(48, -31, 7, 4, GREY, { w: .8 }); sh.line([[48, -32], [50, -22], [26, -21]], { w: 1.4 });
  },
  'Building blocks'(sh) { block(sh, -26, 0, ROSE, 'heart'); block(sh, 22, 0, BLUE, 'fish'); block(sh, -4, -43, YEL, 'star', -4); },
  Laptop(sh) {
    sh.shape([[-62, -26, 1], [62, -26, 1], [76, -5, 1], [-76, -5, 1]], '#dfe5e9'); sh.shape(box(-76, -6, 76, 1), GREY); sh.fill([[-52, -23, 1], [52, -23, 1], [57, -13, 1], [-57, -13, 1]], DARK); [-20, -16].forEach(y => sh.line([[-52, y], [52, y]], { w: .5, col: '#8a889a' })); sh.shape([[-15, -11, 1], [15, -11, 1], [16, -7, 1], [-16, -7, 1]], GREY, { w: .5 });
    sh.shape(rr(-64, -108, 64, -26, 5), '#dfe5e9'); const S = box(-57, -101, 57, -33); sh.fill(S, SKY); sh.inside(S, () => { sh.shape(box(-46, -94, 14, -46), '#ffffff', { w: .6 }); sh.fill(box(-46, -94, 14, -87), ROSE); [-79, -71, -63, -55].forEach((y, i) => sh.line([[-40, y], [i % 2 ? -8 : 6, y]], { w: .6, col: BLUE })); sh.shape([[24, -46, 1], [22, -72, 1], [30, -65, 1], [42, -65, 1], [50, -72, 1], [48, -46, 1]], ORANGE, { w: .6 }); }); sh.line(S, { closed: true, w: .7 });
  },
  Journal(sh) {
    sh.shape(box(-40, -108, 46, 1), '#fffdf6'); sh.shape(rr(-46, -110, 40, 0, 5), '#c33d4c'); sh.fill(box(-45, -106, -33, -4), '#a32f3d'); sh.line([[-32, -109], [-32, -1]], { w: .6 }); sh.shape(box(-20, -88, 22, -56), CREAM, { w: .7 }); sh.fill(heart(1, -72, 9), ROSE); sh.line([[31, -110], [31, 0]], { w: 1.6, col: YEL });
    put(sh, 62, 0, 1, () => { sh.shape(box(-5, -84, 5, -14), YEL, { w: .8 }); sh.shape([[-5, -14, 1], [5, -14, 1], [0, 0, 1]], CREAM, { w: .8 }); sh.dot(0, -3, 2); sh.shape(box(-5, -93, 5, -84), PINK, { w: .8 }); }, 7);
  },
  'Claw machine'(sh, o = {}) {
    const cx = o.x || 0, drop = o.drop || 0; sh.shape(box(-46, -146, 46, 0), ROSE); sh.shape([[-50, -146, 1], [-44, -166], [44, -166], [50, -146, 1]], YEL); [-26, 0, 26].forEach(x => sh.dot(x, -155, 4, x ? ROSE : BLUE));
    const G = box(-38, -138, 38, -52); sh.fill(G, SKY); sh.inside(G, () => {
      const y = -126 + drop * 44, w = o.grab ? 4 : 10; [[-28, -54, PINK], [-8, -56, YEL], [14, -54, MINT], [31, -56, LILAC], [-18, -66, ORANGE], [22, -67, BLUE]].forEach(([x, q, c]) => { sh.oval(x, q, 11, 10, c, { w: .8 }); sh.dot(x - 3, q - 2, 1.5); sh.dot(x + 4, q - 2, 1.5); });
      sh.line([[cx, -140], [cx, y]], { w: 1.1 }); if (o.grab) { sh.oval(cx, y + 18, 10, 9, YEL, { w: .8 }); sh.dot(cx - 3, y + 16, 1.5); sh.dot(cx + 4, y + 16, 1.5); } sh.shape(box(cx - 9, y - 3, cx + 9, y + 5), GREY, { w: .8 }); [-1, 1].forEach(d => sh.line([[cx + d * 7, y + 5], [cx + d * (w + 4), y + 13], [cx + d * w * .5, y + 23]], { w: 1.2 }));
    }); sh.line(G, { closed: true }); sh.line([[-28, -128], [-28, -100]], { col: '#ffffff', w: 1.6 });
    sh.shape([[-50, -46, 1], [50, -46, 1], [54, -30, 1], [-54, -30, 1]], YEL); sh.line([[-22, -38], [-22 + (o.stick || 0) * 7, -56]], { w: 1.3 }); sh.oval(-22 + (o.stick || 0) * 7, -59, 7.4, 7.4, '#ea3330', { w: .8 }); sh.oval(18, -39, 8, 4, GREEN, { w: .8 }); sh.shape(box(-2, -23, 34, -4), DARK, { w: .8 });
  },
};
// How big each one is when it stands on the floor of a room.
const SIZE = { Laptop: .72, Journal: .64, 'Game console': .68, Headphones: .68, 'Board game': .76, 'Mahjong tiles': .66, 'Film camera': .63, Skateboard: .81, Guitar: .95, Robot: .90, 'Yo-yo': .51, 'Record player': .81, 'Building blocks': .73, 'Claw machine': .98 };
const TALL = { Laptop: 108, Journal: 110, 'Game console': 68, Headphones: 126, 'Board game': 62, 'Mahjong tiles': 90, 'Film camera': 92, Skateboard: 46, Guitar: 154, Robot: 136, 'Yo-yo': 124, 'Record player': 110, 'Building blocks': 88, 'Claw machine': 168 };   // in drawing units, for centring on a card
const RARE = ['Robot', 'Record player', 'Claw machine'];

// ---------- the cat plays. len is one round in seconds. ----------
const cat = (sh, c, fit, t, o) => drawCat(sh, c, fit, t, o), beside = (sh, c, fit, t, o) => M.kit.side(sh, c, fit, t, { blink: false, ...o }), aside = (sh, x, k, fn) => { sh.add(`<g transform="translate(${x} 0) scale(${k})">`); fn(); sh.add('</g>'); };
// These are used sitting down: on a chair if the room has one, on the floor if not.
const LAP = ['Game console', 'Laptop', 'Journal']; let CHAIR = false;
const rest = (sh, c, fit, t, o) => { if (!CHAIR) shadow(sh, 0, 104); (CHAIR ? seat : sit)(sh, c, fit, t, o); };
function consoleBack(sh) {
  sh.shape([[-40, -66, 1], [-56, -66], [-70, -56], [-72, -34], [-68, -10], [-54, -2], [-40, -2, 1]], MINT); sh.shape([[40, -66, 1], [56, -66], [70, -56], [72, -34], [68, -10], [54, -2], [40, -2, 1]], ORANGE); [-56, 56].forEach(x => sh.oval(x, -54, 6, 4, DARK, { w: .6 }));
  sh.shape(box(-41, -68, 41, 0), DARK); [-12, 0, 12].forEach(x => sh.line([[x - 4, -61], [x + 4, -61]], { w: .7, col: '#8a889a' })); sh.shape(box(-30, -17, 30, -6), '#5f5e6d', { w: .6 }); sh.fill([[-15, -36], [-4, -45], [8, -37], [17, -45, 1], [17, -27, 1], [8, -35], [-4, -27]], CREAM);
}
let WAVING = false;   // waves at somebody while it rides
const PLAY = {
  // The screen is on the cat's side, so what shows is the back.
  'Game console': [4, (sh, c, fit, t) => {
    const a = Math.sin(t * 3.1), win = t > 3.2, x = a * 6, up = keys(t, [[3.02, 0], [3.14, -.12], [3.36, 1.1], [3.5, 1], [3.72, 1], [4, 0]]), y = -54 - 30 * up + Math.sin(t * 9) * 1.5 * (1 - clamp(up));
    rest(sh, c, fit, t, { face: win ? 'Bored' : 'Fierce', blink: false, look: [a * .5, .9], turn: a * .16, pitch: win ? .3 : -.5, L: [-58 + x, y - 2 + a * 4 + Math.max(0, Math.sin(t * 17)) * 3], R: [60 + x, y - 2 - a * 4 + Math.max(0, Math.sin(t * 13)) * 3], S: [[-78, -80], [78, -80]], elbow: [[-1, .7, 15], [1, .7, 15]], hold: () => put(sh, x, y + 28, .84, () => consoleBack(sh), a * 9) });
  }],
  Laptop: [5, (sh, c, fit, t) => {
    const type = t < 2.6 || t > 4.1, up = act(t, 2.62, 3, 3.72, 4.12), k = 1 - clamp(up * 1.6), tap = type ? 0 : Math.sin(t * 9) * 4 * clamp(up), x = Math.sin(t * 2.3) * .4;
    rest(sh, c, fit, t, { face: 'Bored', blink: false, look: [type ? x : t < 3.3 ? -.7 : .5, .9], pitch: -.4, L: [-36, -50 - Math.max(0, Math.sin(t * 19)) * 9 * k], R: arcTo([80, -72], [40, -50 - Math.max(0, Math.sin(t * 16 + 2)) * 9 * k], [70 + tap, -106], up), S: [[-74, -76], [80, -72]], elbow: [[-1, .8, 14], [1, lerp(.9, .2, clamp(up)), 15]], over: () => (root.House || require('./house.js').House).laptopBack(sh) });
  }],
  Journal: [6, (sh, c, fit, t) => {
    const ROW = r => [[r * 1.12 + .02, [10, -47 + r * 8]], [r * 1.12 + .9, [42, -47 + r * 8]]];
    const UP = [[3.3, [116, 33.5]], [3.4, [112, 33]], [3.85, [264, 40]], [4.02, [257, 38]], [4.72, [257, 38]], [4.86, [262, 37]], [5.36, [158, 50]], [5.52, [163, 49]]];   // to its chin and back, swinging from the shoulder
    const place = t => { if (t <= 3.3 || t >= 5.52) return t > 4 ? [10, -47] : keys(t, [...ROW(0), ...ROW(1), ...ROW(2)]); const h = swing([72, -76], keys(t, UP)); return [h[0] - 15, h[1] + 15]; };
    const think = keys(t, [[0, 0], [3.3, 0], [3.8, 1], [4.8, 1], [5.35, 0], [6, 0]]), row = Math.min(2, Math.floor(t / 1.12)), q = span(t, row * 1.12 + .02, row * 1.12 + .9), inks = t < 3.14 && q > 0 && q < 1, tap = Math.max(0, Math.sin((t - 4.02) * 11)) * (t > 4.02 && t < 4.72 ? 1 : 0), p = place(t), u = place(t - .07);
    const tip = [p[0] + (inks ? Math.sin(t * 27) * .8 : 0) - tap * 4, p[1] + (inks ? Math.sin(t * 34) * 1.8 : 0)], turnP = .45 * think + tap * .25, hand = [tip[0] + 15, tip[1] - 15], pen = P => rotAt(P.map(([x, y, c]) => [x - hand[0] + tip[0], y - hand[1] + tip[1], c]), hand[0], hand[1], turnP);
    rest(sh, c, fit, t, { face: 'Bored', blink: false, look: [lerp(clamp((tip[0] - 26) / 60, -.4, .4), -.55, think), lerp(.95, -.55, think)], pitch: lerp(-.45, .2, think), turn: lerp((tip[0] - 26) / 220, .12, think), sy: 1 + .012 * Math.sin(t * 2.6), lean: lerp(.012, -.02, think), L: [-56, -38], R: hand, S: [[-72, -74], [72, -76]], elbow: [null, [lerp(.6, 1, think), lerp(1, .3, think)]], wrist: [0, clamp((p[1] - u[1]) * -.03, -.5, .5) - tap * .3], hold: () => {
      sh.shape([[-50, -56, 1], [54, -56, 1], [66, -20, 1], [-62, -20, 1]], '#c33d4c'); sh.shape([[-46, -56, 1], [2, -53, 1], [2, -23, 1], [-57, -25, 1]], '#fffdf6', { w: .8 }); sh.shape([[50, -56, 1], [2, -53, 1], [2, -23, 1], [61, -25, 1]], '#fffdf6', { w: .8 });
      [-47, -39, -31].forEach((y, r) => { sh.line([[-40 - r * 3, y], [-24, y + 1], [-9, y]], { w: .6, col: BLUE }); const e = t > 3.14 ? 1 : r < row ? 1 : r === row ? q : 0; if (e > .05) sh.line([[10, y], [10 + 16 * e, y - 1.5], [10 + 32 * e, y]], { w: .7, col: PURPLE }); }); { const g = ease(span(t, 4.3, 4.6)); if (g > 0) sh.fill(heart(-26, -42, 7 * g), ROSE); } }, over: () => { sh.shape(pen([[0, 0, 1], [5, -9, 1], [26, -30, 1], [31, -25, 1], [9, -5, 1]]), YEL, { w: .8 }); const n = pen([[1, -1]])[0]; sh.dot(n[0], n[1], 2); } });
  }],
  Headphones: [3.2, (sh, c, fit, t) => {
    const b = Math.abs(Math.sin(t / .4 * Math.PI / 2 * .5)), s = Math.sin(t / 1.6 * TAU); shadow(sh, 0, 86); notes(sh, t, 118, -150); notes(sh, t + .7, -122, -140, -1);
    cat(sh, c, fit, t, { face: 'Bored', noHat: 1, blink: false, turn: s * .3, look: [s * .9, .5], sy: 1 - .035 * b, lean: s * .05, L: [-107 - s * 2, -114 - b * 6], R: [107 - s * 2, -114 - (1 - b) * 6], S: [[-78, -78], [78, -78]], elbow: [[-1, .8, 16], [1, .8, 16]], over: (R, L, W) => {
      tube(sh, [[-100, -150], [-98, -196], [-56, -222], [0, -230], [56, -222], [98, -196], [100, -150]].map(W), 6, ROSE); [-1, 1].forEach(d => { const p = W([d * 102, -140]); sh.oval(p[0] - d * 6, p[1], 11, 30, DARK); sh.oval(p[0] + d * 5, p[1], 16, 34, ROSE); sh.oval(p[0] + d * 9, p[1], 6, 15, PINK, { w: .6 }); });
    } });
  }],
  'Board game': [4, (sh, c, fit, t) => {
    const h = ease(span(t, .7, 2.1)), done = t > 2.3, back = keys(t, [[0, 0], [.12, -.06], [.55, 1], [2.25, 1], [2.75, -.05], [2.95, 0]]), S1 = [lerp(76, lerp(54, 82, h), clamp(back)), -80], px = 8 + lerp(-10, 50, h) * .98; shadow(sh, 0, 100);
    cat(sh, c, fit, t, { face: 'Bored', blink: false, look: [lerp(-.3, .6, h), .9], pitch: done ? 0 : -.5, turn: done ? .1 : lerp(-.1, .25, h), legs: [], S: [[-62, -66], S1], R: arcTo(S1, [84, -36], [px, -60 - Math.sin(h * Math.PI * 3) ** 2 * 16], back), L: [-74, -36], elbow: [[-1, .3, 9], [1, .7, 14]] });
    put(sh, 6, 14, 1.12, () => DRAW['Board game'](sh, { hop: h }));
  }],
  'Mahjong tiles': [3.6, (sh, c, fit, t) => {
    const up = ease(span(t, .5, 1)), over = ease(span(t, 1.2, 1.9)), down = ease(span(t, 2, 2.3)), win = t > 2.35, x = lerp(50, -2, over), y = lerp(0, -72, up) * (1 - down) - down * 46, on = keys(t, [[.02, 0], [.14, -.06], [.42, 1], [2.36, 1], [2.86, -.05], [3.05, 0]]), S1 = [lerp(78, 62, over * clamp(on)), -76]; shadow(sh, 0, 100);
    cat(sh, c, fit, t, { face: 'Bored', blink: false, look: [lerp(.5, 0, over), .8], pitch: win ? 0 : -.4, turn: lerp(.25, 0, over), legs: [], R: arcTo(S1, [86, -36], [x + 14, y - 26], on), L: [-76, -38], elbow: [[-1, .3, 9], [1, .8, 14]], S: [[-62, -66], S1] });
    [[-92, 2], [-46, 1], [0, 3]].forEach(([q, f]) => tile(sh, q, 12, f, 0, 1.08)); if (win && t < 2.9) [[-34, -78], [44, -80], [4, -104]].forEach(([a, b]) => sh.line([[a, b], [a * 1.3, b - 14]], { col: '#ffc93c', w: 1.8 })); tile(sh, x, y + 12, 0, (1 - down) * up * 9, 1.08); tile(sh, 94, 12, 1, 0, 1.08);
  }],
  'Film camera': [3, (sh, c, fit, t) => {
    const k = act(t, .2, .62, 2.15, 2.65), y = lerp(-62, -128, k), snap = Math.max(0, 1 - Math.abs(t - 1.35) / .1), fl = t > 1.35 && t < 1.75 ? 1 - span(t, 1.35, 1.75) : 0; shadow(sh, 0, 86);
    cat(sh, c, fit, t, { face: 'Bored', blink: false, lean: .02, turn: 0, L: [-56, y + 6], R: [60, y + 6 + snap * 3], S: [[-82, -80], [82, -80]], elbow: [[-1, .9, 16], [1, .9, 16]], over: () => put(sh, 2, y + 30, .86, () => DRAW['Film camera'](sh)) });
    if (fl) { sh.fill(star(22, y - 44, 34 + 46 * fl), '#fff3b0'); sh.fill(star(22, y - 44, 18 + 30 * fl), '#fff'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, r = 84 + 26 * (1 - fl); sh.line([[22 + Math.cos(a) * r, y - 44 + Math.sin(a) * r], [22 + Math.cos(a) * (r + 22), y - 44 + Math.sin(a) * (r + 22)]], { col: '#ffc93c', w: 1.8 }); } }
  }],
  Skateboard: [2.8, (sh, c, fit, t) => {
    const hi = WAVING, j = hi ? 0 : span(t, 1.3, 2.1), h = Math.sin(j * Math.PI) * 62, air = j > 0 && j < 1, b = air ? 0 : Math.abs(Math.sin(t * 14)) * 1.6, tilt = air ? -16 * Math.sin(j * Math.PI * 1.5) : 0, k = hi ? 0 : keys(t, [[.95, 0], [1.24, -.3], [1.5, 1.05], [1.65, 1], [1.9, 1], [2.2, -.15], [2.45, 0]]), w = Math.sin(t * 4.5) * 7, SL = [-74, -80], SR = [74, -80]; shadow(sh, 0, 88 - h * .3);
    [-36, -84, -132].forEach((y, i) => { const q = ((t * 2.4 + i * .37) % 1) * 60; sh.line([[-128 - q, y], [-160 - q - i * 8, y]], { w: 1 }); });
    sh.add(`<g transform="translate(0 ${f1(-h - b)}) rotate(${f1(tilt * .4)})">`); put(sh, 0, 4, 1.12, () => DRAW.Skateboard(sh, { spin: t * 16 }), tilt * .6); sh.add(`<g transform="translate(0 -22)">`);
    cat(sh, c, fit, t, { face: hi ? 'Happy' : 'Bored', blink: false, turn: .45, lean: air ? -.04 : .06 + .03 * Math.sin(t * 4.5), sy: air ? 1.04 : 1 - .06 * (j >= 1 ? 1 - span(t, 2.1, 2.4) : span(t, 1, 1.3) * 1.2), legs: [[-44, 0], [42, 0]], L: arcTo(SL, [-120, -70 + w], [-114, -124], k), R: hi ? [116 + Math.sin(t * 12) * 12, -138] : arcTo(SR, [122, -74 - w], [114, -128], k), S: [SL, SR], elbow: [[-.2, 1, 10], [.2, 1, 10]], sway: -1 }); sh.add('</g></g>');
  }],
  Guitar: [2.4, (sh, c, fit, t) => {
    const s = Math.sin(t / .4 * TAU / 2), b = Math.abs(Math.sin(t / .8 * TAU / 2)); shadow(sh, 0, 86); notes(sh, t, 112, -140);
    cat(sh, c, fit, t, { face: 'Bored', blink: false, look: [s * .15 + .5, .95], pitch: -.3, lean: .04 * Math.sin(t / 1.2 * TAU), sy: 1 - .03 * b, turn: .1, L: [-88, -88 + b * 4], R: [46 + s * 4, -48 + s * 14], S: [[-66, -72], [80, -78]], bend: [-6, -12], wrist: [0, -Math.cos(t / .4 * TAU / 2) * .3], hold: () => put(sh, 58, -30, 1.02, () => DRAW.Guitar(sh), -66) });
  }],
  Robot: [4, (sh, c, fit, t) => {
    const w = Math.sin(t / 4 * TAU), x = 132 + w * 24, hop = Math.max(0, Math.sin(t / 2 * TAU)) ** 6 * 10; aside(sh, -38, .86, () => { shadow(sh, -58, 84); shadow(sh, x, 40);
      sh.add(`<g transform="translate(-58 ${f1(-hop)})">`); beside(sh, c, fit, t, { look: [1, .7], R: [118, -50 - Math.abs(Math.sin(t * 5)) * 11], wrist: [0, .25 - Math.abs(Math.sin(t * 5)) * .5] }); sh.add('</g>'); put(sh, x, 0, .92, () => DRAW.Robot(sh, { t: t + .1 }), Math.sin(t * 8) * 3); });
  }],
  'Yo-yo': [1.6, (sh, c, fit, t) => {
    const k = Math.abs(Math.sin(t / 1.6 * TAU)), y = lerp(-92, -24, k), X = 126; aside(sh, -24, .92, () => { shadow(sh, -48, 84);
      sh.add('<g transform="translate(-48 0)">'); beside(sh, c, fit, t, { look: [1, lerp(-.1, .9, k)], R: [146, -98 - (1 - k) * 9], wrist: [0, .3 * k] }); sh.add('</g>');
      sh.line([[102, -98 - (1 - k) * 9], [X, -92 - (1 - k) * 9], [X, y]], { w: .7 }); put(sh, X, y, .5, () => { sh.add(`<g transform="rotate(${f1(t * 620)})">`); sh.oval(0, 0, 42, 43, ROSE); sh.oval(0, 0, 28, 29, YEL, { w: .8 }); sh.fill(star(0, 1, 19), CREAM); sh.add('</g>'); }); });
  }],
  'Record player': [3.2, (sh, c, fit, t) => {
    const s = Math.sin(t / 1.6 * TAU), b = Math.abs(Math.sin(t / .8 * TAU / 2)); aside(sh, -16, .84, () => { shadow(sh, -44, 84); notes(sh, t, 176, -104);
      sh.add(`<g transform="translate(${f1(-44 + s * 7)} ${f1(-b * 9)})">`); cat(sh, c, fit, t, { face: 'Bored', blink: false, look: [.95, .7], turn: .5 + s * .1, lean: s * .08, sy: 1 - .03 * (1 - b), L: [-116, -88 - s * 26], R: [108, -90 + s * 24], S: [[-74, -80], [74, -80]], elbow: [[-.3, 1, 13], [.3, 1, 13]], wrist: [Math.cos(t / 1.6 * TAU) * .35, Math.cos(t / 1.6 * TAU) * .35], sway: s }); sh.add('</g>'); put(sh, 158, 0, .96, () => DRAW['Record player'](sh, { t: t + .1 })); });
  }],
  'Building blocks': [5, (sh, c, fit, t) => {
    const n = [span(t, .2, .8), span(t, 1, 1.6), span(t, 1.8, 2.4)].map(ease), hit = ease(span(t, 3.3, 3.55)), fall = span(t, 3.45, 4.1), eyes = t > 2.6; aside(sh, -28, .86, () => { shadow(sh, -16, 84);
      const i = n[0] < 1 ? 0 : n[1] < 1 ? 1 : 2, going = t < 2.4 && n[i] > 0 && n[i] < 1, from = [62, -8], spot = q => [138, -q * 43], P = q => { const k = n[q], e = spot(q); return [lerp(from[0], e[0], k), lerp(from[1], e[1], k) - Math.sin(k * Math.PI) * 40]; };
      const top = q => { const p = P(q); return [p[0] - 14, p[1] - 38]; }, home = [60, -44], ready = [92, -62], mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], back = q => ease(span(t, q * .8 + .82, q * .8 + 1));
      const at = t < .2 ? mix(home, top(0), ease(span(t, .02, .2))) : t < 2.42 ? (going || n[i] === 1 && t < i * .8 + .82 ? top(i) : mix(top(Math.max(0, i - 1)), top(i), back(Math.max(0, i - 1)))) : t < 2.9 ? mix(top(2), ready, ease(span(t, 2.46, 2.9))) : keys(t, [[2.95, ready], [3.25, [82, -98]], [3.52, [150, -90]], [3.7, [146, -76]], [3.9, [143, -74]], [4.4, [84, -34]], [4.6, home], [5, home]]);
      const one = q => { const p = P(q); if (fall > 0) { const f = fall * fall, v = 26 + q * 26; block(sh, p[0] + v * fall, q ? Math.min(0, p[1] - Math.sin(fall * Math.PI) * 16 + f * 43 * q) : 0, [ROSE, BLUE, YEL][q], ['heart', 'fish', 'star'][q], q * 90 * Math.min(1, fall * 1.3)); } else block(sh, p[0], p[1], [ROSE, BLUE, YEL][q], ['heart', 'fish', 'star'][q], going && q === i ? 8 : [0, -2, 3][q]); }, blocks = () => [0, 1, 2].forEach(q => { if (n[q] > 0) one(q); });
      sh.add('<g transform="translate(-16 0)">'); beside(sh, c, fit, t, { look: [1, eyes ? .2 : .6], lean: .04 * ease(span(t, 3.25, 3.5)) * (1 - ease(span(t, 3.9, 4.4))), sx: 1, pin: 1, R: [at[0] + 16, at[1]], wrist: [0, going ? .5 : hit * (1 - span(t, 3.6, 4)) * -.3], carry: () => { sh.add('<g transform="translate(16 0)">'); blocks(); sh.add('</g>'); } }); sh.add('</g>'); });
  }],
  'Claw machine': [5, (sh, c, fit, t) => {
    const mv = Math.sin(span(t, 0, 1.6) * TAU) * 20 * (1 - span(t, 1.4, 1.6)) + 6, d = ease(span(t, 1.7, 2.3)) * (1 - ease(span(t, 2.6, 3.3))), got = t > 2.45 && t < 4.6, st = t < 1.6 ? Math.cos(span(t, 0, 1.6) * TAU) : 0; aside(sh, -14, .8, () => { shadow(sh, -56, 84); shadow(sh, 136, 60);
      put(sh, 136, 0, 1.42, () => DRAW['Claw machine'](sh, { x: mv, drop: d, grab: got, stick: st })); sh.add('<g transform="translate(-56 0)">'); beside(sh, c, fit, t, { look: [1, -.2 + d * .5], lean: .03, R: [150 + st * 8, -74], wrist: [0, st * .15] }); sh.add('</g>'); });
  }],
};
root.Toys = { draw: (sh, n, o) => DRAW[n](sh, o), LAP, play(sh, n, c, fit, t, chair, wave) { const [len, f] = PLAY[n]; CHAIR = !!chair; WAVING = !!wave; f(sh, c, fit === 'Auto' || !fit ? 'None' : fit, ((t % len) + len) % len); }, NAMES: Object.keys(DRAW), RARE, SIZE, TALL, SECONDS: Object.fromEntries(Object.entries(PLAY).map(([n, p]) => [n, p[0]])), put, rr };
})(typeof module !== 'undefined' ? module.exports : window);
