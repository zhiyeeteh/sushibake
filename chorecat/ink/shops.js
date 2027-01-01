// The insides of the shops on the street. A shop is as wide as a room, and the floor meets the wall at y=-48 as it does in the house.
// The door is on the left and the counter on the right. Somebody works behind the counter, and there is often another customer.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, M = root.Marker || require('./marker.js').Marker, House = root.House || require('./house.js').House, Food = root.Food || require('./food.js').Food, Toys = root.Toys || require('./toys.js').Toys, Town = root.Town || require('./town.js').Town, Life = root.Life || require('./life.js').Life;
const { lerp, TAU, ease, span } = Ink.kit, { star, heart } = M.kit, { put, mug } = House, { box, each, plant, hang, slab, sky, paw, machine, dome, jar, floor, shopWindow, spots } = House.kit, { croissant, loaf, fishy, table, seat, flags, bubble, drip, PASSERS, WEAR, nth, unlike, now, long } = Town.kit, { greets, other } = Town;
const RED = '#e2543a', CORAL = '#f07a5e', PINK = '#f7a6c2', ROSE = '#ef5160', BLUE = '#5a8dee', SKY = '#bfe6f7', YEL = '#ffd84a', CREAM = '#fff6e6', WOOD = '#c98b52', DWOOD = '#a9693c', GREEN = '#4f9d62', MINT = '#8fd6bd', LILAC = '#b9a5ec', PURPLE = '#6f5cc0', GREY = '#c9d2d8', DARK = '#4b4a57', NAVY = '#2c3568';
const FLOOR = -48, TOP = -136;   // TOP is the top of a counter

// ---------- things every shop has ----------
const wall = (sh, c) => sh.fill(box(-300, -920, 300, FLOOR), c);
// Boards along the bottom of the wall.
const panel = (sh, c, d, y = -176) => { sh.fill(box(-300, y, 300, FLOOR), c); for (let x = -290; x < 300; x += 34) sh.line([[x, y + 8], [x, FLOOR]], { w: .6, col: d }); sh.shape(box(-310, y - 8, 310, y + 5), '#ffffff', { w: .9 }); };
const skirting = (sh, c = CREAM) => sh.shape(box(-310, -60, 310, -45), c);
// The way out, seen from inside, with the street behind the glass.
function wayOut(sh, night, c, trim = '#fff') {
  const x = -222, l = x - 45, r = x + 45, t = FLOOR - 196; sh.shape(box(l - 10, t - 10, r + 10, FLOOR), trim); sh.shape(box(l, t, r, FLOOR), c); const G = box(l + 13, t + 16, r - 13, FLOOR - 66);
  sh.fill(G, House.kit.heaven(night)); sh.inside(G, () => { sh.fill([[l, FLOOR - 104], [x - 10, FLOOR - 118], [r, FLOOR - 100], [r, FLOOR, 1], [l, FLOOR, 1]], House.kit.land(night)); House.kit.falling(sh, night, l, r + 6, FLOOR - 60, 150); if (night && !House.kit.grey()) [[-240, -190], [-210, -170], [-226, -214]].forEach(([a, b]) => sh.fill(star(a, b, 5), '#fff3b0')); else { sh.fill([[l + 16, FLOOR, 1], [x + 6, t, 1], [x + 22, t, 1], [l + 34, FLOOR, 1]], '#ffffff88'); } });
  sh.line(G, { closed: true, w: .9 }); sh.line([[x, t + 16], [x - 14, t + 34]], { w: .7 }); sh.line([[x, t + 16], [x + 14, t + 34]], { w: .7 }); sh.shape(box(x - 21, t + 34, x + 21, t + 60), CREAM, { w: .8 }); paw(sh, x, t + 48, 11, ROSE); sh.dot(r - 9, FLOOR - 50, 4.6, YEL); sh.line([[r - 14, FLOOR - 55], [r - 14, FLOOR - 44]], { w: .5 });
  sh.shape([[l - 8, FLOOR + 6, 1], [r + 8, FLOOR + 6, 1], [r + 20, FLOOR + 30, 1], [l - 20, FLOOR + 30, 1]], c); sh.line([[l - 2, FLOOR + 11, 1], [r + 2, FLOOR + 11, 1], [r + 10, FLOOR + 25, 1], [l - 10, FLOOR + 25, 1]], { closed: true, w: .7, col: '#ffffff' });
}
const pendant = (sh, x, y, c) => { sh.line([[x, -920], [x, y - 30]], { w: 1.1 }); sh.blob(x, y + 14, 58, 26, '#ffe08a44'); sh.shape([[x - 9, y - 32, 1], [x + 9, y - 32, 1], [x + 34, y, 1], [x - 34, y, 1]], c); sh.shape([[x - 12, y + 1], [x + 12, y + 1], [x + 8, y + 12], [x - 8, y + 12]], '#fff3b8', { w: .8 }); };
const plank = (sh, x0, x1, y, c = WOOD) => { [x0 + 22, x1 - 22].forEach(x => sh.line([[x, y + 10], [x, y + 28], [x + 10, y + 10]], { w: .9 })); sh.shape(box(x0, y, x1, y + 11), c); };
// A counter with a top that sticks out a little. The front is up to each shop.
const counter = (sh, x0, x1, c, top, front) => { sh.fill([[x0 - 6, -4, 1], [x1, -4, 1], [x1, 6, 1], [x0 - 14, 6, 1]], '#00000022'); sh.shape(box(x0, TOP + 10, x1, -2), c); front(); sh.shape(box(x0, -14, x1, 0), DARK, { w: .9 }); sh.shape(box(x0 - 9, TOP, x1 + 5, TOP + 13), top); };
const till = (sh, x, y, k, c) => put(sh, x, y, k, () => { sh.shape(box(-34, -26, 34, 0), c); sh.shape([[-28, -26, 1], [-20, -56, 1], [24, -56, 1], [30, -26, 1]], c); sh.shape(box(-12, -84, 20, -62), DARK, { w: .9 }); sh.line([[4, -62], [4, -56]], { w: 1.4 }); sh.fill(star(4, -73, 8), YEL); [-14, 0, 14].forEach(a => [-46, -36].forEach(b => sh.dot(a + 2, b, 3.6, '#fff'))); sh.line([[-10, -12], [10, -12]], { w: 1.2 }); });
const tag = (sh, x, y) => { sh.shape(box(x - 11, y - 8, x + 11, y + 8), '#fff', { w: .7 }); sh.oval(x, y, 4.6, 4.8, YEL, { w: .55 }); };
const chalk = (sh, x0, x1, y0, y1, draw) => { sh.shape(box(x0, y0, x1, y1), WOOD); sh.shape(box(x0 + 9, y0 + 9, x1 - 9, y1 - 9), '#3c4a48', { w: .8 }); draw((x0 + x1) / 2, (y0 + y1) / 2); };
const packet = (sh, x, y, k, name, wrap) => put(sh, x, y, k, () => sh.add((root.Game || require('./game.js').Game).draw({ kind: 'pack', part: 'whole', name, wrap, pen: 2.2, still: true, at: [-120, -330, 1] })));
const beanbag = (sh, x, y, c) => { sh.blob(x, y + 2, 78, 9, '#00000018'); sh.shape([[x - 70, y - 4], [x - 74, y - 34], [x - 56, y - 66], [x - 20, y - 78], [x + 24, y - 76], [x + 58, y - 60], [x + 74, y - 30], [x + 68, y - 2], [x, y + 6]], c); sh.line([[x - 50, y - 14], [x - 28, y - 4], [x + 6, y - 2]], { w: .7 }); };

// ---------- what is for sale at the two counters. x is its place in the case or on the board, y the shelf it stands on. ----------
const CASE = { Croissant: [58, 5], 'Egg tart': [104, 5], 'Cinnamon roll': [150, 5], 'Strawberry shortcake': [197, 8], Cheesecake: [243, 8] };
const SWEETS = { Truffles: [58, 6], 'Chocolate bar': [104, 6], 'Chocolate sticks': [150, 6], 'Chocolate cake': [197, 10], 'Hot chocolate': [243, 6] };
const BOARD = { Milk: [4, 4], 'Strawberry milk': [58, 4], 'Iced coffee': [112, 6], 'Bubble tea': [166, 6] };

// ---------- the big claw machine ----------
// It is drawn in parts, so that real toys can move about between the back and the front of it. x is counted from its middle, and it stands on y=0.
// GLASS is what you see into. The toys that fall left of WALL are out of the machine, and the claw starts and ends above there.
const GLASS = [-145, -480, 145, -140], WALL = -58, PEN = 74, HOME_X = -101, DEEP = 40;   // DEEP is how much higher the back row of toys stands
const CLAW = {
  // The wall and the floor behind it, for when it fills the screen.
  room(sh) { wall(sh, '#5b6bb5'); spots(sh, 86, 62, (x, y) => sh.fill(star(x, y, 9), '#6f80ca')); floor(sh, 'blue'); skirting(sh, YEL); sh.blob(0, 2, 196, 12, '#00000022'); },
  back(sh) {
    const [x0, y0, x1, y1] = GLASS; sh.fill(box(x0 - 4, y0 - 4, x1 + 4, y1 + 4), '#d6ecfa'); sh.inside(box(x0, y0, x1, y1), () => { for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const x = x0 + 24 + i * 56 + (r % 2) * 28, y = y0 + 52 + r * 58; if ((r + i) % 3) sh.fill(star(x, y, 8), '#bcdcf2'); else sh.fill(heart(x, y, 7), '#f6cfe0'); } sh.fill(box(x0, y1 - DEEP - 6, x1, y1 + 4), '#a9cfe8'); sh.line([[x0, y1 - DEEP - 6], [x1, y1 - DEEP - 6]], { w: .8 });
      // where the prizes come down
      sh.fill(box(x0, y1 - PEN - 16, WALL, y1 + 4), '#5c6cb0'); sh.line([[x0, y1 - PEN - 16], [WALL, y1 - PEN - 16]], { w: .8 }); sh.shape([[HOME_X - 9, y1 - 74, 1], [HOME_X + 9, y1 - 74, 1], [HOME_X + 9, y1 - 50, 1], [HOME_X + 21, y1 - 50, 1], [HOME_X, y1 - 26, 1], [HOME_X - 21, y1 - 50, 1], [HOME_X - 9, y1 - 50, 1]], YEL, { w: .9 }); });
    sh.shape(box(x0, y0 + 8, x1, y0 + 18), GREY, { w: .9 });
  },
  // bare leaves out the stick and the button, for when they are big ones you can hold.
  front(sh, o = {}) {
    const [x0, y0, x1, y1] = GLASS, w = WALL;
    sh.fill(box(x0, y1 - PEN, w, y1), '#ffffff44'); sh.shape(box(w - 4, y1 - PEN - 4, w + 4, y1), '#ffffff', { w: .9 }); sh.line([[x0, y1 - PEN], [w, y1 - PEN]], { w: 1.2 });
    [[x0 + 16, y0 + 46, x0 + 16, y0 + 128], [x0 + 28, y0 + 46, x0 + 28, y0 + 88], [x1 - 16, y1 - 104, x1 - 16, y1 - 40]].forEach(([a, b, c, d]) => sh.line([[a, b], [c, d]], { col: '#ffffff', w: 2.4 }));
    [-1, 1].forEach(d => sh.shape(box(Math.min(d * 145, d * 167), y0 - 24, Math.max(d * 145, d * 167), y1 + 12), ROSE)); sh.line(box(x0, y0, x1, y1), { closed: true });
    // the sign on top, with bulbs round it
    sh.shape([[-176, y0 + 2, 1], [-176, y0 - 62], [-150, y0 - 88], [0, y0 - 98], [150, y0 - 88], [176, y0 - 62], [176, y0 + 2, 1]], YEL); sh.shape([[-148, y0 - 10], [-146, y0 - 58], [-128, y0 - 72], [0, y0 - 80], [128, y0 - 72], [146, y0 - 58], [148, y0 - 10]], PURPLE, { w: 1 });
    each(11, i => { const x = -150 + i * 30; sh.dot(x, y0 - 3, 4.6, i % 2 ? '#fff' : ROSE); }); paw(sh, 0, y0 - 40, 26, '#ffffff'); [-1, 1].forEach(d => { sh.fill(star(d * 62, y0 - 42, 17), YEL); sh.fill(heart(d * 106, y0 - 40, 12), PINK); });
    // the part you stand at: a stick, a button, the slot, and the flap where the prize ends up
    sh.shape(box(-167, -132, 167, 0), ROSE); sh.shape([[-172, -142, 1], [172, -142, 1], [184, -108, 1], [-184, -108, 1]], YEL); sh.fill(box(-167, -100, 167, -92), '#c93f4d');
    if (!o.bare) { sh.oval(16, -120, 17, 6, DARK, { w: .9 }); sh.line([[16, -122], [16, -156]], { w: 3.4 }); sh.oval(16, -164, 15, 15, '#ea3330'); sh.fill([[6, -168], [10, -175], [17, -175], [11, -169]], '#ffffffcc'); sh.shape(box(62, -128, 104, -117), DARK, { w: .7 }), sh.oval(83, -127, 17, 8, '#5fc27e'); }
    sh.shape(box(-150, -86, -52, -14), DARK); sh.shape([[-142, -78, 1], [-60, -78, 1], [-64, -26, 1], [-138, -26, 1]], '#7d7b8c', { w: .8 }); sh.fill(heart(-101, -52, 13), PINK); sh.shape(box(66, -82, 130, -34), GREY, { w: .9 }); sh.shape(box(103, -74, 110, -42), DARK, { w: .7 }); sh.oval(86, -58, 11, 11, YEL, { w: .8 }); sh.oval(86, -58, 4.6, 4.8, '#ffe88f', { w: .5 }); [[-20, -50], [26, -50]].forEach(([x, y]) => sh.fill(star(x, y, 13), '#ffb3ba')); sh.shape(box(-172, -12, 172, 0), DARK, { w: .9 });
  },
  // The claw itself, hanging from 0,0. open runs from 0, shut, to 1.
  grab(sh, o) {
    const k = o.open ?? 1; [-1, 1].forEach(d => { const a = lerp(20, 34, k) * d, b = lerp(15, 43, k) * d, c = lerp(3, 27, k) * d, P = [[8 * d, 20], [a, 30], [b, 52], [c, 70]]; sh.line(P, { w: 5.4 }); sh.line(P, { w: 2.8, col: '#e8edf1' }); sh.oval(a, 30, 4.6, 4.6, GREY, { w: .8 }); });
    sh.shape([[-15, -2, 1], [15, -2, 1], [20, 16], [12, 27], [-12, 27], [-20, 16]], YEL); sh.shape(box(-7, -14, 7, 0), GREY, { w: .9 }); sh.fill(heart(0, 12, 6), ROSE);
  },
  // The big stick, in three parts that move by themselves: the plate it comes out of, the rod from 0,0 up to 0,-60, and the red ball round 0,0.
  plate(sh) { sh.blob(0, 9, 62, 34, '#00000026'); sh.oval(0, 0, 58, 33, GREY); sh.oval(0, -2, 46, 25, '#e8edf1', { w: .8 }); [[-50, 0], [50, 0], [0, -28], [0, 28]].forEach(([x, y]) => sh.dot(x, y, 2.6)); sh.oval(0, -3, 27, 15, DARK); sh.oval(0, -7, 18, 9, '#5a5666', { w: .8 }); sh.oval(0, -10, 10, 5, DARK, { w: .7 }); },
  rod(sh) { sh.shape(box(-5, -60, 5, 0), GREY); sh.line([[-1.6, -54], [-1.6, -6]], { w: 1.4, col: '#ffffff' }); },
  ball(sh) { sh.oval(0, 0, 31, 31, '#ea3330'); sh.inside(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 24 * TAU) * 29, Math.sin(i / 24 * TAU) * 29]), () => sh.fill([[-34, 6], [-16, 20], [6, 22], [24, 10], [34, -8], [34, 34], [-34, 34]], '#b8232d')); sh.fill([[-20, -4], [-18, -16], [-6, -23], [4, -22], [-6, -15], [-13, -6]], '#ffffffdd'); sh.dot(12, -17, 2.6, '#ffffffdd'); },
};
const PILE = [['Duck', -22, 0, .56, 0], ['Mushroom', 40, 0, .56, 0], ['Shark', 102, 0, .56, 0], ['Penguin', 12, 46, .56, -12], ['Strawberry', 74, 44, .56, 9], ['Avocado', 114, 42, .52, -20]];
function machineWithToys(sh, x, y, k) { put(sh, x, y, k, () => { CLAW.back(sh); PILE.forEach(([n, a, up, q, r]) => put(sh, a, GLASS[3] - up, q, () => Life.plush(sh, n), r)); sh.line([[-6, GLASS[1] + 18], [-6, GLASS[1] + 74]], { w: 1.2 }); put(sh, -6, GLASS[1] + 86, 1, () => CLAW.grab(sh, {})); CLAW.front(sh); }); }
// One of the older games that stand along the wall. c is its colour and draw puts something on the screen.
const oldGame = (sh, x, y, k, c, d, draw) => put(sh, x, y, k, () => { sh.shape([[-46, 0, 1], [-46, -96, 1], [-52, -118, 1], [-46, -214, 1], [46, -214, 1], [52, -118, 1], [46, -96, 1], [46, 0, 1]], c); sh.shape(box(-50, -236, 50, -206), d); [-28, 0, 28].forEach((a, i) => sh.fill(i === 1 ? heart(a, -221, 9) : star(a, -221, 9), '#fff')); const G = box(-36, -196, 36, -126); sh.fill(G, NAVY); sh.inside(G, draw); sh.line(G, { closed: true }); sh.shape([[-52, -116, 1], [52, -116, 1], [58, -94, 1], [-58, -94, 1]], d); sh.line([[-24, -106], [-24, -122]], { w: 2 }); sh.oval(-24, -125, 6, 6, ROSE, { w: .8 }); [8, 26].forEach((a, i) => sh.oval(a, -106, 6, 4, i ? YEL : MINT, { w: .7 })); sh.shape(box(-20, -66, 20, -30), DARK, { w: .8 }); });

const SHOPS = {
  'Pack shop': {
    place: 'Shops', sight: 'packs', door: [-60, -30, .7], menu: {},
    keeper: { cat: 'Peanut', paint: { fur: '#a9693c', pattern: 'Mask', a: '#fff6e6', b: '#ffd9a0', eye: '#8fd6bd', collar: '#ffd84a' }, fits: ['Wizard', 'Pirate', 'Astronaut', 'Sushi'], at: [176, -96, .6], does: [['stand', '', 8], ['life', 'Wave', 2.4], ['action', 'Look around', 5.2]] },
    guests: [{ at: [26, 84, .54], does: [['play', 'Yo-yo', 9.6], ['action', 'Look around', 5.2]] }, { at: [206, 80, .56], does: [['life', 'Dance', 6.4], ['action', 'Sit', 9]] }],
    back(sh, night) {
      wall(sh, '#dcd4f6'); spots(sh, 78, 58, (x, y) => sh.fill(star(x, y, 9), '#cbbff0')); floor(sh, 'cream'); sh.inside(box(-300, FLOOR, 300, 370), () => {}); skirting(sh, '#fff'); wayOut(sh, night, PURPLE);
      flags(sh, -290, -420, 290, -420, 46, 17); pendant(sh, -84, -346, YEL); pendant(sh, 64, -372, ROSE);
      // Packs on the wall behind the counter, all the way up.
      sh.shape(box(76, -352, 276, FLOOR), '#8b79d8'); [-286, -204].forEach((y, r) => { [100, 138, 176, 214, 252].forEach((x, i) => { const n = ['Purple', 'Green', 'Red'][(i + r * 2) % 3]; packet(sh, x, y, i % 2 === r ? .165 : .18, n, i % 2 === r ? 'box' : 'packet'); }); sh.shape(box(76, y, 276, y + 10), WOOD); }); sh.shape(box(68, -362, 284, -346), WOOD);
      put(sh, -49, 8, 1.045, () => Toys.draw(sh, 'Claw machine'));
      sh.shape(box(-146, -318, -14, -226), WOOD); sh.shape(box(-138, -310, -22, -234), CREAM, { w: .8 }); [[-112, 'Purple'], [-80, 'Red'], [-48, 'Green']].forEach(([x, n]) => packet(sh, x, -240, .19, n, n === 'Red' ? 'box' : 'packet'));
    },
    front(sh) {
      counter(sh, 92, 268, PURPLE, WOOD, () => { sh.fill(star(180, -66, 34), YEL); sh.line(star(180, -66, 34), { closed: true }); paw(sh, 180, -66, 15, PURPLE); [124, 236].forEach(x => sh.fill(star(x, -66, 13), '#a597e6')); });
      // a jar of sweets and the till
      put(sh, 116, TOP, .8, () => { sh.oval(0, -40, 30, 32, '#eaf7fc'); [[-12, -26, ROSE], [2, -22, YEL], [14, -30, BLUE], [-4, -38, GREEN], [-17, -40, YEL], [10, -44, PINK]].forEach(([x, y, c]) => sh.oval(x, y, 7, 7, c, { w: .6 })); sh.shape(box(-20, -14, 20, 0), RED); sh.shape(box(-14, -78, 14, -68), RED, { w: .9 }); }); till(sh, 246, TOP, .62, MINT);
    },
  },
  Bakery: {
    place: 'Shops', sight: 'bakery', door: [66, -30, .7], order: [-14, 10, .72], hand: [96, -142], seat: [-92, -38, .68], menu: { Croissant: 6, 'Egg tart': 6, 'Cinnamon roll': 6, 'Strawberry shortcake': 10, Cheesecake: 10 }, stock: CASE,
    keeper: { cat: 'Calico', fits: ['Chef'], at: [150, -98, .6], does: [['stand', '', 7], ['action', 'Look around', 5.2], ['life', 'Wave', 2.4]] },
    guests: [{ at: [216, 82, .56], does: [['eat', 'Cinnamon roll', 6.4], ['action', 'Sit', 7]] }, { at: [-196, 84, .56], does: [['eat', 'Egg tart', 6.4], ['life', 'Loaf', 12]] }],
    back(sh, night) {
      wall(sh, '#fbe3ea'); spots(sh, 74, 60, (x, y) => sh.fill(heart(x, y, 8), '#f6cdd9')); panel(sh, '#ffffff', '#ecd3da'); floor(sh, 'cream'); skirting(sh, '#fff'); wayOut(sh, night, ROSE); shopWindow(sh, night, -146, -330, -26, -214);
      // the oven, with a fire in it, and bread on the shelves
      sh.shape([[20, FLOOR, 1], [20, -236], [44, -300], [96, -318], [148, -300], [172, -236], [172, FLOOR, 1]], '#e08a68'); [[38, -262, 26], [92, -296, 30], [132, -270, 24], [30, -214, 20], [146, -212, 20]].forEach(([x, y, w]) => sh.line([[x, y], [x + w, y]], { w: .8, col: '#b9603f' })); sh.shape([[52, -188, 1], [52, -228], [70, -254], [96, -262], [122, -254], [140, -228], [140, -188, 1]], '#4a3432'); sh.fill([[66, -188, 1], [72, -214], [84, -204], [96, -236], [108, -206], [120, -216], [128, -188, 1]], '#ff8a3c'); sh.fill([[78, -188, 1], [86, -200], [96, -216], [106, -200], [114, -188, 1]], YEL); sh.shape(box(44, -190, 148, -178), GREY); sh.shape(box(74, -920, 118, -314), '#c9d2d8');
      [-292, -216].forEach((y, i) => { plank(sh, 184, 276, y); if (i) { loaf(sh, 206, y, .8); loaf(sh, 252, y, .8); } else { sh.shape([[190, y - 26, 1], [236, y - 26, 1], [231, y, 1], [195, y, 1]], WOOD); [-12, 0, 13].forEach((a, j) => put(sh, 212 + a, y - 20, .8, () => { sh.shape([[-7, 16, 1], [-10, -34], [0, -46], [10, -34], [7, 16, 1]], '#e0a35a'); [-26, -12].forEach(q => sh.line([[-5, q], [5, q - 5]], { w: .7 })); }, a * 1.4)); sh.shape([[190, y - 26, 1], [236, y - 26, 1], [231, y, 1], [195, y, 1]], WOOD); jar(sh, 246, y, 22, 26, CREAM, ROSE); } });
      pendant(sh, -86, -386, ROSE); pendant(sh, 212, -356, CREAM); flags(sh, -290, -446, 290, -446, 40, 17);
    },
    front(sh) {
      table(sh, -168, 12); put(sh, -168, -68, .5, () => { sh.shape([[-9, 0, 1], [-7, -34], [7, -34], [9, 0, 1]], SKY, { w: .9 }); sh.line([[0, -34], [4, -66]], { w: 1, col: GREEN }); each(6, i => sh.oval(4 + Math.cos(i / 6 * TAU) * 11, -70 + Math.sin(i / 6 * TAU) * 11, 7, 7, PINK, { w: .5 })); sh.dot(4, -70, 6, YEL); }); seat(sh, -92, 22, ROSE);
      // the glass case
      counter(sh, 30, 268, '#fff', WOOD, () => { const G = box(36, TOP + 15, 262, -40); sh.fill(G, '#fdf1e2'); Object.entries(CASE).forEach(([n, [x]], i) => { sh.oval(x - 1, -52, 23, 5, '#fff', { w: .7 }); put(sh, x - 1, -53, .4, () => Food.draw(sh, n)); }); sh.inside(G, () => { sh.fill([[60, -30, 1], [110, TOP, 1], [126, TOP, 1], [76, -30, 1]], '#ffffff66'); sh.fill([[196, -30, 1], [246, TOP, 1], [254, TOP, 1], [204, -30, 1]], '#ffffff66'); }); sh.line(G, { closed: true, w: 1 }); sh.fill(box(30, -40, 268, -14), PINK); sh.line([[30, -40], [268, -40]], { w: 1 }); Object.values(CASE).forEach(([x]) => tag(sh, x - 1, -30)); });
      dome(sh, 66, TOP); croissant(sh, 66, TOP - 12, .8); till(sh, 240, TOP, .62, PINK);
    },
  },
  'Café': {
    place: 'Café', sight: 'cafe', door: [-38, -30, .7], order: [-14, 10, .72], hand: [96, -142], seat: [-92, -38, .68], menu: { Milk: 4, 'Strawberry milk': 4, 'Iced coffee': 6, 'Bubble tea': 6 }, stock: BOARD,
    keeper: { cat: 'Mocha', paint: { fur: '#e9cfae', pattern: 'Dipped', a: '#7a4a2c', b: '#fff6e6', eye: '#5b93f0', collar: '#4f9d62' }, fits: ['Dungarees', 'Striped tee', 'Scarf'], at: [118, -98, .6], does: [['stand', '', 7], ['life', 'Wave', 2.4], ['action', 'Look around', 5.2]] },
    guests: [{ at: [200, 58, .56], bag: ROSE, does: [['play', 'Laptop', 20], ['life', 'Sip coffee', 5.6]] }, { at: [200, 58, .56], bag: BLUE, does: [['life', 'Read', 21], ['life', 'Relax', 12]] }],
    back(sh, night) {
      wall(sh, '#cfe8dc'); for (let x = -290; x < 300; x += 60) sh.fill(box(x, -920, x + 26, FLOOR), '#bfe0d0'); panel(sh, '#c98b52', '#a9693c'); floor(sh, 'wood'); skirting(sh, DWOOD); wayOut(sh, night, GREEN, CREAM); shopWindow(sh, night, -146, -330, -26, -214);
      // the board with the drinks on it
      chalk(sh, -8, 206, -334, -236, () => Object.entries(BOARD).forEach(([n, [x]]) => { put(sh, x + 14, -256, .43, () => Food.draw(sh, n)); }));
      plank(sh, 214, 280, -262); [[230, ROSE], [250, YEL], [268, SKY]].forEach(([x, c]) => mug(sh, x - 2, -262, c, .7)); plank(sh, 214, 280, -206); jar(sh, 220, -206, 20, 28, '#6b3f24', CREAM); jar(sh, 246, -206, 20, 28, '#8a5734', CREAM);
      hang(sh, -190, -330, -920, .8, YEL); pendant(sh, -86, -386, GREEN); pendant(sh, 60, -372, GREEN); pendant(sh, 170, -372, GREEN);
    },
    front(sh) {
      table(sh, -168, 12); mug(sh, -168, -68, YEL, .8); seat(sh, -92, 22, GREEN);
      counter(sh, 40, 268, '#9fd3c0', DWOOD, () => { [70, 112, 154, 196, 238].forEach(x => sh.line([[x, TOP + 18], [x, -18]], { w: .7, col: '#7db9a4' })); sh.oval(154, -66, 30, 30, CREAM); mug(sh, 152, -53, GREEN, 1.1); });
      sh.add(`<g transform="translate(386 -14)">`); machine(sh, RED, '#ffd9a0'); sh.add('</g>'); put(sh, 62, TOP, .78, () => { dome(sh, 0, 0); slab(sh, 0, -1, '#ffd9a0', PINK); });
    },
  },
  'Chocolate shop': {
    place: 'Chocolate shop', sight: 'chocolate', door: [-36, -30, .7], order: [-14, 10, .72], hand: [96, -142], seat: [-92, -38, .68], menu: Object.fromEntries(Object.entries(SWEETS).map(([n, s]) => [n, s[1]])), stock: SWEETS,
    keeper: { cat: 'Praline', paint: { fur: '#8a5a3c', pattern: 'Patches', a: '#fff6e6', b: '#d9a477', eye: '#8fd6bd', collar: '#f7a6c2' }, fits: ['Chef', 'Dungarees', 'Scarf'], at: [150, -98, .6], does: [['stand', '', 7], ['life', 'Wave', 2.4], ['action', 'Look around', 5.2]] },
    guests: [{ at: [216, 82, .56], does: [['eat', 'Chocolate cake', 6.4], ['action', 'Sit', 7]] }, { at: [-196, 84, .56], does: [['eat', 'Hot chocolate', 6.4], ['life', 'Loaf', 12]] }, { at: [216, 82, .56], does: [['eat', 'Truffles', 6.4], ['action', 'Sit', 7]] }],
    back(sh, night) {
      wall(sh, '#ffe3d3'); spots(sh, 80, 64, (x, y) => sh.dot(x, y, 5, '#f7cdb6')); panel(sh, '#7a4a2c', '#5d3620'); floor(sh, 'cream'); skirting(sh, '#fff'); wayOut(sh, night, '#7a4a2c'); shopWindow(sh, night, -146, -330, -26, -214); drip(sh, -312, 312, -520, 44, '#7a4a2c');
      // the pot the chocolate is melted in: it runs out of the tap into a bowl, and the paddle goes round on top
      sh.shape(box(40, -196, 152, FLOOR), '#d8d3e2'); sh.line([[40, -112], [152, -112]], { w: .7 }); [62, 130].forEach(x => sh.oval(x, -84, 7, 7, ROSE, { w: .8 })); sh.shape([[30, -286, 1], [162, -286, 1], [156, -226], [134, -200], [96, -194], [58, -200], [36, -226]], '#d98a55'); sh.line([[44, -268], [48, -232]], { w: 2.4, col: '#ffffff99' }); sh.oval(96, -287, 68, 15, '#e9a878'); sh.oval(96, -287, 56, 10, '#5a3420', { w: .8 }); sh.line([[74, -288], [96, -284], [118, -289]], { w: 1.2, col: '#a87048' });
      sh.line([[96, -290], [96, -352]], { w: 4 }); sh.line([[96, -290], [96, -352]], { w: 1.8, col: '#c9d2d8' }); sh.shape(box(74, -368, 118, -348), ROSE); [-1, 1].forEach(d => { const x = 96 + d * 62; sh.line([[x, -266], [x + d * 17, -262], [x + d * 17, -242], [x - d * 2, -238]], { w: 3 }); });
      sh.shape(box(86, -204, 106, -188), GREY, { w: .9 }); sh.fill(box(92, -188, 100, -156), '#5a3420'); sh.shape([[70, -158, 1], [122, -158, 1], [114, -134], [96, -130], [78, -134]], '#fff');
      [-292, -216].forEach((y, i) => { plank(sh, 188, 280, y, '#5d3620'); if (i) { [204, 222, 240, 258].forEach((x, j) => sh.oval(x, y - 9, 10, 9, ['#7a4a2c', '#f3dcc0', PINK, '#7a4a2c'][j], { w: .7 })); [213, 231, 249].forEach((x, j) => sh.oval(x, y - 24, 10, 9, ['#f3dcc0', '#7a4a2c', '#f3dcc0'][j], { w: .7 })); } else { jar(sh, 208, y, 24, 40, '#7a4a2c', CREAM); jar(sh, 236, y, 24, 40, PINK, CREAM); sh.shape(heart(264, y - 16, 15), ROSE, { w: .8 }); } });
      pendant(sh, -86, -386, MINT); pendant(sh, 212, -366, MINT);
    },
    front(sh) {
      table(sh, -168, 12); mug(sh, -178, -68, ROSE, .8); sh.oval(-146, -70, 7, 6.4, '#7a4a2c', { w: .7 }); seat(sh, -92, 22, ROSE);
      counter(sh, 30, 268, PINK, '#7a4a2c', () => { const G = box(36, TOP + 15, 262, -40); sh.fill(G, '#fdf1e2'); Object.entries(SWEETS).forEach(([n, [x]]) => { sh.oval(x - 1, -52, 23, 5, '#fff', { w: .7 }); put(sh, x - 1, -53, .4, () => Food.draw(sh, n)); }); sh.inside(G, () => { sh.fill([[60, -30, 1], [110, TOP, 1], [126, TOP, 1], [76, -30, 1]], '#ffffff66'); sh.fill([[196, -30, 1], [246, TOP, 1], [254, TOP, 1], [204, -30, 1]], '#ffffff66'); }); sh.line(G, { closed: true, w: .9 }); });
      // a tall stand with truffles on it
      sh.line([[66, TOP], [66, TOP - 66]], { w: 2.4 }); [[0, 27], [-26, 19], [-50, 12]].forEach(([d, w], i) => { const y = TOP - 6 + d; sh.oval(66, y, w, 4.6, '#fff', { w: .8 }); for (let j = 0; j < 4 - i; j++) sh.oval(66 + (j - (3 - i) / 2) * 12, y - 8, 6.6, 6.2, ['#7a4a2c', '#f3dcc0', PINK][(i + j) % 3], { w: .7 }); }); till(sh, 240, TOP, .62, MINT);
    },
  },
  Arcade: {
    place: 'Arcade', sight: 'arcade', door: [-44, -30, .7], game: true, machine: [-22, 4, .56], play: [-118, 16, .66], menu: {},
    keeper: { cat: 'Pixel', paint: { fur: '#8fd6bd', pattern: 'Patches', a: '#fff6e6', b: '#f7a6c2', eye: '#ffd84a', collar: '#ef5160' }, fits: ['Striped tee', 'Denim jacket', 'Hoodie'], at: [196, -98, .58], does: [['stand', '', 8], ['life', 'Wave', 2.4], ['action', 'Look around', 5.2]] },
    guests: [{ at: [214, 82, .56], does: [['play', 'Game console', 18], ['action', 'Sit', 7]] }, { at: [-206, 86, .55], does: [['play', 'Yo-yo', 9.6], ['life', 'Dance', 6.4]] }],
    back(sh, night) {
      wall(sh, '#5b6bb5'); spots(sh, 86, 62, (x, y) => sh.fill(star(x, y, 9), '#6f80ca')); floor(sh, 'blue'); skirting(sh, YEL); wayOut(sh, night, ROSE, YEL);
      // a string of lights along the top, and a sign
      sh.line([[-300, -414], [-150, -392], [0, -410], [150, -392], [300, -414]], { w: 1.1 }); each(13, i => { const x = -282 + i * 47, y = -402 + 9 * Math.cos((x / 150) * Math.PI) * -1; sh.blob(x, y + 13, 17, 17, '#ffe08a33'); sh.oval(x, y + 12, 7, 9, [YEL, PINK, MINT][i % 3], { w: .7 }); });
      oldGame(sh, 106, FLOOR + 6, 1.02, PINK, ROSE, () => { [[-18, -150], [6, -160], [20, -140]].forEach(([x, y]) => sh.fill(star(x, y, 5), YEL)); fishy(sh, -4, -174, .5, MINT); sh.shape([[-10, -128, 1], [-6, -138], [6, -138], [10, -128, 1]], '#fff', { w: .5 }); });
      // the shelf behind the counter, with prizes that somebody else has won
      plank(sh, 168, 280, -262, YEL); [['Cactus', 192], ['Dinosaur', 246]].forEach(([n, x]) => put(sh, x, -262, .5, () => Life.plush(sh, n)));
      machineWithToys(sh, -22, 4, .56);
    },
    front(sh) {
      counter(sh, 142, 268, ROSE, YEL, () => { [168, 205, 242].forEach((x, i) => sh.fill(i === 1 ? heart(x, -66, 20) : star(x, -66, 15), '#ffb3ba')); });
      put(sh, 166, TOP, .8, () => { sh.oval(0, -34, 24, 26, '#eaf7fc'); [[-9, -22], [5, -18], [-2, -33], [12, -32], [-13, -36]].forEach(([x, y]) => sh.oval(x, y, 6.4, 6.4, YEL, { w: .6 })); sh.shape(box(-18, -14, 18, 0), PURPLE); sh.shape(box(-12, -66, 12, -57), PURPLE, { w: .9 }); }); till(sh, 238, TOP, .6, YEL);
    },
  },
};
const LONG = 4.6, HOME = 6.2;   // asking for something and being handed it; when it is for later there is a wave as well

function room(sh, o) { const s = SHOPS[o.name]; if (o.part === 'front') { s.front(sh); const g = o.late ? null : guest(s, o.day || 0); if (g && g.bag) beanbag(sh, g.at[0], g.at[1] + 34, g.bag); } else s.back(sh, o.night); }
const guest = (s, day) => nth(s.guests, day);
// Whoever is there apart from your cat, at the time t. front picks the customer, who is nearer than your cat; otherwise it is the one behind the counter.
// greet: the keeper was just said hello to. serve: { t, item }, while your cat is at the counter. say: where your cat's bubble goes.
function staff(sh, o, draw) {
  const s = SHOPS[o.name], day = o.day || 0, t = o.t || 0, T = o.serve ? o.serve.t : 0;
  const play = (f, off) => { const all = long(f.does); let q = (t + off) % all, k = 0; while (q >= f.does[k][2]) q -= f.does[k++][2]; return { kind: f.does[k][0], name: f.does[k][1], t: q }; };
  if (o.front) {
    if (!o.late) { const f = guest(s, day), pool = PASSERS.filter(c => c !== o.me), fit = unlike(nth(WEAR, day * 3 + s.place.length), o.mine); sh.add(draw({ ...(o.greet ? hey(o, f.at) : play(f, 3)), cat: nth(pool, day * 2 + Object.keys(SHOPS).indexOf(o.name)), fit, chair: !!f.bag, at: f.at, still: o.still, aim: [-.4, 0] })); }
    if (o.serve) bubble(sh, s.order[0] - 40, s.order[1] - 232 * s.order[2] - 34, 'food', T, .25, 1.9, draw, x => put(x, 0, 19, .4, () => Food.draw(x, o.serve.item)));
    return;
  }
  const f = s.keeper, cat = f.cat === o.me ? 'Popsicle' : f.paint || f.cat, who = { cat, fit: unlike(nth(f.fits, day), o.mine), at: f.at, still: o.still };
  if (o.serve) { sh.add(draw({ ...who, kind: 'face', name: T > 1.4 ? 'Happy' : 'Bored', t, look: [-1, 0] })); return; }
  sh.add(draw(o.greet ? { ...who, ...hey(o, f.at) } : { ...who, ...play(f, 0), aim: [Math.sin(t * .4) * .5 - .3, .1] }));
}
// Somebody in the shop says hello back, the way your cat did. o.from is where your cat is.
const hey = (o, at) => other(o.hello) && o.from ? greets(o.hello, at, o.from, o.greet) : { kind: 'life', name: 'Wave', t: o.greet };
// Your cat says hello, to the keeper or with front to the customer.
function hello(sh, o, draw) { const s = SHOPS[o.name], me = { cat: o.cat, fit: o.fit, still: o.still }; sh.add(draw({ ...me, ...(other(o.hello) ? greets(o.hello, o.at, o.front ? guest(s, o.day || 0).at : s.keeper.at, o.t || 0) : { kind: 'life', name: 'Wave', t: o.t || 0 }) })); }
// Your cat at the counter: it says what it would like, and is handed it. Drawn round its own feet.
function order(sh, o, draw) {
  const s = SHOPS[o.name], t = o.t || 0, [x, y, k] = s.order, me = { cat: o.cat, fit: o.fit, still: o.still };
  if (t < 2) { sh.add(draw({ ...me, kind: 'life', name: 'Talk', t })); return; }
  if (t >= LONG) { sh.add(draw({ ...me, kind: 'life', name: 'Wave', t: t - LONG + .3 })); return; }
  const to = [(s.hand[0] - x) / k, (s.hand[1] - y) / k], u = t - 2, slide = ease(span(u, .55, 1.15));
  sh.add(draw({ ...me, kind: 'life', name: 'Take', t: u, to, item: o.item })); if (u < 1.45) put(sh, lerp(to[0] + 60, to[0] + 10, slide), lerp(to[1] + 14, to[1] + 14, slide) - Math.sin(slide * Math.PI) * 12, .8 * ease(span(u, .1, .5)) + .001, () => Food.draw(sh, o.item));
}
root.Shops = { room, staff, order, hello, SHOPS, claw: (sh, o) => o.part === 'whole' ? machineWithToys(sh, 0, 0, 1) : CLAW[o.part](sh, o), clawParts: ['whole', ...Object.keys(CLAW)],
  lists: () => ({ claw: [-136.2, 8, .92], glass: [GLASS[0], GLASS[1], GLASS[2] - GLASS[0], GLASS[3] - GLASS[1]], pen: { wall: WALL, high: PEN, home: HOME_X }, names: Object.keys(SHOPS), long: LONG, home: HOME, shops: Object.entries(SHOPS).map(([name, s]) => ({ name, place: s.place, sight: s.sight, door: s.door, order: s.order || [], seat: s.seat || [], game: !!s.game, machine: s.machine || [], play: s.play || [], keeper: s.keeper.cat, keeperAt: s.keeper.at, menu: Object.entries(s.menu).map(([n, price]) => ({ name: n, price, x: s.stock[n][0] + (s.stock === BOARD ? 14 : 0), y: s.stock === BOARD ? -256 : -53 })), guests: s.guests.map(g => g.at) })) }) };
})(typeof module !== 'undefined' ? module.exports : window);
