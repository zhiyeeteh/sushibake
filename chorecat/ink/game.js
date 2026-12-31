// Drawings only the game needs: fighting poses, chore monsters, the pack, coins and the room.
// Game.draw(spec) returns SVG markup. The iPhone app calls it for every picture it shows.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker;
const House = root.House || require('./house.js').House;
const Toys = root.Toys || require('./toys.js').Toys;
const Food = root.Food || require('./food.js').Food;
const Town = root.Town || require('./town.js').Town, Life = root.Life || require('./life.js').Life, Shops = root.Shops || require('./shops.js').Shops;
const { TAU, lerp, clamp, ease, span, rotAt, Sheet, f1, poly, sword } = Ink.kit, { drawCat, shadow, puff, star, heart, group, B, INK } = M.kit;
const sheet = (t, still) => new Sheet(B.pen, INK, still ? 1 : 1 + Math.floor(t * 6) % 3);
const painted = {};
// A cat is a name, a mix of colours, or either of those with accessories: { name, extras } or { fur, pattern, ..., extras }.
const who = c => typeof c === 'string' ? c : painted[JSON.stringify(c)] || (painted[JSON.stringify(c)] = { ...(c.name ? M.CATS[c.name] || M.CATS.Marmalade : M.paint(c)), id: c.name, extras: c.extras });

// Somebody who lives on the street, as a cat to draw.
const local = (n, me) => who(Town.resident(n, me));
Life.friends(n => { const f = Town.FOLK.find(f => 'Little ' + Town.called(f.cat) === n); return f && local(f.cat); });
// A photo as the app sends it: { cat, fit } is yours, { friend, wore } the other one.
const snap = p => p && { a: [who(p.cat), p.fit || 'None'], b: [local(p.friend, p.me), p.wore || 'None'], i: Town.FOLK.findIndex(f => f.cat === p.friend) };
// A present: a box with a lid that comes off.
function gift(sh, part) {
  if (part !== 'lid') { sh.shape([[-62, -78, 1], [62, -78, 1], [58, 0, 1], [-58, 0, 1]], '#8fd6bd'); sh.shape([[-11, -78, 1], [11, -78, 1], [10, 0, 1], [-10, 0, 1]], '#ef5160', { w: .9 }); [[-38, -50], [36, -28], [-34, -18], [38, -58]].forEach(([x, y]) => sh.fill(heart(x, y, 8), '#ffffff')); }
  if (part === 'body') return;
  sh.shape([[-70, -102, 1], [70, -102, 1], [68, -76, 1], [-68, -76, 1]], '#6fc4a8'); sh.shape([[-12, -102, 1], [12, -102, 1], [12, -76, 1], [-12, -76, 1]], '#ef5160', { w: .9 });
  [-1, 1].forEach(d => { sh.shape([[0, -104], [d * 18, -134], [d * 46, -138], [d * 48, -114], [d * 24, -102]], '#ef5160'); sh.line([[d * 8, -108], [d * 30, -124]], { w: .8 }); }); sh.oval(0, -106, 11, 10, '#f07a86');
}

// ---------- the hero ----------
// k runs 0 to 1 through the pose. Feet are at 0,0; the app moves the whole picture.
// The sword arm starts at the edge of the body and stays outside it. The blade turns a little further than the arm, from the wrist.
const { EDGE } = M.kit, grip = (a, r = 56) => [EDGE[0] + Math.cos(a) * r, EDGE[1] + Math.sin(a) * r];
const GUARD = [-.35, -1.15];   // the arm and the blade while it waits
function hero(sh, cat, fit, pose, k, t, dir) {
  const at = (arm, blade, o, r) => { const R = grip(arm, r), L = o.L || [-70, -36], from = o.L ? [-72, -74] : [-57, -64]; drawCat(sh, cat, fit, t, { blink: false, turn: .7, far: 1, R, L, S: [from, EDGE], elbow: [[-1, .4, 11], [-.6, 1, 12]], carry: q => sword(sh, B, q[0], q[1], blade), ...o }); };
  if (pose === 'slash') {
    const [a0, a1, b0, b1] = dir === 'up' ? [.5, -.95, .5, -1.45] : [-.9, .5, -1.6, .5], q = ease(clamp(k * 1.6)), back = ease(span(k, .7, 1)), fade = 1 - span(k, .4, .85);
    const arm = lerp(lerp(a0, a1, q), GUARD[0], back), blade = lerp(lerp(b0, b1, ease(clamp(k * 1.6 - .06))), GUARD[1], back), c = EDGE, out = [], inn = [];
    for (let i = 0; i <= 16; i++) { const w = lerp(lerp(b0, b1, span(k, .25, .9)), b1, i / 16), r2 = 172 - 58 * Math.sin(i / 16 * Math.PI * .8 + .2); out.push([c[0] + Math.cos(w) * 174, c[1] + Math.sin(w) * 174]); inn.unshift([c[0] + Math.cos(w) * r2, c[1] + Math.sin(w) * r2]); }
    if (k > .05 && fade > 0) sh.add(`<path d="${poly(out.concat(inn))}" fill="#ffe27a" opacity="${f1(fade * .9)}"/>`);
    at(arm, blade, { face: 'Yell', lean: lerp(lerp(-.08, .16, q), .05, back), sy: lerp(lerp(1.04, .95, q), 1, back), legs: [[-46, 0], [48, 0]], L: [-112, -84], sway: -1 }, 60);
  } else if (pose === 'jump') {
    const d = ease(span(k, .35, .65)); at(lerp(-.85, .05, d), lerp(-1.35, -.2, d), { face: 'Fierce', sy: 1.06, legs: [[-40, 6], [34, 0]], L: [-116, -122], sway: -1, pitch: lerp(.5, -.5, d) });
  } else if (pose === 'roll') {
    group(sh, `rotate(${f1(ease(k) * 360)} 0 -100)`, () => drawCat(sh, cat, fit, t, { sy: .88, sx: 1.02, face: 'Strain', blink: false, legs: [[-20, -14], [20, -14]], L: [-26, -44], R: [34, -44], tail: [[-80, -42], [-104, -30], [-116, -62], [-108, -96]], sway: 0, hold: null }));
  } else if (pose === 'hurt') {
    at(.7, .6, { face: 'Shocked', lean: -.16 * (1 - k), sy: .94, turn: -.2, far: 0, L: [-110, -92] });
  } else if (pose === 'win') {
    const b = Math.abs(Math.sin(t * 7)); group(sh, `translate(0 ${f1(-b * 16)})`, () => at(-.9, -1.4, { face: 'Happy', turn: 0, far: 0, sy: 1 + .04 * b, L: [-112, -134] }, 62));
  } else {   // on guard
    at(GUARD[0] + .06 * Math.sin(t * 5), GUARD[1] + .06 * Math.sin(t * 5), { face: 'Fierce', lean: .05, sy: 1 + .02 * Math.sin(t * 5), look: [.8, 0] });
  }
}

// ---------- monsters: plain household things. No faces and no feet; they are only things that need doing. ----------
const MONSTERS = {
  Sock(sh, mood, t) {
    const P = [[-32, -186], [30, -186], [31, -110], [36, -70], [76, -52], [94, -26], [76, -6], [14, -3], [-26, -12], [-37, -56], [-33, -112]]; sh.fill(P, '#f7a6c2');
    sh.inside(P, () => { sh.fill([[-50, -200, 1], [50, -200, 1], [50, -160, 1], [-50, -160, 1]], '#ea5f8e'); sh.line([[-40, -160], [40, -160]], { w: .9 }); sh.fill([[62, -70], [110, -60], [110, 6], [66, 4], [56, -28]], '#ea5f8e'); sh.fill([[-60, -50], [-24, -44], [-10, -20], [-14, 6], [-60, 10]], '#ea5f8e'); }); sh.line(P, { closed: true });
  },
  Plate(sh, mood, t) {
    [[0, -12, 92], [3, -28, 86], [-3, -44, 90]].forEach(([x, y, r], i) => { sh.shape([[x - r, y - 10], [x - r * .62, y + 6], [x, y + 9], [x + r * .62, y + 6], [x + r, y - 10], [x + r * .6, y - 16], [x, y - 18], [x - r * .6, y - 16]], i % 2 ? '#bfe6f7' : '#ffffff'); });
    sh.oval(-3, -56, 90, 17, '#ffffff'); sh.oval(-3, -56, 64, 11, '#e4eef7', { w: .7 }); sh.shape([[-48, -58], [-22, -66], [14, -64], [40, -58], [24, -51], [-6, -48], [-36, -51]], '#e2543a', { w: .8 }); sh.fill([[-30, -58], [-10, -62], [6, -60], [-8, -56]], '#f07a5e'); sh.oval(26, -62, 13, 7, '#fffdf8', { w: .7 }); sh.blob(27, -63, 6, 4, '#ffc93c');
    sh.shape([[-86, -48], [-88, -30], [-80, -22], [-74, -32], [-74, -46]], '#e2543a', { w: .7 }); sh.line([[-14, -62], [-62, -128]], { w: 3 }); sh.line([[-14, -62], [-62, -128]], { w: 1.5, col: '#c9d2d8' }); sh.shape([[-60, -124], [-74, -132], [-80, -150], [-70, -160], [-56, -150], [-54, -134]], '#c9d2d8', { w: .9 });
    sh.shape([[44, -62, 1], [40, -112, 1], [88, -112, 1], [82, -62, 1], [64, -58]], '#ffd84a'); sh.oval(64, -112, 24, 6, '#8a5734', { w: .8 }); sh.line([[87, -100], [104, -98], [102, -78], [85, -76]], { w: 1.8 });
  },
  Dust(sh, mood, t) { House.dust(sh, 0, 0, 96, Math.floor(t * 4)); },
  Bag(sh, mood, t) {
    sh.shape([[-20, -160, 1], [-44, -192], [-20, -186], [0, -202], [18, -186], [44, -194], [20, -160, 1]], '#4b4a57');
    sh.shape([[-20, -160, 1], [20, -160, 1], [54, -128], [82, -70], [70, -18], [30, -8], [-34, -8], [-74, -20], [-82, -72], [-52, -130]], '#4b4a57'); sh.shape([[-26, -168, 1], [26, -168, 1], [24, -155, 1], [-24, -155, 1]], '#ef5160', { w: .8 });
    sh.line([[-56, -96], [-62, -66], [-54, -40]], { col: '#7d7b8c', w: 1.2 }); sh.line([[-40, -120], [-48, -110]], { col: '#7d7b8c', w: 1.2 });
    sh.shape([[58, -124], [92, -136], [104, -120], [96, -98], [90, -112], [74, -106], [66, -90], [60, -106]], '#ffd84a', { w: .8 });
  },
  Letter(sh, mood, t) {
    sh.shape([[-88, -150, 1], [88, -150, 1], [87, -2, 1], [-87, -2, 1]], '#fff3d6'); sh.shape([[-88, -150, 1], [88, -150, 1], [6, -92, 1], [-6, -92, 1]], '#ffe3a6', { w: .9 });
    sh.shape([[50, -52, 1], [76, -52, 1], [76, -24, 1], [50, -24, 1]], '#5a8dee', { w: .7 }); [-46, -35, -26].forEach((y, i) => sh.line([[-72, y], [-30 - i * 8, y]], { col: '#c9a86a', w: .8 }));
  },
  Bill(sh, mood, t) {
    sh.shape([[-62, -192, 1], [58, -198, 1], [70, -8, 1], [50, -20, 1], [32, -4, 1], [12, -18, 1], [-8, -2, 1], [-28, -16, 1], [-52, 0, 1]], '#fffdf8');
    sh.shape([[-62, -192, 1], [58, -198, 1], [60, -160, 1], [-60, -154, 1]], '#5a8dee', { w: .9 }); [[-134, 22], [-112, 34], [-90, 14]].forEach(([y, x]) => sh.line([[-42, y], [x, y - 3]], { col: '#8f8ca0', w: 1.5 }));
    sh.line([[-38, -44], [2, -46]], { w: 2.4 }); sh.oval(48, -64, 40, 38, '#ef5160'); sh.oval(48, -64, 28, 27, '#ef5160', { w: .8, col: '#ffffff' }); sh.line([[48, -82], [48, -60]], { col: '#ffffff', w: 3 }); sh.dot(48, -49, 4.5, '#ffffff');
  },
  Calendar(sh, mood, t) {
    sh.shape([[-82, -176, 1], [82, -176, 1], [84, -4, 1], [-84, -4, 1]], '#fffdf8'); sh.shape([[-82, -176, 1], [82, -176, 1], [83, -132, 1], [-83, -132, 1]], '#6f5cc0'); [-44, 44].forEach(x => { sh.line([[x, -194], [x, -156]], { w: 3.4 }); sh.line([[x, -192], [x, -158]], { w: 1.4, col: '#c9d2d8' }); });
    const c = [0, -68], ring = (r, a, b) => Array.from({ length: 13 }, (_, i) => [c[0] + Math.cos(lerp(a, b, i / 12)) * r, c[1] + Math.sin(lerp(a, b, i / 12)) * r]);
    [0, Math.PI].forEach(o => { const a = .35 + o, b = 2.65 + o, e = [c[0] + Math.cos(b) * 38, c[1] + Math.sin(b) * 38], q = b + Math.PI / 2; sh.line(ring(38, a, b), { w: 5 }); sh.line(ring(38, a, b), { w: 2.8, col: '#ef5160' }); sh.shape([[e[0] + Math.cos(q) * 24, e[1] + Math.sin(q) * 24, 1], [e[0] + Math.cos(b) * 19, e[1] + Math.sin(b) * 19, 1], [e[0] - Math.cos(b) * 19, e[1] - Math.sin(b) * 19, 1]], '#ef5160', { w: .9 }); });
  },
  Mail(sh, mood, t) {
    [[10, -52, .1, '#8fb7e8'], [-8, -34, -.07, '#ffffff']].forEach(([x, y, a, c]) => sh.shape(rotAt([[-84, -58, 1], [84, -58, 1], [84, 52, 1], [-84, 52, 1]], x, y - 24, a), c));
    sh.shape([[-90, -116, 1], [88, -116, 1], [89, -2, 1], [-89, -2, 1]], '#bfe6f7'); sh.line([[-88, -4], [-22, -58]], { w: .9 }); sh.line([[88, -4], [22, -58]], { w: .9 }); sh.shape([[-90, -116, 1], [88, -116, 1], [5, -48, 1], [-5, -48, 1]], '#d9f0fa', { w: 1 });
    sh.oval(0, -74, 33, 32, '#ffd84a'); sh.oval(-1, -74, 9, 9, '#ffd84a', { w: 1.3 }); sh.line([[9, -84], [9, -70], [15, -64], [21, -72], [18, -88], [4, -96], [-12, -92], [-21, -76], [-15, -59], [0, -52], [12, -55]], { w: 1.3 });
  },
  Phone(sh, mood, t) {
    sh.shape([[-46, -112, 1], [46, -112, 1], [66, -84], [88, -10, 1], [-88, -10, 1], [-66, -84]], '#ef5160'); [-58, 58].forEach(x => sh.shape([[x - 14, -12, 1], [x + 14, -12, 1], [x + 11, 0, 1], [x - 11, 0, 1]], '#4b4a57', { w: .8 }));
    [-24, 24].forEach(x => sh.shape([[x - 9, -136, 1], [x + 9, -136, 1], [x + 11, -108, 1], [x - 11, -108, 1]], '#c93d4c', { w: .9 })); sh.shape([[-96, -118], [-102, -150], [-78, -172], [0, -184], [78, -172], [102, -150], [96, -118], [58, -116], [52, -142], [0, -150], [-52, -142], [-58, -116]], '#ef5160');
    sh.oval(0, -60, 41, 39, '#fff6e6'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; sh.dot(Math.cos(a) * 27, -60 + Math.sin(a) * 26, 5, '#4b4a57'); } sh.oval(0, -60, 11, 11, '#ffd84a', { w: .8 }); sh.line([[-78, -152], [-60, -162], [-34, -168]], { col: '#ffb0b8', w: 1.8 });
  },
  Clock(sh, mood, t) {
    [-1, 1].forEach(d => { sh.shape([[d * 40, -34, 1], [d * 62, -44, 1], [d * 72, 0, 1], [d * 56, 0, 1]], '#c98b52'); sh.shape([[d * 18, -168], [d * 32, -192], [d * 62, -188], [d * 78, -160], [d * 68, -138]], '#ffd84a'); }); sh.line([[0, -168], [0, -196]], { w: 3 }); sh.oval(0, -196, 12, 8, '#ef5160', { w: .9 });
    sh.oval(0, -88, 80, 80, '#4fb3a5'); sh.oval(0, -88, 60, 60, '#fffdf8', { w: .9 }); for (let i = 0; i < 12; i += 3) { const a = i / 12 * TAU; sh.dot(Math.cos(a) * 48, -88 + Math.sin(a) * 48, 4.4, '#4b4a57'); } sh.line([[0, -88], [0, -126]], { w: 2.8 }); sh.line([[0, -88], [27, -74]], { w: 2.8 }); sh.dot(0, -88, 6.5, '#ef5160');
  },
  Groceries(sh, mood, t) {
    sh.shape([[-58, -112, 1], [-76, -190], [-62, -206], [-44, -196], [-26, -112, 1]], '#e0a458'); [[-64, -184], [-57, -160], [-50, -136]].forEach(([x, y]) => sh.line([[x - 6, y + 5], [x + 12, y - 6]], { col: '#a9693c', w: 1.1 }));
    [[16, -196, -.3], [34, -204, .1], [52, -194, .45]].forEach(([x, y, a]) => sh.shape(rotAt([[0, 34], [-14, 6], [0, -20], [14, 6]], x, y + 18, a), '#4f9d62', { w: .9 })); sh.shape([[8, -108, 1], [16, -168], [36, -176], [54, -166], [60, -108, 1]], '#f58a3c'); sh.line([[22, -146], [36, -144]], { w: .9 }); sh.line([[56, -132], [42, -130]], { w: .9 }); sh.oval(-8, -128, 25, 25, '#ef5160'); sh.line([[-8, -150], [-3, -164]], { w: 1.4 });
    sh.shape([[-76, -122, 1], [-56, -114, 1], [-38, -122, 1], [-19, -114, 1], [0, -122, 1], [19, -114, 1], [38, -122, 1], [57, -114, 1], [76, -122, 1], [70, -2, 1], [-70, -2, 1]], '#d9a86c'); sh.line([[-52, -98], [-48, -18]], { col: '#b98549', w: 1.1 }); sh.shape(heart(12, -56, 22), '#fff6e6', { w: .8 });
  },
  Pan(sh, mood, t) {
    group(sh, 'rotate(-12 0 -70)', () => { sh.shape([[52, -84, 1], [118, -92], [128, -80], [118, -68], [52, -70, 1]], '#8a5734'); sh.dot(114, -80, 4, '#fff6e6'); sh.oval(-20, -72, 84, 76, '#5b6070'); sh.oval(-20, -74, 68, 60, '#3f4350', { w: .8 });
      sh.shape([[-66, -80], [-56, -108], [-26, -112], [-6, -122], [20, -104], [22, -76], [34, -56], [10, -36], [-18, -44], [-46, -32], [-64, -52]], '#fffdf8', { w: .9 }); sh.oval(-20, -78, 22, 20, '#ffc93c', { w: .9 }); sh.line([[-32, -84], [-24, -91]], { col: '#fff3b0', w: 2 }); });
  },
  'Watering can'(sh, mood, t) {
    [[-104, -86], [-114, -62], [-96, -58]].forEach(([x, y]) => sh.shape([[x, y - 12, 1], [x + 7, y + 3], [x, y + 9], [x - 7, y + 3]], '#8fd0ea', { w: .7 }));
    sh.line([[48, -112], [92, -118], [104, -72], [62, -34]], { w: 6.5 }); sh.line([[48, -112], [92, -118], [104, -72], [62, -34]], { w: 4, col: '#3f8f7f' }); sh.shape([[-44, -34, 1], [-84, -104, 1], [-68, -112, 1], [-38, -76, 1]], '#4fb3a5'); sh.shape([[-100, -98, 1], [-62, -124, 1], [-56, -112, 1], [-92, -88, 1]], '#ffd84a', { w: .9 });
    sh.line([[-28, -118], [-20, -160], [22, -160], [34, -118]], { w: 6 }); sh.line([[-28, -118], [-20, -160], [22, -160], [34, -118]], { w: 3.6, col: '#3f8f7f' }); sh.shape([[-46, -118, 1], [50, -118, 1], [66, -4, 1], [-60, -4, 1]], '#4fb3a5'); sh.oval(2, -118, 48, 11, '#2f6d61', { w: .9 }); [0, 1, 2, 3, 4].forEach(i => { const a = i / 5 * TAU - .3; sh.oval(4 + Math.cos(a) * 15, -58 + Math.sin(a) * 15, 10, 10, '#ffffff', { w: .6 }); }); sh.dot(4, -58, 9, '#ffd84a');
  },
  Toolbox(sh, mood, t) {
    sh.shape([[-62, -96, 1], [-68, -160, 1], [-92, -164], [-90, -190], [-40, -194], [-26, -176], [-44, -166, 1], [-40, -96, 1]], '#c9d2d8'); sh.shape([[32, -96, 1], [36, -150], [22, -166], [26, -192], [38, -194, 1], [40, -174, 1], [54, -174, 1], [58, -194, 1], [70, -188], [72, -164], [58, -150], [58, -96, 1]], '#8fb7e8');
    sh.line([[-34, -100], [-30, -140], [30, -140], [34, -100]], { w: 7 }); sh.line([[-34, -100], [-30, -140], [30, -140], [34, -100]], { w: 4.4, col: '#4b4a57' }); sh.shape([[-86, -104, 1], [86, -104, 1], [92, -62, 1], [-92, -62, 1]], '#e2543a'); sh.shape([[-90, -62, 1], [90, -62, 1], [86, -2, 1], [-86, -2, 1]], '#ef5160'); [-50, 50].forEach(x => sh.shape([[x - 13, -74, 1], [x + 13, -74, 1], [x + 12, -44, 1], [x - 12, -44, 1]], '#ffd84a', { w: .9 }));
  },
  Books(sh, mood, t) {
    [[4, -24, 88, 24, '#5a8dee'], [-6, -72, 78, 24, '#ffd84a'], [6, -118, 82, 22, '#ef5160']].forEach(([x, y, w, h, c], i) => { const d = i % 2 ? -1 : 1; sh.shape([[x - w, y - h, 1], [x + w, y - h, 1], [x + w, y + h, 1], [x - w, y + h, 1]], c); sh.shape([[x + d * (w - 30), y - h + 10, 1], [x + d * w, y - h + 10, 1], [x + d * w, y + h - 10, 1], [x + d * (w - 30), y + h - 10, 1]], '#fffdf8', { w: .8 }); sh.line([[x - d * (w - 18), y - h + 3], [x - d * (w - 18), y + h - 3]], { w: 1.1 }); });
    sh.shape(rotAt([[-66, -9, 1], [44, -9, 1], [44, 9, 1], [-66, 9, 1]], 2, -160, -.16), '#8fd6bd'); sh.shape(rotAt([[44, -9, 1], [68, 0, 1], [44, 9, 1]], 2, -160, -.16), '#ffe3a6', { w: .9 }); sh.shape(rotAt([[-82, -9, 1], [-66, -9, 1], [-66, 9, 1], [-82, 9, 1]], 2, -160, -.16), '#f7a6c2', { w: .9 });
  },
  Note(sh, mood, t) {
    sh.shape([[-80, -168, 1], [82, -172, 1], [86, -46, 1], [44, -4, 1], [-78, -2, 1]], '#ffd84a'); sh.shape([[86, -46, 1], [46, -50], [44, -4, 1]], '#f0b92c', { w: 1 }); [[-116, 44], [-86, 50], [-56, 8]].forEach(([y, x]) => sh.line([[-52, y], [x, y - 2]], { w: 2.2 }));
    sh.line([[0, -160], [-3, -140]], { w: 2.4 }); sh.oval(3, -174, 19, 17, '#ef5160'); sh.blob(-3, -180, 5, 4, '#ffb0b8');
  },
  Kettlebell(sh, mood, t) {
    const H = [[-34, -110, 1], [-46, -160], [-30, -188], [0, -194], [30, -188], [46, -160], [34, -110, 1], [20, -112, 1], [27, -156], [16, -172], [0, -175], [-16, -172], [-27, -156], [-20, -112, 1]];
    sh.shape(H, '#5d80b8'); sh.shape([[-44, -6, 1], [-78, -44], [-74, -92], [-40, -124], [0, -130], [40, -124], [74, -92], [78, -44], [44, -6, 1]], '#5d80b8'); sh.line([[-58, -84], [-46, -102], [-30, -112]], { col: '#a9c4ea', w: 1.6 }); sh.shape([[-30, -26, 1], [30, -26, 1], [28, -10, 1], [-28, -10, 1]], '#ffd84a', { w: .7 });
  },
};
const TOP = { Sock: -184, Plate: -70, Dust: -118, Bag: -196, Letter: -148, Kettlebell: -190, Bill: -194, Calendar: -178, Mail: -124, Phone: -178, Clock: -200, Groceries: -196, Pan: -146, 'Watering can': -158, Toolbox: -138, Books: -168, Note: -184 };
function monster(sh, kind, mood, t, boss) {
  const mad = mood === 'attack', y = TOP[kind], turn = mad ? 5 * Math.sin(t * 40) : mood === 'dizzy' ? 9 * Math.sin(t * 6) : mood === 'idle' ? 2.5 * Math.sin(t * 7) : 0;
  group(sh, `rotate(${f1(turn)})`, () => { MONSTERS[kind](sh, mood, t); if (boss) { sh.shape([[-36, y, 1], [-42, y - 38, 1], [-19, y - 20, 1], [0, y - 48, 1], [19, y - 20, 1], [42, y - 38, 1], [36, y, 1]], '#ffd84a'); [-20, 0, 20].forEach((x, i) => sh.dot(x, y - 9, 4, i % 2 ? '#5a8dee' : '#ef5160')); } });
  if (mood === 'dizzy') for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; sh.shape(star(Math.cos(a) * 74, y - (boss ? 34 : 14) + Math.sin(a) * 14, 12), '#ffd84a', { w: .6 }); }
  if (mad) [-1, 1].forEach(d => [[0, 0], [16, 26]].forEach(([a, b]) => sh.line([[d * (98 + a * .4), y + 40 + b], [d * (114 + a * .4), y + 32 + b]], { w: 1.1 })));
}

// ---------- the packet and the blind box ----------
// Both are drawn on the same 240 x 340 card, in parts, so the app can tear one part off another.
//   back   the far inside wall, behind the prize cards      strip  what the finger tears away
//   body   the front, in front of the prize cards           lid    (box only) lifts off once the strip is gone
const PACK = { Purple: ['#6f5cc0', '#8b79d8', '#ffd84a', 'Marmalade', '#4a3b8c'], Green: ['#3f9d73', '#5fb88e', '#ffb6d0', 'Galaxy', '#256b4c'], Red: ['#e2543a', '#f07a5e', '#a9d9f6', 'Tuxedo', '#9c3322'] };
// Both have a clear window. The app puts loose shapes behind it that slide about; 'glass' is what goes in front of them.
const WINDOW = { packet: [30, 192, 210, 300], box: [30, 212, 180, 316] }, hole = ([x0, y0, x1, y1]) => Toys.rr(x0, y0, x1, y1, 16);
const pane = (sh, w, deep) => { sh.fill(hole(w), deep); sh.inside(hole(w), () => sh.fill([[w[0], w[1], 1], [w[2], w[1], 1], [w[2], w[1] + 9, 1], [w[0], w[1] + 9, 1]], '#00000033')); };
function glass(sh, wrap, colour) {
  const w = WINDOW[wrap], [x0, y0, x1, y1] = w; sh.inside(hole(w), () => [[.1, 20], [.24, 8]].forEach(([k, d]) => { const x = lerp(x0, x1, k); sh.fill([[x + 26, y0, 1], [x + 26 + d, y0, 1], [x - 30 + d, y1, 1], [x - 30, y1, 1]], '#ffffff40'); })); sh.line(hole(w), { closed: true, w: 1.5 });
  if (wrap === 'packet') { const c = M.CATS[PACK[colour][3]], col = c.paws || c.base; [82, 154].forEach(x => { sh.shape([[x - 15, y0 + 3], [x - 14, y0 - 11], [x, y0 - 16], [x + 14, y0 - 11], [x + 15, y0 + 3], [x, y0 + 9]], col); [-5, 5].forEach(d => sh.line([[x + d, y0 + 7], [x + d, y0 - 1]], { w: .7 })); }); }
}
const LOOSE = [['star', 48, .3], ['yarn', 78, 0], ['fish', 110, -.4], ['heart', 138, .2], ['gem', 164, .5], ['coin', 190, 0], ['marble', 62, 0, 1], ['star', 94, .6, 1], ['yarn', 150, 0, 1], ['heart', 124, -.3, 1]];
const TEAR = 52, rip = [2, -3, 1, 4, -2, 3, -4, 0, 3, -1, 4, -3, 1, -2, 4, -4, 2, 0, -3, 3, -1], jag = y => rip.map((r, i) => [8 + i * 11.2, y + r, 1]);
const boxy = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]];
function packet(sh, part, [c, light, burst, cat, deep], colour) {
  const crimp = (P, y0, y1) => sh.inside(P, () => { for (let x = 14; x < 240; x += 13) sh.line([[x, y0], [x, y1]], { col: light, w: 1.1 }); });
  if (part === 'strip') { const P = [[8, 10, 1], [232, 10, 1], ...jag(TEAR).reverse()]; sh.fill(P, c); crimp(P, 4, 28); sh.fill([[8, 38, 1], [232, 38, 1], [232, 41, 1], [8, 41, 1]], light); sh.line(P, { closed: true }); sh.line([[10, 30], [230, 30]], { w: .8 }); return; }
  if (part === 'curl') { const P = [[8, 10, 1], [232, 10, 1], ...jag(TEAR).reverse()]; sh.fill(P, '#e9e6f2'); sh.line(P, { closed: true }); sh.line([[10, 30], [230, 30]], { w: .7, col: '#b9b4cc' }); return; }   // the silver side
  if (part === 'back') { const P = [[10, TEAR - 6, 1], [60, TEAR - 13], [180, TEAR - 13], [230, TEAR - 6, 1], [230, 110, 1], [10, 110, 1]]; sh.shape(P, deep); sh.line([[20, TEAR - 2], [120, TEAR - 7], [220, TEAR - 2]], { col: '#ffffff44', w: 1.2 }); return; }
  const P = [...jag(TEAR), [232, 330, 1], [8, 330, 1]]; sh.fill(P, c); crimp(P, 312, 336);
  sh.inside(P, () => {
    sh.fill([[8, 60, 1], [44, 60, 1], [8, 210, 1]], light); const b = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 84 : 104; b.push([120 + Math.cos(a) * r, 156 + Math.sin(a) * r, 1]); } sh.shape(b, burst);
    group(sh, 'translate(118 246) scale(.66)', () => drawCat(sh, cat, colour === 'Red' ? 'Office' : colour === 'Green' ? 'Hoodie' : 'None', 1, { face: 'Peek', blink: false, look: [.2, .9], pitch: -.4, tail: false }));
  });
  pane(sh, WINDOW.packet, deep);
  sh.line(P, { closed: true }); sh.line([[10, 310], [230, 310]], { w: .8 });
}
// The box shows its front (x 14 to 196) and one side (196 to 230). The strip runs round both.
const BX = { l: 14, m: 196, r: 230, top: 66, a: 104, b: 132, bot: 330 }, side = (y0, y1) => [[BX.m, y0, 1], [BX.r, y0 - 14, 1], [BX.r, y1 - 14, 1], [BX.m, y1, 1]];
const perf = (sh, y) => { for (let x = BX.l + 6; x < BX.m - 4; x += 13) sh.line([[x, y], [x + 6, y]], { w: .55 }); };
function blindBox(sh, part, [c, light, burst, cat, deep]) {
  const { l, m, r, top, a, b, bot } = BX;
  if (part === 'strip' || part === 'curl') { const s = part === 'strip', F = boxy(l, a, m, b), S = side(a, b); sh.fill(F, s ? burst : '#d9c3a0'); sh.fill(S, s ? burst : '#c7ae88'); if (s) sh.fill(S, '#00000018'); sh.line(F, { closed: true }); sh.line(S, { closed: true }); if (s) { for (let x = l + 30; x < m - 20; x += 32) sh.shape([[x, a + 8, 1], [x + 12, a + 14, 1], [x, a + 20, 1]], INK, { w: .3 }); } return; }
  if (part === 'tab') { sh.shape([[l + 4, a + 3, 1], [l - 6, a + 1], [l - 13, a + 14], [l - 6, a + 27], [l + 4, a + 25, 1]], burst); return; }
  if (part === 'lid') { const T = [[l, top, 1], [l + 34, top - 14 - 20, 1], [r, top - 34, 1], [m, top, 1]]; sh.shape([[l, top, 1], [l + 34, top - 34, 1], [r, top - 34, 1], [m, top, 1]], light); sh.shape(boxy(l, top, m, a), c); const S = [[m, top, 1], [r, top - 34, 1], [r, a - 14, 1], [m, a, 1]]; sh.fill(S, deep); sh.line(S, { closed: true }); perf(sh, a - 3); return; }
  if (part === 'back') { sh.shape([[l + 34, b - 34, 1], [r, b - 34, 1], [r, b + 30, 1], [l + 34, b + 30, 1]], '#b98f5e'); sh.shape([[l, b, 1], [l + 34, b - 34, 1], [l + 34, b + 30, 1], [l, b + 30, 1]], '#a47b4c'); sh.fill([[l + 6, b + 8, 1], [l + 36, b - 16, 1], [r - 4, b - 16, 1], [m, b + 8, 1]], '#7c5a34'); return; }
  const F = boxy(l, b, m, bot), S = [[m, b, 1], [r, b - 34, 1], [r, bot - 24, 1], [m, bot, 1]]; sh.fill(F, c);
  sh.inside(F, () => { const p = []; for (let i = 0; i < 28; i++) { const q = i / 28 * TAU, k = i % 2 ? 66 : 82; p.push([105 + Math.cos(q) * k, 192 + Math.sin(q) * k, 1]); } sh.shape(p, burst); });
  // a cat in shadow with a question mark: nobody knows who is inside
  sh.shape([[60, 226, 1], [58, 196], [53, 142, 1], [81, 167, 1], [129, 167, 1], [157, 142, 1], [152, 196], [150, 226, 1]], INK, { w: .5 });
  sh.line([[96, 180], [98, 174], [105, 171], [112, 175], [111, 183], [105, 187], [105, 193]], { col: '#ffffff', w: 1.7 }); sh.dot(105, 202, 3.6, '#fff');
  pane(sh, WINDOW.box, deep);
  sh.line(F, { closed: true }); sh.fill(S, deep); sh.line(S, { closed: true }); [160, 200, 240].forEach((y, i) => { const q = [[204, y, 1], [221, y - 12, 1], [221, y + 5, 1], [204, y + 17, 1]]; sh.fill(q, [burst, '#fff', light][i]); });
}
function pack(sh, part, colour, wrap) {
  if (part === 'glass') { glass(sh, wrap === 'box' ? 'box' : 'packet', colour); return; }
  if (part === 'whole') {
    const w = WINDOW[wrap === 'box' ? 'box' : 'packet']; pack(sh, 'body', colour, wrap); sh.inside(hole(w), () => LOOSE.forEach(([n, x, a, up]) => Toys.put(sh, lerp(w[0], w[2], (x - 30) / 180), w[3] - (up ? 44 : 17), .62, () => BITS[n](sh), a * 57))); pack(sh, 'glass', colour, wrap);
    (wrap === 'box' ? ['strip', 'tab', 'lid'] : ['strip']).forEach(q => pack(sh, q, colour, wrap)); return;
  }
  (wrap === 'box' ? blindBox : packet)(sh, part, PACK[colour] || PACK.Purple, colour); }

// ---------- small things ----------
const BITS = {
  // Thick, so its edge shows, with a paw pressed into it.
  coin(sh) {
    sh.oval(2.5, 2.5, 25, 26, '#d98a1c'); sh.oval(-2, -1, 25, 26, '#ffc928'); sh.line([[-20, -2], [-18, -11], [-12, -18]], { col: '#fff3b8', w: 1.8 });
    sh.fill([[-9, 9], [-8.5, 2], [-1.5, -3], [5.5, 2], [6, 9], [2.5, 12], [-1.5, 10.5], [-5.5, 12]], '#cf7a14'); [[-13, -2, 3.2, 4.3], [-6.2, -9, 3.5, 4.8], [3.2, -9, 3.5, 4.8], [10, -2, 3.2, 4.3]].forEach(([x, y, r, q]) => sh.blob(x, y, r, q, '#cf7a14'));
  },
  star(sh) { sh.shape(star(0, 0, 26), '#ffd84a'); },
  puff(sh) { puff(sh, 0, 10, 24); },
  fish(sh) { sh.shape([[-27, 0], [-12, -14], [7, -8], [25, -17, 1], [21, 0], [25, 17, 1], [7, 8], [-12, 14]], '#ff9a3c'); sh.dot(-15, -3, 2.6); sh.line([[-5, -8], [-1, 0], [-5, 8]], { w: .7 }); },
  yarn(sh) { sh.oval(0, 0, 23, 23, '#f7a6c2'); [[[-19, -9], [0, -13], [19, -7]], [[-22, 3], [-2, -2], [20, 5]], [[-15, 15], [2, 9], [14, 16]]].forEach(l => sh.line(l, { w: .7 })); sh.line([[9, 20], [19, 26], [29, 20]], { col: '#f7a6c2', w: 1 }); },
  gem(sh) { sh.shape([[-15, -19, 1], [15, -19, 1], [26, -5, 1], [0, 24, 1], [-26, -5, 1]], '#8fd6bd'); sh.line([[-26, -5], [26, -5]], { w: .6 }); sh.line([[-15, -19], [-8, -5], [0, 24], [8, -5], [15, -19]], { w: .6 }); },
  marble(sh) { sh.oval(0, 0, 21, 21, '#5a8dee'); sh.fill([[-13, 5], [-3, -7], [12, -9], [4, 3], [-5, 13]], '#ffd84a'); sh.dot(-8, -10, 4, '#fff'); },
  bubble(sh) { sh.oval(0, 0, 20, 20, '#d6effb', { w: .8 }); sh.dot(-6, -7, 4, '#fff'); },
  heart(sh) { sh.shape(heart(0, 0, 24), '#ef5160'); },
  bang(sh) { sh.shape([[-9, -28, 1], [9, -28, 1], [5, 6, 1], [-5, 6, 1]], '#ef5160'); sh.oval(0, 19, 6, 6, '#ef5160'); },
};

// ---------- prizes as things you can tip out of a pack ----------
// Cats and clothes come as a small figure on a stand. A colour or a pattern comes as a tin of paint.
function figure(sh, cat, fit) { sh.shape([[-86, 2, 1], [86, 2, 1], [82, 20, 1], [-82, 20, 1]], '#ffb14a'); sh.oval(0, 3, 88, 12, '#ffd84a'); drawCat(sh, cat, fit, 1, { blink: false, face: 'Happy', L: [-104, -92], R: [104, -92], bend: [8, -8], S: [[-68, -74], [68, -74]], tail: [[-60, -30], [-98, -18], [-118, -44], [-108, -76]] }); }
function tin(sh, cat) {
  const C = [[-52, -92, 1], [52, -92, 1], [50, -4], [0, 5], [-50, -4]], L = [[-52, -70, 1], [0, -61], [52, -70, 1], [50, -18, 1], [0, -8], [-50, -18, 1]]; sh.line([[-52, -84], [-72, -126], [0, -150], [72, -126], [52, -84]], { w: .9 }); sh.shape(C, '#c9d2d8');
  const marked = (cat.draw || []).length > 0; sh.fill(L, marked ? '#b9a5ec' : cat.base);   // a pattern shows a small cat wearing it
  if (marked) sh.inside(L, () => Toys.put(sh, 0, 6, .34, () => drawCat(sh, cat, 'None', 1, { blink: false, face: 'Happy', tail: false }))); sh.line(L, { closed: true, w: .8 });
  sh.oval(0, -92, 52, 13, '#dfe5e9'); sh.oval(0, -92, 43, 9, cat.base, { w: .7 }); sh.shape([[14, -86], [40, -88], [42, -62], [37, -48], [32, -62], [28, -70], [24, -56], [19, -54], [16, -68]], cat.base, { w: .8 });
}

// ---------- the fighting ground (floor at y=0, x from 0 to 400) ----------
const ARENA = { Sock: ['#ffd9e4', '#f7b9cd', '#8fb7e8'], Plate: ['#cfe9f5', '#b3d9ec', '#f0c27a'], Dust: ['#ffe7ae', '#f8d583', '#c98f5a'], Bag: ['#cfe6b8', '#b6d79a', '#9a8f86'], Letter: ['#ffd6b8', '#f8bd94', '#8fb99a'], Kettlebell: ['#d9d2f5', '#c2b8ec', '#6d7488'],
  Bill: ['#ffd9d3', '#f9bfb6', '#8a93b8'], Calendar: ['#e2d8f8', '#cdbff0', '#b98a6a'], Mail: ['#cfe3f9', '#b3d0f0', '#d9a86c'], Phone: ['#ffe7ae', '#f8d583', '#7fae9b'], Clock: ['#ffd6b8', '#f8bd94', '#7d86ad'], Groceries: ['#cfe6b8', '#b6d79a', '#f0c27a'], Pan: ['#ffe0b0', '#f7c98a', '#8fb7e8'], 'Watering can': ['#d5efc4', '#bbdfa4', '#c98f5a'], Toolbox: ['#d5e3ea', '#bccfd9', '#a08a78'], Books: ['#d9d2f5', '#c2b8ec', '#c98b52'], Note: ['#cfe9f5', '#b3d9ec', '#9a8f86'] };
function arena(sh, kind) {
  const [a, b, f] = ARENA[kind], box = (x0, y0, x1, y1) => [[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]]; sh.fill(box(-50, -900, 450, 0), a);
  for (let i = 0; i < 18; i++) { const w = i / 18 * TAU, w2 = w + TAU / 36, r = 1200; sh.fill([[210, -240, 1], [210 + Math.cos(w) * r, -240 + Math.sin(w) * r, 1], [210 + Math.cos(w2) * r, -240 + Math.sin(w2) * r, 1]], b); }
  sh.fill(box(-50, 0, 450, 500), f); sh.line([[-50, 0], [120, 2], [300, -1], [450, 1]], { w: 1.5 });
  [[40, 60, 60], [230, 46, 44], [320, 110, 70], [110, 140, 50]].forEach(([x, y, w]) => sh.line([[x, y], [x + w / 2, y + 2], [x + w, y]], { w: 1, col: '#00000033' }));
}

function draw(o) {
  const t = o.t || 0, sh = sheet(t, o.still); if (o.kind === 'pack') sh.pen = { ...sh.pen, w: sh.pen.w * .8 };   // packs are shown bigger, so their pen is finer
  if (o.pen) sh.pen = { ...sh.pen, w: sh.pen.w * o.pen };   // small pictures need a thicker line
  M.kit.hook.front = o.desk && o.chair ? () => { const [x, y, k] = o.at || House.DESK; House.put(sh, -x / k, -y / k, 1 / k, () => House.desk(sh, o.desk, true)); } : null;   // sitting at the desk, with these things on it
  switch (o.kind) {
    case 'action': return M.action(o.name, t, who(o.cat), o.fit || 'Auto', o.still);
    case 'stand': return M.stand(t, who(o.cat), o.fit || 'None', o.still, o.aim);
    case 'face': if (o.sit) { if (!o.chair) shadow(sh, 0, 104); M.kit[o.chair ? 'seat' : 'sit'](sh, who(o.cat), o.fit || 'None', t, { face: o.name, blink: false }); break; } return M.face(o.name, t, who(o.cat), o.fit || 'None', o.still);
    case 'hero': hero(sh, who(o.cat), o.fit, o.pose, o.k || 0, t, o.dir); break;
    case 'monster': monster(sh, o.name, o.mood || 'idle', t, o.boss); break;
    case 'pack': pack(sh, o.part, o.name, o.wrap); break;
    case 'bit': BITS[o.name](sh); break;
    case 'room': House.weather(o.weather); House.room(sh, o.name, o.night, o.set, o.mini, o.desk, snap(o.photo)); break;
    case 'loft': House.weather(o.weather); House.loft(sh, o.night, o.set, o.roof, o.desk); break;
    case 'street': Town.street(sh, o.name, o.night, o.weather); break;
    case 'folk': Town.folk(sh, o, flipped); break;
    case 'guest': Town.guest(sh, o, flipped); break;
    case 'local': M.kit.drawCat(sh, local(o.name, o.me), o.fit || 'None', t, { blink: false, face: o.face || 'Bored' }); break;
    case 'photo': House.photo(sh, snap(o.photo)); break;
    case 'gift': gift(sh, o.part); break;
    case 'crowd': Town.crowd(sh, o, flipped); break;
    case 'shop': House.weather(o.weather); Shops.room(sh, o, flipped); break;
    case 'claw': Shops.claw(sh, o); break;
    case 'staff': Shops.staff(sh, o, flipped); break;
    case 'order': Shops.order(sh, o, flipped); break;
    case 'hello': Shops.hello(sh, o, flipped); break;
    case 'garden': House.weather(o.weather); House.garden(sh, o.w, o.h, o.y, o.night); break;
    case 'outside': House.weather(o.weather); House.outside(sh, o); break;
    case 'mess': House.mess(sh, o.name); break;
    case 'wall': House.wall(sh, o.name); break;
    case 'thing': House.thing(sh, o.room, o.spot, o.name); break;
    case 'figure': figure(sh, who(o.cat), o.fit || 'None'); break;
    case 'tin': tin(sh, who(o.cat)); break;
    case 'toy': Toys.draw(sh, o.name); break;
    case 'play': Toys.play(sh, o.name, who(o.cat), o.fit, t, o.chair, o.wave); break;
    case 'food': Food.draw(sh, o.name); break;
    case 'eat': Food.eat(sh, o.name, who(o.cat), o.fit, t, o.chair); break;
    case 'make': Food.make(sh, o.name, who(o.cat), o.fit, t); break;
    case 'life': Life.draw(sh, o.name, who(o.cat), o.fit, t, o.chair, o.machine, o.to, o.wave, o.item, o.low); break;
    case 'meet': Town.meet(sh, o, flipped); break;
    case 'sleep': Life.sleep(sh, who(o.cat), o.fit, t, o.plush, o.bed); break;
    case 'plush': Life.plush(sh, o.name); break;
    case 'arena': arena(sh, o.name); break;
  }
  return sh.out.join('');
}
// flip turns the picture round; at [x, y, size] moves it, for a cat that is somewhere else in the room.
// umbrella is its colour. It goes behind the cat, and up with it when it jumps.
const brolly = o => { const t = o.t || 0, sh = sheet(t, o.still); sh.k = 900; group(sh, `translate(0 ${f1(o.name === 'Splash' ? -Life.hop(t % 1.6) : 0)})`, () => Town.umbrella(sh, o.umbrella, t)); return sh.out.join(''); };
const flipped = o => { const d = (o.umbrella ? brolly(o) : '') + draw(o), s = o.flip ? `<g transform="scale(-1 1)">${d}</g>` : d; return o.at ? `<g transform="translate(${f1(o.at[0])} ${f1(o.at[1])}) scale(${o.at[2]})">${s}</g>` : s; };
root.Game = { draw: flipped, WINDOW, MONSTERS: Object.keys(MONSTERS), PACKS: Object.keys(PACK), BITS: Object.keys(BITS),
  lists: () => ({ extras: Object.keys(M.EXTRAS), extraSlots: Object.fromEntries(Object.entries(M.EXTRAS).map(([n, e]) => [n, e.slot])), house: House.lists(), town: Town.lists(), shops: Shops.lists(), lives: Life.SECONDS, seats: { ...House.SEATS, 'Café': Town.SEAT }, plushes: Life.PLUSHES, prizes: Life.PRIZES, foods: Food.NAMES, foodSorts: Food.SORT, foodTall: Food.TALL, sips: Food.SIPS, eatSeconds: Food.LEN, toys: Toys.NAMES, lapToys: Toys.LAP, rareToys: Toys.RARE, toySizes: Toys.SIZE, toyTall: Toys.TALL, toySeconds: Toys.SECONDS, windows: WINDOW, cats: Object.keys(M.CATS), funky: M.FUNKY, pieces: Object.entries(M.PIECES).map(([slot, P]) => ({ slot, names: Object.keys(P) })), sets: Object.entries(M.SETS).filter(([n]) => n !== 'None').map(([name, pieces]) => ({ name, pieces, costume: !M.CLOTHES.includes(name) })).sort((a, b) => a.costume - b.costume), hues: { White: '#ffffff', ...M.HUES }, patterns: Object.keys(M.PATTERNS), tall: Object.fromEntries(Object.entries(M.PIECES.Hat).map(([k, v]) => [k, v.tall || 0])) }) };
})(typeof module !== 'undefined' ? module.exports : window);
