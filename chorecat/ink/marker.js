// The Marker cat: expressions, actions, outfits and coats. Uses the pen engine in ink.js.
// Marker.face(name, t, cat, outfit) and Marker.action(name, t, cat, outfit) return SVG markup.
(function (root) {
'use strict';
const Ink = root.Ink || require('./ink.js').Ink, K = Ink.kit;
const { TAU, lerp, clamp, ease, span, curve, flat, poly, ring, rotAt, noodle, limb, Sheet, f1 } = K;
const INK = '#151515', PINK = '#f6a2b4';
const B = { ...Ink.STYLES.B, id: 'B', pen: { ...Ink.STYLES.B.pen, w: 2.4, tint: 1.45 } };   // w: how thick the black outline is. tint: how much thicker coloured lines are than black ones
let BODY = B.head;   // swapped for fluffy cats while they are being drawn
const SH = [[-57, -64], [57, -64]], REST = [[-68, -33], [68, -33]];   // shoulders and resting paws, mirrored so both arms hang the same way
const bump = (t, a, b) => Math.sin(span(t, a, b) * Math.PI);

// ---------- cats ----------
const sides = c => sh => {
  sh.fill([[-130, -250], [-30, -210, 1], [-18, -176], [-34, -146], [-70, -124], [-130, -118]], c);
  sh.fill([[130, -260], [22, -210, 1], [18, -172], [38, -142], [76, -122], [130, -120]], c);
};
const patch = c => sh => sh.fill([[40, -10], [44, -52], [76, -72], [120, -60], [110, 0]], c);
const stripes = c => sh => {
  [[-26, 16], [0, 22], [26, 16]].forEach(([x, l]) => sh.line([[x, -204], [x * .92, -200 + l]], { col: c, w: 1.7 }));
  [-88, -66, -44].forEach(y => { sh.line([[-104, y - 4], [-84, y + 2], [-70, y]], { col: c, w: 1.7 }); sh.line([[106, y - 4], [88, y + 2], [74, y]], { col: c, w: 1.7 }); });
};
const muzzle = (c, y = -106) => sh => sh.fill([[-30, y - 8], [8, y - 22], [46, y - 8], [52, y + 6], [38, y + 17], [8, y + 21], [-24, y + 17], [-36, y + 6]], c);
const CATS = {
  Marmalade: { collar: '#e2402f', base: '#fff6e6', coat: '#f39b3d', dark: '#d97a1f', eye: '#ffd84a', stache: '#f39b3d', armR: 1, draw: [sides('#f39b3d'), patch('#f39b3d')] },
  Tuxedo: { collar: '#e2402f', base: '#fffdf8', coat: '#54535f', dark: '#3c3b45', eye: '#c4dc6a', armR: 1, armL: 1, draw: [sides('#54535f'), sh => { sh.fill([[-130, -150], [-60, -130], [-44, -80], [-58, -10], [-130, 0]], '#54535f'); sh.fill([[130, -150], [74, -128], [50, -80], [62, -10], [130, 0]], '#54535f'); }] },
  Tabby: { collar: '#3aa39a', base: '#c3b3a2', coat: '#c3b3a2', dark: '#8d7866', eye: '#a9d45c', tip: '#8d7866', armR: 1, armL: 1, paws: '#fff8ee', draw: [stripes('#8d7866'), muzzle('#fff8ee'), sh => sh.fill([[-34, -66], [8, -72], [46, -66], [54, -10], [-44, -10]], '#fff8ee')] },
  Calico: { collar: '#5a8dee', base: '#fffaf0', coat: '#f0a04b', dark: '#c97627', eye: '#ffd84a', lids: ['#5a5560', '#f0a04b'], armL: 1, armLc: '#5a5560', draw: [sh => { sh.fill([[-130, -250], [-20, -216, 1], [-6, -178], [-14, -140], [-60, -112], [-130, -110]], '#5a5560'); sh.fill([[130, -260], [30, -210, 1], [8, -168], [36, -126], [80, -118], [130, -128]], '#f0a04b'); }, patch('#5a5560'), sh => sh.fill([[-110, -56], [-74, -58], [-62, -36], [-80, -8], [-120, -10]], '#f0a04b')] },
  Siamese: { collar: '#ef7fa3', base: '#f6e9d4', coat: '#7b5d50', dark: '#5f4539', eye: '#8fd0f0', tip: '#7b5d50', lids: ['#a88672', '#a88672'], paws: '#7b5d50', draw: [sh => { sh.fill([[-60, -176], [8, -190], [72, -178], [82, -136], [56, -102], [8, -92], [-42, -102], [-68, -134]], '#a88672'); sh.fill([[-100, -250, 1], [-40, -206, 1], [-60, -192], [-100, -186, 1]], '#7b5d50'); sh.fill([[100, -260, 1], [36, -204, 1], [58, -190], [106, -186, 1]], '#7b5d50'); }] },
  Ragdoll: {
    collar: '#8f78d6', base: '#fffaf1', coat: '#8f8078', dark: '#74665f', eye: '#7cc4f2', tip: '#8f8078', tailW: [30, 34], plainTail: 1,
    body: [[-82, -36], [-95, -72], [-112, -82, 1], [-99, -96], [-116, -110, 1], [-98, -122], [-94, -168], [-92, -232, 1], [-52, -198, 1], [0, -196], [46, -199, 1], [84, -238, 1], [94, -166], [99, -122], [117, -110, 1], [101, -96], [114, -80, 1], [98, -70], [88, -34], [48, -20], [0, -18], [-50, -20]],
    draw: [sh => {
      sh.fill([[-130, -260], [-34, -206, 1], [-20, -184], [-6, -160], [-20, -128], [-56, -112], [-86, -124], [-130, -150]], '#8f8078'); sh.fill([[130, -260], [34, -206, 1], [32, -184], [20, -160], [36, -128], [72, -112], [92, -124], [130, -150]], '#8f8078');
      [[-86, -232, -56, -196], [80, -238, 52, -196]].forEach(([a, b, c, d]) => sh.fill([[a, b + 14, 1], [c, d - 4, 1], [a * .98, d + 8, 1]], '#f3b9b4'));
      sh.fill([[-74, -30], [-98, -52], [-120, -40], [-110, -8], [-70, -10]], '#e6dbcf'); sh.fill([[76, -30], [98, -54], [120, -40], [110, -8], [70, -10]], '#e6dbcf');
      [[-84, -92], [-80, -76], [88, -92], [84, -76]].forEach(([x, y]) => sh.line([[x - 6, y - 3], [x, y + 3], [x + 6, y - 2]], { col: '#d9ccbd', w: 1 }));
    }],
  },
  Soot: { collar: '#ffcf3f', base: '#64626f', coat: '#64626f', dark: '#4b4954', eye: '#ffd84a', tip: '#64626f', armR: 1, armL: 1, draw: [] },
};

// ---------- made-up coats ----------
// paint({ fur, pattern, a, b, eye, collar }) builds a cat in any colours. a and b are the pattern colours.
const HUES = { Cream: '#fff6e6', Yellow: '#ffd45e', Orange: '#f6a04a', Coral: '#ff8f80', Pink: '#ffb6d0', Magenta: '#ea5f9e', Lilac: '#cfbbf3', Purple: '#9b73dc', Navy: '#5b66a6', Blue: '#5b93f0', Sky: '#a9d9f6', Mint: '#a6e2c8', Green: '#62b872', Grey: '#75737f' };
const SPOTS = [[-72, -207, 9], [-83, -178, 6], [-46, -189, 6], [-14, -187, 7], [16, -189, 4], [46, -189, 7], [75, -209, 9], [85, -178, 6], [-80, -142, 9], [-62, -114, 6], [84, -142, 9], [68, -113, 6], [-88, -110, 4], [93, -112, 4], [-78, -58, 9], [-40, -54, 7], [-16, -38, 6], [28, -46, 9], [54, -58, 5], [82, -56, 9], [-56, -30, 6], [4, -28, 5], [50, -28, 6], [82, -30, 6], [-86, -34, 5]];
const wave = (y, amp, bottom) => { const p = [[-150, y, 0]]; for (let x = -120; x <= 150; x += 30) p.push([x, y + ((x / 30) % 2 ? amp : -amp)]); return p.concat([[150, bottom, 1], [-150, bottom, 1]]); };
const spotted = shape => (a, b) => ({
  draw: [sh => SPOTS.forEach(([x, y, q], i) => shape(sh, x, y, q, i % 3 === 1 ? b : a, i))],
  armMarks: (sh, m) => { shape(sh, m[3][0], m[3][1], 4.5, a, 1); shape(sh, m[6][0], m[6][1], 3.5, b, 2); },
  tailMarks: (sh, m) => { for (let i = 5, k = 0; i < m.length - 4; i += 8, k++) shape(sh, m[i][0], m[i][1], 5, k % 2 ? b : a, k); },
});
const PATTERNS = {
  Plain: () => ({}),
  Dots: spotted((sh, x, y, q, c) => sh.blob(x, y, q, q, c)),
  Stars: spotted((sh, x, y, q, c, i) => sh.fill(rotAt(star(0, 0, q * 1.35), x, y, i * .5), c)),
  Hearts: spotted((sh, x, y, q, c) => sh.fill(heart(x, y, q * 1.25), c)),
  Patches: (a, b) => ({
    lids: [a, b], armLc: b, tip: a,
    draw: [sh => {
      sh.fill([[-130, -250], [-24, -214, 1], [-4, -182], [-6, -150], [-30, -122], [-66, -116], [-86, -130], [-130, -126]], a); sh.fill([[130, -260], [40, -206, 1], [18, -176], [22, -146], [48, -122], [78, -128], [130, -140]], b);
      sh.fill([[-110, -62], [-70, -66], [-52, -46], [-66, -24], [-110, -14]], b); sh.fill([[20, -10], [26, -44], [52, -58], [78, -42], [120, -50], [110, 0]], a); sh.fill([[-24, -44], [-8, -52], [8, -42], [0, -30], [-18, -32]], a);
    }],
  }),
  Stripes: (a, b) => ({
    dark: a,
    draw: [sh => {
      [[-30, 14, a], [-14, 22, b], [2, 26, a], [18, 22, b], [34, 14, a]].forEach(([x, l, c]) => sh.line([[x, -204], [x * .92, -198 + l]], { col: c, w: 2 }));
      [-184, -160, -136, -112, -60, -40].forEach((y, i) => { const c = i % 2 ? b : a, l = y < -100 ? 16 : 30; sh.line([[-106, y - 5], [-88, y + 1], [-88 + l, y - 1]], { col: c, w: 2.2 }); sh.line([[108, y - 5], [92, y + 1], [92 - l, y - 1]], { col: c, w: 2.2 }); });
    }],
    armMarks: (sh, m, nn) => [3, 5].forEach((i, k) => sh.line([[m[i][0] + nn[i][0] * 12, m[i][1] + nn[i][1] * 12], [m[i][0] - nn[i][0] * 12, m[i][1] - nn[i][1] * 12]], { col: k ? b : a, w: 1.4 })),
  }),
  Mask: (a, b) => ({ lids: [a, a], stache: b, dark: a, armRc: a, tailCol: a, draw: [sides(a), patch(a)] }),
  'Half and half': (a, b) => ({ lids: [null, a], armRc: a, tip: a, draw: [sh => { sh.fill([[8, -300, 1], [8, -196], [-2, -176], [14, -154], [2, -130], [12, -108], [-2, -84], [12, -58], [0, -34], [10, 10, 1], [200, 10, 1], [200, -300, 1]], a); sh.fill([[-110, -60], [-74, -62], [-60, -40], [-74, -20], [-110, -14]], b); }] }),
  Dipped: (a, b) => ({ paws: a, tip: a, dark: b, draw: [sh => { sh.fill(wave(-52, 6, 40), b); sh.fill(wave(-36, 6, 40), a); sh.fill([[-130, -260, 1], [-20, -260, 1], [-58, -198], [-76, -192], [-130, -186, 1]], a); sh.fill([[130, -270, 1], [20, -260, 1], [54, -199], [74, -194], [130, -186, 1]], a); }], tailMarks: () => {} }),
  Bands: (a, b) => ({ armRc: a, armLc: a, paws: b, tip: b, dark: a, draw: [sh => { sh.fill(wave(-126, 7, 40), a); sh.fill(wave(-54, 7, 40), b); }] }),
};
function paint({ fur, pattern, a, b, eye = '#ffd84a', collar = '#e2402f' }) {
  const p = (PATTERNS[pattern] || PATTERNS.Plain)(a, b);
  const c = { base: fur, coat: p.tailCol || fur, dark: p.dark || a, eye, collar, tip: p.tip || fur, armL: 1, armR: 1, armLc: p.armLc || fur, armRc: p.armRc || fur, draw: p.draw || [], stache: p.stache, armMarks: p.armMarks, tailMarks: p.tailMarks, painted: 1 };
  c.lids = p.lids ? p.lids.map(l => l || fur) : [fur, fur]; if (p.paws) c.paws = p.paws; if (pattern === 'Plain') c.plainTail = 1;
  return c;
}
const heart = (x, y, r) => [[x, y + r, 1], [x - r * .95, y - r * .05], [x - r * .85, y - r * .75], [x - r * .3, y - r * .8], [x, y - r * .35, 1], [x + r * .3, y - r * .8], [x + r * .85, y - r * .75], [x + r * .95, y - r * .05]];
const star = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, 1]; });
const H = HUES;
const FUNKY = {
  Blueberry: { fur: H.Cream, pattern: 'Dots', a: H.Blue, b: H.Sky, eye: '#ffd84a', collar: H.Yellow },
  Plum: { fur: '#fffaf5', pattern: 'Patches', a: H.Purple, b: H.Lilac, eye: '#ffd84a', collar: H.Magenta },
  Grape: { fur: H.Cream, pattern: 'Mask', a: H.Purple, b: H.Lilac, eye: '#a6e27a', collar: H.Yellow },
  Watermelon: { fur: H.Coral, pattern: 'Stripes', a: H.Green, b: H.Mint, eye: '#fff2a8', collar: H.Green },
  Bubblegum: { fur: H.Pink, pattern: 'Hearts', a: H.Magenta, b: '#ffffff', eye: '#8fd8f5', collar: '#ffffff' },
  Galaxy: { fur: H.Navy, pattern: 'Stars', a: H.Yellow, b: H.Pink, eye: '#c9a8ff', collar: H.Magenta },
  'Odd socks': { fur: H.Yellow, pattern: 'Half and half', a: H.Sky, b: H.Coral, eye: '#ffffff', collar: H.Purple },
  Popsicle: { fur: H.Sky, pattern: 'Dipped', a: H.Magenta, b: H.Yellow, eye: '#fff2a8', collar: '#ffffff' },
  Sorbet: { fur: H.Yellow, pattern: 'Bands', a: H.Coral, b: H.Magenta, eye: '#b8f0dc', collar: H.Mint },
};
Object.entries(FUNKY).forEach(([n, o]) => { CATS[n] = paint(o); });
CATS.Confetti = { ...paint({ fur: '#fffdf8', pattern: 'Dots', a: H.Blue, b: H.Coral, eye: '#a6e27a', collar: H.Blue }), draw: [sh => { const k = [H.Blue, H.Coral, H.Yellow, H.Green, H.Purple]; SPOTS.forEach(([x, y, q], i) => sh.blob(x, y, q, q, k[i % 5])); }] };

// ---------- eyes and mouths ----------
const EXPR = {
  Bored: { eye: { lid: .42 }, m: 'frown' },
  Happy: { eye: 'arc', m: 'grin', blush: 1 },
  Smug: { eye: { lid: .5, look: [1, 0] }, m: 'smirk' },
  Angry: { eye: { lid: .36, tilt: 13, p: [7, 9] }, m: 'shout', fx: 'vein' },
  Shocked: { eye: { lid: 0, p: [4, 5], big: 1.14 }, m: 'o', fx: 'jolt' },
  Begging: { eye: { lid: 0, p: [18, 19], big: 1.1, shine: 1, look: [0, -.25] }, m: 'tiny', blush: 1 },
  'In love': { eye: 'heart', m: 'smile', fx: 'hearts', blush: 1 },
  Crying: { eye: { lid: .16, tilt: -9, p: [13, 14], shine: 1 }, m: 'wobble', fx: 'tears' },
  Suspicious: { eye: [{ lid: .44, low: .24, look: [.45, -.1] }, { lid: .2, look: [.6, .1] }], m: 'flat' },
  Dizzy: { eye: 'spiral', m: 'wavy' },
  Asleep: { eye: 'shut', m: 'drool', fx: 'zzz' },
  Blep: { eye: [{ lid: .3, look: [.75, .2] }, { lid: .3, look: [-1.3, .2] }], m: 'tongue' },
  Laughing: { eye: 'squeeze', m: 'laugh', fx: 'giggle', blush: 1 },
  Wink: { eye: [{ lid: .2, p: [11, 14] }, 'arc'], m: 'smile', fx: 'twinkle', blush: 1 },
  Starstruck: { eye: 'star', m: 'grin', fx: 'sparkle', blush: 1 },
  Hungry: { eye: { lid: 0, p: [15, 17], big: 1.08, shine: 1, look: [.2, .5] }, m: 'lick', fx: 'fish' },
  Embarrassed: { eye: { lid: .3, p: [9, 11], look: [-1, .5] }, m: 'wobble', fx: 'flush' },
  Sulking: { eye: { lid: .46, tilt: 8, look: [-1.1, 0] }, m: 'pout', fx: 'huff' },
  Confused: { eye: [{ lid: 0, p: [6, 8], big: 1.12 }, { lid: .46, p: [7, 9] }], m: 'skew', fx: 'question' },
  Nervous: { eye: { lid: 0, p: [6, 7], look: t => [Math.sin(t * 5) > 0 ? .9 : -.9, 0] }, m: 'teeth', fx: 'sweat' },
  Disgusted: { eye: { lid: .5, tilt: -7, low: .14, look: [-.6, 0] }, m: 'bleh', fx: 'queasy' },
  Yawning: { eye: 'shut', m: 'yawn', fx: 'tear' },
  'Worn out': { eye: { lid: .74, look: [0, .6] }, m: 'o', fx: 'soul' },
  Cool: { eye: { lid: .42 }, m: 'smirk', fx: 'shades' },
};
const EXTRA = { Nibble: { eye: { lid: .42 }, m: 'o' }, Sipping: { eye: { lid: .42 }, m: 'none' }, Strain: { eye: 'squeeze', m: 'teeth', fx: 'sweat' }, Wow: { eye: { lid: 0, p: [15, 16], big: 1.12, shine: 1, look: [.1, -.6] }, m: 'grin', blush: 1 }, Calm: { eye: 'shut', m: 'smile' }, Slurp: { eye: { lid: .42 }, m: 'none' }, Fierce: { eye: { lid: .3, tilt: 9, look: [.8, 0] }, m: 'frown' }, Yell: { eye: { lid: .3, tilt: 9, look: [.8, 0] }, m: 'shout' }, Peek: { eye: { lid: .12, p: [7, 9], look: [.7, .1] }, m: 'none' } };

function eye(sh, c, x, y, rx, ry, e, i, look) {
  const d = i ? 1 : -1, L = o => sh.line(o, { w: 1.15 });
  if (e === 'arc') return L([[x - 19, y + 8], [x - 10, y - 6], [x, y - 10], [x + 10, y - 6], [x + 19, y + 8]]);
  if (e === 'shut') { L([[x - 20, y], [x - 10, y + 8], [x, y + 10], [x + 10, y + 8], [x + 20, y]]); return; }
  if (e === 'squeeze') return L([[x - 14 * d * -1, y - 11], [x - 12 * d, y, 1], [x + 14 * d, y + 11]]);
  if (e === 'heart') return sh.shape(heart(x, y, 24), '#ef4a5e');
  if (e === 'star') return sh.shape(star(x, y, 27 + Math.sin(look[2] * 6) * 2), '#ffd84a');
  const big = (typeof e === 'object' && e.big) || 1, r = ring(x, y, rx * big, ry * big, 0, 12);
  sh.fill(r, e === 'spiral' ? '#fff' : c.eye);
  if (e === 'spiral') { const p = []; for (let k = 0; k < 26; k++) { const a = k * .62 + look[2] * 5, q = k * .82; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } sh.line(p, { w: .75 }); return sh.line(r, { closed: true }); }
  const lk = typeof e.look === 'function' ? e.look(look[2]) : e.look || look, [pw, ph] = e.p || [9, 13], lid = Math.max(e.lid, look[3] || 0);
  sh.inside(r, () => {
    const px = x + lk[0] * 11 + (e.p ? 0 : 3), py = y + (e.lid > .2 ? 4 : 1) + lk[1] * 9;
    sh.blob(px, py, pw, ph, INK); if (pw > 6) sh.dot(px + pw * .33, py - ph * .4, Math.max(2.6, pw * .28), '#fff'); if (e.shine) sh.dot(px - pw * .35, py + ph * .4, pw * .16, '#fff');
    const H = ry * big, W = rx * big, ly = y - H + H * 2 * lid, tl = (e.tilt || 1) * (i ? -1 : 1), col = c.lids ? c.lids[i] : c.coat;
    if (lid) { sh.fill([[x - W - 6, y - H - 12, 1], [x + W + 6, y - H - 12, 1], [x + W + 6, ly + tl, 1], [x - W - 6, ly - tl, 1]], col); sh.line([[x - W - 2, ly - tl], [x + W + 2, ly + tl]]); }
    if (e.low) { const by = y + H - H * 2 * e.low; sh.fill([[x - W - 6, by, 1], [x + W + 6, by, 1], [x + W + 6, y + H + 8, 1], [x - W - 6, y + H + 8, 1]], col); sh.line([[x - W - 2, by], [x + W + 2, by]]); }
  });
  sh.line(r, { closed: true });
}
function mouth(sh, m, x, y, t) {
  const L = (p, w = .85) => sh.line(p, { w });
  const stem = (d = 9) => L([[x, y], [x, y + d]]);
  if (m === 'none') return;
  if (m === 'grin' || m === 'shout') {
    const s = m === 'shout' ? 1.1 + .12 * Math.sin(t * 22) : 1, top = m === 'grin' ? 3 : 6;
    const p = [[x - 19, y + top, 1], [x, y + 7], [x + 19, y + top, 1], [x + 13, y + 20 * s], [x, y + 26 * s], [x - 13, y + 20 * s]];
    sh.fill(p, '#7a1f2b'); sh.inside(p, () => { sh.blob(x, y + 26 * s, 11, 8, '#f28a97'); if (m === 'shout') [-11, 11].forEach(q => sh.fill([[x + q - 5, y + 2, 1], [x + q + 5, y + 2, 1], [x + q, y + 14, 1]], '#fff')); }); return sh.line(p, { closed: true, w: .85 });
  }
  if (m === 'laugh' || m === 'yawn') {
    const y0 = m === 'yawn', k = y0 ? .55 + .45 * Math.sin(t * 1.6) ** 2 : 1 + .1 * Math.sin(t * 18), w = y0 ? 17 : 25, h = (y0 ? 40 : 32) * k;
    const p = y0 ? [[x - w * .7, y + 7], [x, y + 3], [x + w * .7, y + 7], [x + w, y + h * .55], [x, y + h + 4], [x - w, y + h * .55]] : [[x - w, y + 1, 1], [x, y + 6], [x + w, y + 1, 1], [x + w * .72, y + h * .7], [x, y + h], [x - w * .72, y + h * .7]];
    sh.fill(p, '#7a1f2b'); sh.inside(p, () => { sh.blob(x, y + h, w * .7, h * .34, '#f28a97'); [-w * .5, w * .5].forEach(q => sh.fill([[x + q - 5, y + 1, 1], [x + q + 5, y + 1, 1], [x + q, y + 15, 1]], '#fff')); }); return sh.line(p, { closed: true, w: .85 });
  }
  if (m === 'bleh') { sh.shape([[x - 17, y + 21, 1], [x - 9, y + 10], [x, y + 7], [x + 9, y + 10], [x + 17, y + 21, 1], [x, y + 17]], '#7a1f2b', { w: .85 }); sh.shape([[x - 8, y + 16, 1], [x + 8, y + 16, 1], [x + 9, y + 29], [x, y + 35], [x - 9, y + 29]], '#f28a97', { w: .8 }); L([[x, y + 19], [x, y + 27]], .55); return; }
  if (m === 'teeth') { const p = [[x - 20, y + 6], [x, y + 3], [x + 20, y + 6], [x + 20, y + 18], [x, y + 20], [x - 20, y + 18]]; sh.shape(p, '#fff', { w: .85 }); L([[x - 20, y + 12], [x + 20, y + 12]], .55);[-10, 0, 10].forEach(q => L([[x + q, y + 5], [x + q, y + 19]], .55)); return; }
  if (m === 'o') { stem(5); return sh.oval(x, y + 15, 8, 10, '#7a1f2b', { w: .85 }); }
  stem(m === 'tiny' ? 6 : 9); const b = y + 9;
  if (m === 'frown') return L([[x - 13, b + 6], [x - 6, b + 1], [x, b], [x + 6, b + 1], [x + 13, b + 6]]);
  if (m === 'tiny') return L([[x - 6, y + 9], [x, y + 6], [x + 6, y + 9]]);
  if (m === 'skew') return L([[x - 14, b + 5], [x - 4, b - 1], [x + 5, b + 4], [x + 15, b - 2]]);
  if (m === 'pout') { L([[x - 7, b + 4], [x, b], [x + 7, b + 4]]); [-1, 1].forEach(d => L([[x + d * 56, b - 12], [x + d * 64, b + 1], [x + d * 54, b + 13]], .8)); return; }
  if (m === 'flat') return L([[x - 13, b + 2], [x + 14, b - 1]]);
  if (m === 'smirk') return L([[x - 10, b + 3], [x, b + 2], [x + 10, b - 1], [x + 19, b - 9]]);
  if (m === 'wobble' || m === 'wavy') { const p = []; for (let k = -3; k <= 3; k++) p.push([x + k * 6, b + 3 + (k % 2 ? -3 : 3) * (m === 'wobble' ? Math.sin(t * 16) * .5 + .7 : 1)]); return L(p); }
  if (m === 'tongue') { sh.shape([[x - 7, b + 3, 1], [x + 9, b + 3, 1], [x + 9, b + 16], [x + 1, b + 22], [x - 7, b + 16]], '#f28a97', { w: .8 }); L([[x + 1, b + 5], [x + 1, b + 14]], .55); }
  if (m === 'lick') { const k = Math.sin(t * 5) * 3; sh.shape([[x + 4, b + 2, 1], [x + 18, b - 3, 1], [x + 27 + k, b - 8], [x + 24 + k, b - 15], [x + 13, b - 11]], '#f28a97', { w: .8 }); sh.shape([[x - 13, b + 1, 1], [x - 8, b + 14], [x - 13, b + 20 + k], [x - 18, b + 14]], '#bfe6f7', { w: .55 }); }
  L([[x - 16, b - 3], [x - 9, b + 4], [x, b], [x + 9, b + 4], [x + 16, b - 3]]);   // cat smile
  if (m === 'drool') { const k = (Math.sin(t * 2) + 1) / 2; sh.shape([[x + 13, b + 1, 1], [x + 17, b + 10 + k * 8], [x + 13, b + 15 + k * 9], [x + 9, b + 10 + k * 8]], '#bfe6f7', { w: .55 }); }
}
const spark = (sh, x, y, r) => r > 1 && sh.shape([[x, y - r, 1], [x + r * .25, y - r * .25], [x + r, y, 1], [x + r * .25, y + r * .25], [x, y + r, 1], [x - r * .25, y + r * .25], [x - r, y, 1], [x - r * .25, y - r * .25]], '#ffd84a', { w: .55 });
const drop = (sh, x, y, r) => sh.shape([[x, y - r * 1.7, 1], [x + r, y], [x, y + r], [x - r, y]], '#a9def5', { w: .6 });
const FX = {
  vein(sh, t) { const k = 1 + .12 * Math.sin(t * 12), x = 108, y = -218; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => sh.line([[x + a * 4 * k, y + b * 15 * k], [x + a * 5 * k, y + b * 5 * k], [x + a * 15 * k, y + b * 4 * k]], { col: '#e2402f', w: 1.2 })); },
  jolt(sh) { [[-34, -218, -40, -244], [0, -216, 0, -248], [34, -218, 42, -246]].forEach(([a, b, c, d]) => sh.line([[a, b], [c, d]], { w: 1.1 })); },
  hearts(sh, t) { [[-116, 0, 9], [112, .45, 11], [96, .8, 7]].forEach(([x, o, r]) => { const k = (t / 1.6 + o) % 1; sh.add(`<g opacity="${f1(1 - k * k)}">`); sh.shape(heart(x + Math.sin(k * 7) * 6, -170 - k * 70, r), '#ef4a5e', { w: .7 }); sh.add('</g>'); }); },
  tears(sh, t) { [-32, 46].forEach((x, i) => { sh.fill([[x - 7, -128, 1], [x + 7, -128, 1], [x + 9, -70], [x + 8, -24, 1], [x - 8, -24, 1], [x - 9, -70]], '#a9def5');[-7, 7].forEach(q => sh.line([[x + q, -127], [x + q * 1.25, -70], [x + q * 1.15, -26]], { w: .6 })); const k = (t * 1.6 + i * .5) % 1; sh.line([[x, -120 + k * 80], [x, -106 + k * 80]], { col: '#fff', w: .8 }); }); },
  zzz(sh, t) { [0, .33, .66].forEach(o => { const k = (t / 2.4 + o) % 1, s = 6 + k * 11, x = 92 + k * 42, y = -186 - k * 62; sh.add(`<g opacity="${f1(Math.min(1, (1 - k) * 2.5))}">`); sh.line([[x - s, y - s, 1], [x + s, y - s, 1], [x - s, y + s, 1], [x + s, y + s]], { w: .95 }); sh.add('</g>'); }); },
  giggle(sh, t) { [-1, 1].forEach((d, i) => { const k = (t * 2 + i * .5) % 1; drop(sh, 6 + d * (66 + k * 34), -150 - Math.sin(k * 2.6) * 26 + k * 14, 6); }); },
  twinkle(sh, t) { const k = (t * .8) % 1; spark(sh, 76 + k * 40, -160 - k * 30, 13 * Math.sin(k * Math.PI)); },
  sparkle(sh, t) { [[-116, -214, 0], [118, -190, .4], [0, -228, .7], [-118, -120, .55]].forEach(([x, y, o]) => spark(sh, x, y, 4 + 10 * Math.abs(Math.sin((t + o * 3) * 2.4)))); },
  fish(sh, t) { const y = -232 + Math.sin(t * 3) * 3; sh.add(`<g transform="translate(-4 ${f1(y)}) scale(.8)">`); K.fish(sh, B, 0, 0, Math.sin(t * 3) * .1); sh.add('</g>'); },
  flush(sh) { [-54, 70].forEach(x => { sh.blob(x, -118, 17, 10, '#f78f84'); [-7, 0, 7].forEach(q => sh.line([[x + q + 2, -123], [x + q - 2, -113]], { col: '#d9534f', w: .6 })); }); drop(sh, 74, -186, 7); },
  huff(sh, t) { const k = (t * .9) % 1; sh.add(`<g opacity="${f1(1 - k * k)}">`); puff(sh, 116 + k * 20, -96 - k * 8, 9 + k * 6); sh.add('</g>'); },
  question(sh, t) { const x = 116, y = -212 + Math.sin(t * 4) * 4; sh.line([[x - 9, y - 12], [x - 2, y - 21], [x + 9, y - 15], [x + 6, y - 4], [x, y + 3], [x, y + 10]], { w: 1.5 }); sh.dot(x, y + 20, 4); },
  queasy(sh, t) { [[-28, 0], [2, 1.4], [32, 2.8]].forEach(([x, o]) => { const w = Math.sin(t * 4 + o) * 4; sh.line([[x + w, -208], [x - w, -218], [x + w, -228], [x - w, -240]], { col: '#7fa650', w: 1.1 }); }); [-54, 70].forEach(x => sh.blob(x, -116, 15, 10, '#b5cf7a')); },
  tear(sh, t) { drop(sh, 68, -136 + Math.sin(t * 2) * 2, 6); },
  soul(sh, t) { const k = Math.sin(t * 2), x = 126 + k * 3, y = -196 + k * 5; sh.line([[17, -102], [58, -96 + k * 3], [128, -122], [128 + k * 3, -166 + k * 5]], { w: .7, col: '#8b8f98' }); sh.shape([[x - 20, y - 12], [x - 20, y - 34, 1], [x - 7, y - 23, 1], [x + 7, y - 23, 1], [x + 20, y - 34, 1], [x + 20, y - 12], [x + 12, y + 14], [x + 2, y + 32, 1], [x - 12, y + 14]], '#f4f8fb', { w: .8 }); [-7, 7].forEach(q => sh.line([[x + q - 4, y - 8], [x + q, y - 5], [x + q + 4, y - 8]], { w: .7 })); sh.dot(x, y + 2, 2.4); },
  shades(sh, t) { const g = [[-62, -178, 1], [4, -176, 1], [4, -142], [-18, -124], [-48, -128]], h = [[12, -178, 1], [78, -182, 1], [70, -136], [44, -124], [18, -138]]; sh.line([[-94, -168], [-58, -172]], { w: 1.2 }); sh.line([[74, -175], [96, -172]], { w: 1.2 }); sh.line([[0, -170], [16, -171]], { w: 1.8 }); [g, h].forEach(p => { sh.fill(p, '#26242c'); sh.inside(p, () => { const x = -90 + ((t * 90) % 260); sh.line([[x, -176], [x - 22, -120]], { col: '#8d8a99', w: 1.6 }); }); sh.line(p, { closed: true }); }); },
  sweat(sh, t) { [[-112, 0], [116, .5]].forEach(([x, o]) => { const k = (t * 1.5 + o) % 1; drop(sh, x + Math.sign(x) * k * 14, -190 - Math.sin(k * Math.PI) * 26 + k * 30, 6); }); },
};
// Colour around the nose. at(a, b) places a point relative to the nose, k is the size of the marks.
// The two sides differ on purpose: matching round patches read as two dots, drooping ones as a goatee.
function muzzleMarks(sh, c, at) {
  const P = (...l) => sh.fill(l.map(([a, b]) => at(a, b)), c.stache), S = (...l) => l.forEach(([a, b, l2]) => sh.line([at(a, b), at(a + l2, b + (a < 0 ? 1.5 : 2))], { col: c.dark, w: .75 }));
  P([-1, 21], [-10, 14], [-24, 12], [-40, 17], [-48, 27], [-40, 36], [-24, 37], [-10, 32], [-1, 29]); P([2, 21], [8, 4], [18, 0], [25, 8], [40, 14], [52, 24], [46, 36], [28, 39], [12, 33], [2, 29]); S([-38, 21, 9], [-42, 28, 10], [-30, 32, 8], [28, 18, 9], [35, 26, 10], [24, 32, 9]);
}
function face(sh, c, name, t, x, y, look, noStache) {
  const E = EXPR[name] || EXTRA[name], es = Array.isArray(E.eye) ? E.eye : [E.eye, E.eye];
  if (c.stache && !noStache) muzzleMarks(sh, c, (a, b) => [x + a, y + b]);
  if (E.blush) [-1, 1].forEach(d => sh.blob(x + d * 62, y + 20, 11, 7, '#f7a08f'));
  eye(sh, c, x - 33, y - 8, 27, 24, es[0], 0, look); eye(sh, c, x + 29, y - 11, 25, 25, es[1], 1, look);
  sh.shape([[x - 9, y + 14, 1], [x + 9, y + 13, 1], [x + 1, y + 24, 1]], PINK, { w: .8 });
  mouth(sh, E.m, x + 1, y + 24, t);
  K.whiskers(sh, x, y + 20, 78, 40, .7);
}

// ---------- outfits ----------
const HOLE = ring(8, -126, 80, 62, 0, 14);
const suit = (col, deco) => (sh, M) => {
  const hole = HOLE.map(q => M(TURN.face(q))), h = flat(curve(hole, true));
  sh.inside(BODY.map(M), () => { sh.add(`<path fill-rule="evenodd" fill="${col}" d="M-400 -500L400 -500L400 100L-400 100Z${poly(h)}"/>`); if (deco) { const id = 'h' + Math.random().toString(36).slice(2); sh.add(`<clipPath id="${id}"><path clip-rule="evenodd" d="M-400 -500L400 -500L400 100L-400 100Z${poly(h)}"/></clipPath><g clip-path="url(#${id})">`); deco(sh, M); sh.add('</g>'); } });
  sh.line(hole, { closed: true });
};
// Clothes come in pieces: something for the head, the top half, the bottom half and the feet, one of each at a time, in any mix.
// suit: drawn on the body, under the face. wear: on top of the outline. back: behind the cat. hat: on top of the face. top: over the head.
// long: goes over the bottoms. whole: covers the haunches too when the cat sits. col: the cloth seen from behind, when the sleeves are not the same.
// x = 4 is the middle of the front; the neck is at about y = -88, the waist at -38.
const PIECES = (() => {
    const NECK = [[-140, -106, 1], [-60, -92], [4, -88], [68, -92], [148, -106, 1]], mir = p => p.map(([x, y, k]) => [8 - x, y, k]), both = f => { f(p => p); f(mir); };
    // Anything for the top half: it ends in a hem, with fur below, unless bottoms go over it. A coat goes all the way down.
    const top = (col, deco, coat) => (sh, M, t) => {
      const m = p => p.map(M), area = m([...NECK, ...(coat ? [[148, 0, 1], [-140, 0, 1]] : [[148, -29, 1], [4, -23], [-140, -29, 1]])]);
      sh.inside(BODY.map(M), () => { sh.fill(area, col); if (deco) sh.inside(area, () => deco(sh, m, t)); sh.line(area.slice(0, 5)); if (!coat) sh.line(area.slice(5)); });
    };
    const WAIST = [[-140, -40, 1], [4, -34], [148, -40, 1], [148, 0, 1], [-140, 0, 1]];
    const pants = (col, deco) => (sh, M) => { const m = p => p.map(M), P = m(WAIST); sh.inside(BODY.map(M), () => { sh.shape(P, col); if (deco) sh.inside(P, () => deco(sh, m)); }); };
    const pockets = col => (sh, m) => both(f => sh.line(m(f([[-44, -38], [-50, -27], [-78, -22]])), { col, w: .8 }));
    const string = col => (sh, m) => [-1, 1].forEach(d => sh.line(m([[4 + d * 2, -34], [4 + d * 7, -25], [4 + d * 5, -17]]), { col, w: .95 }));
    const crew = (sh, m, col) => sh.line(m([[-60, -85], [4, -81], [68, -85]]), { col, w: .8 });
    const ringOn = (m, nn, i, col, w, sh) => sh.line([[m[i][0] + nn[i][0] * 12, m[i][1] + nn[i][1] * 12], [m[i][0] - nn[i][0] * 12, m[i][1] - nn[i][1] * 12]], { col, w });
    const short = col => (sh, m, nn) => { sh.line(m.slice(0, 5), { col, w: 6, }); ringOn(m, nn, 4, INK, .9, sh); };
    const cuffs = col => (sh, m, nn) => ringOn(m, nn, 7, col, 1.8, sh);
    const points = (sh, m, col, d = 0) => both(f => sh.shape(m(f([[4, -84, 1], [-30, -97, 1], [-46, -86, 1], [-22, -66 + d, 1]])), col, { w: .85 }));   // shirt collar
    const button = (sh, m, x, y, col, q = 3) => { const p = m([[x, y]])[0]; sh.oval(p[0], p[1], q, q, col, { w: .5 }); };
    const flower = (sh, m, x, y, q, col, mid) => { const p = m([[x, y]])[0]; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; sh.dot(p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q, q * .72, col); } sh.dot(p[0], p[1], q * .55, mid); };
    const open = (col, line, edge) => (sh, M) => both(f => { // an open jacket, one front panel each side
      const m = p => f(p).map(M); sh.shape(m([[-92, -99], [-101, -84], [-103, -60], [-101, -34, 1], [-60, -28], [edge, -30, 1], [edge - 3, -60], [edge - 6, -90, 1]]), col); line(sh, m);
    });
    return {
    Hat: {
      'Green cap': { hat(sh, t, behind) {   // a baseball cap between the ears, with a fish on the badge. From behind there is a strap instead
        const P = [[-61, 6, 1], [-61, -20], [-46, -46], [-16, -59], [16, -59], [46, -46], [61, -20], [61, 6, 1], [0, -2]]; sh.fill(P, '#3fae62'); sh.inside(P, () => sh.fill([[38, -70], [80, -40], [80, 20], [44, 20], [50, -20]], '#2f9450')); sh.line(P, { closed: true });
        [-1, 1].forEach(d => sh.line([[d * 3, -59], [d * 27, -42], [d * 34, -4]], { w: .7, col: '#1f6e39' })); sh.oval(0, -60, 8, 4.5, '#2f9450', { w: .9 });
        if (behind) { sh.shape([[-20, 0, 1], [-19, -15], [0, -25], [19, -15], [20, 0, 1], [0, -2]], '#1f6e39', { w: .8 }); sh.shape([[-61, -7, 1], [0, -10], [61, -7, 1], [61, 6, 1], [0, 3], [-61, 6, 1]], '#2f9450', { w: .9 }); return; }
        sh.oval(0, -29, 19, 15, '#fffdf8', { w: .8 }); sh.fill([[-11, -29], [-3, -36], [6, -31], [13, -36, 1], [12, -22, 1], [6, -27], [-3, -22]], '#ff9a3c'); sh.dot(-5, -30, 1.7);
        const V = [[-63, 3, 1], [-34, -7], [0, -10], [34, -7], [63, 3, 1], [72, 17], [44, 21], [0, 17], [-44, 21], [-72, 17]]; sh.shape(V, '#2f9450'); sh.line([[-60, 12], [-32, 6], [0, 4], [32, 6], [60, 12]], { w: .7, col: '#7fd19a' });
      } },
      'Bobble hat': { tall: -272, hat(sh) {   // knitted, with a fold round the bottom and a woolly ball on top
        const P = [[-60, 2, 1], [-58, -28], [-40, -52], [0, -62], [40, -52], [58, -28], [60, 2, 1]]; sh.shape(P, '#5a8dee'); sh.inside(P, () => [-1, 1].forEach(d => sh.line([[-60, -26 + d * 5], [-30, -36 + d * 5], [0, -27 + d * 5], [30, -36 + d * 5], [60, -26 + d * 5]], { w: 1.5, col: d < 0 ? '#fff' : '#ffd84a' })));
        sh.shape([[-64, 8], [-66, -10], [-32, -18], [0, -20], [32, -18], [66, -10], [64, 8], [30, 1], [0, -1], [-30, 1]], '#fffdf8'); [-44, -22, 0, 22, 44].forEach(x => sh.line([[x, -14 + Math.abs(x) * .1], [x, -4 + Math.abs(x) * .1]], { w: .6, col: '#b9b4a8' }));
        sh.shape([[-19, -66], [-14, -80], [0, -86], [14, -80], [19, -66], [13, -54], [0, -50], [-13, -54]], '#fffdf8'); [[-6, -72], [6, -64], [4, -77]].forEach(([x, y]) => sh.line([[x - 3, y], [x + 3, y + 3]], { w: .6, col: '#b9b4a8' })); } },
      'Straw hat': { hat(sh) { sh.shape([[-100, 10], [-62, -6], [0, -12], [64, -6], [102, 10], [60, 18], [0, 20], [-60, 18]], '#f3d08a'); sh.shape([[-46, -4, 1], [-44, -34], [-22, -52], [4, -54], [28, -50], [46, -32], [47, -4, 1], [0, 2]], '#f3d08a'); sh.shape([[-47, -18, 1], [0, -12], [48, -18, 1], [47, -4, 1], [0, 2], [-46, -4, 1]], '#ff9d8a', { w: .85 }); } },
      Sweatband: { top(sh, M) { const m = p => p.map(M); sh.inside(BODY.map(M), () => { sh.shape(m([[-140, -192, 1], [4, -196], [148, -192, 1], [148, -176, 1], [4, -180], [-140, -176, 1]]), '#ffffff'); sh.line(m([[-140, -184], [4, -188], [148, -184]]), { col: '#ff7a59', w: 1 }); }); } },
      'Ninja headband': { top(sh, M, t, tilt) { const c = M([0, -182]); sh.add(`<g transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(tilt)})">`); K.band(sh, { cloth: '#5a8dee' }, BODY.map(q => [q[0], q[1] + 182, q[2]]), 0, Math.sin(t * 9) * 4); sh.add('</g>'); } },
      'Chef hat': { hat(sh) { K.chefHat(sh, { hatCol: '#fff' }, 0, 0, 1.12, 0); } },
      'Frog eyes': { hat(sh) { [-28, 28].forEach(x => { sh.oval(x, -12, 19, 18, '#8cc152'); sh.oval(x, -14, 11, 11, '#fff', { w: .8 }); sh.dot(x + 3, -13, 4.5); }); } },
      'Strawberry leaves': { hat(sh) { sh.shape([[-3, 4, 1], [-5, -24], [4, -36], [9, -30], [4, 2, 1]], '#5f9e3f'); sh.shape([[0, -10], [28, -12], [58, 10, 1], [30, 8], [22, 28, 1], [6, 10], [-10, 30, 1], [-22, 9], [-56, 14, 1], [-30, -10]], '#7cbb52'); } },
      'Bee feelers': { hat(sh) { [-1, 1].forEach(d => { sh.line([[d * 12, 2], [d * 16, -26], [d * 28, -42]]); sh.dot(d * 30, -46, 7); }); } },
      'Salmon slice': { hat(sh) { const p = [[-96, 24], [-98, -2], [-66, -26], [0, -34], [66, -28], [98, -4], [98, 24], [80, 32], [40, 12], [0, 8], [-40, 11], [-78, 32]]; sh.fill(p, '#ff8d62'); sh.inside(p, () => [-70, -34, 2, 38, 74].forEach(x => sh.line([[x + 16, -40], [x, -8], [x - 8, 40]], { col: '#ffd9c4', w: 2 }))); sh.line(p, { closed: true }); } },
      'Wizard hat': { tall: -322, hat(sh, t) { sh.shape([[-40, 0, 1], [-22, -46], [-6, -88], [24, -108 + Math.sin(t * 3) * 3, 1], [22, -80], [30, -40], [44, 0, 1]], '#6f5cc0'); sh.shape(star(4, -34, 12), '#ffd84a', { w: .6 }); sh.shape(star(12, -72, 7), '#ffd84a', { w: .5 }); sh.shape([[-76, 6], [-40, -8], [0, -12], [44, -8], [78, 4], [50, 14], [0, 16], [-50, 15]], '#6f5cc0'); } },
      'Pirate hat': {
    onFace: 1,
    top(sh, M) { const p = [[4, -186], [90, -198]].map(M); sh.line([M([-92, -166]), M([16, -172])]); sh.line([M([60, -168]), M([94, -184])]); sh.shape([[12, -176, 1], [38, -180], [66, -176, 1], [62, -146], [40, -130], [18, -144]].map(M), '#2d2b33'); },
    hat(sh) { sh.shape([[-86, 10], [-74, -16], [-40, -30], [-22, -52], [4, -58], [28, -50], [44, -30], [78, -16], [88, 10], [40, 0], [0, -3], [-40, 1]], '#3b3843'); sh.oval(2, -30, 10, 9, '#fff', { w: .6 }); sh.fill([[-4, -24, 1], [8, -24, 1], [7, -16, 1], [-3, -16, 1]], '#fff');[-3, 6].forEach(x => sh.dot(x, -30, 2.4)); },
      },
      'Ice cream hat': { tall: -372, hat(sh) {
    const cone = [[-50, -52, 1], [-2, -152, 1], [50, -52, 1]]; sh.fill(cone, '#f6e3c0'); sh.inside(cone, () => [-90, -66, -42, -18, 6, 30, 54].forEach(x => { sh.line([[x, -40], [x + 62, -160]], { col: '#d9b983', w: .7 }); sh.line([[x + 40, -40], [x - 22, -160]], { col: '#d9b983', w: .7 }); })); sh.line(cone, { closed: true });
    sh.shape([[-108, 20], [-116, -8], [-98, -38], [-58, -60], [0, -68], [60, -60], [100, -38], [116, -8], [108, 20], [92, 30], [76, 14], [58, 6], [40, 12], [22, 0], [0, 8], [-22, 0], [-42, 12], [-60, 6], [-78, 14], [-92, 30]], '#6b4433'); sh.line([[-82, -28], [-56, -44], [-30, -51]], { col: '#a87f6c', w: 1.4 });
    [[-2, -154, 11, '#ff8fb8'], [-34, -92, 9, '#9fd3f2'], [34, -96, 9, '#ffe9a8'], [-66, -58, 9, '#fff6dd'], [76, -50, 9, '#ffe169'], [-108, 0, 9, '#c79be0'], [104, -18, 8, '#ff8fb8']].forEach(([x, y, q, c]) => sh.oval(x, y, q, q, c, { w: .7 }));
  } },
      'Space helmet': { top(sh, M) { const r = ring(0, -156, 128, 104, 0, 16).map(M); sh.fill(r, '#bfe3f4', { extra: 'opacity=".16"' }); sh.line(r, { closed: true }); sh.line([[-98, -190], [-84, -218], [-60, -236]].map(M), { col: '#fff', w: 2 }); sh.shape([[-88, -74], [0, -62], [90, -74], [92, -58], [0, -46], [-90, -58]].map(M), '#cfd8df'); } },
    },
    Top: {
      'Puffer vest': { arm: '#a3c8ea', cuff: '#7ea9d1',   // quilted, open over a knit jumper, with a white T-shirt showing underneath
        suit(sh, M) { const m = p => p.map(M); top('#ffffff')(sh, M); sh.inside(BODY.map(M), () => {
          sh.shape(m([[-140, -92, 1], [140, -92, 1], [140, -36, 1], [4, -32], [-140, -36, 1]]), '#a3c8ea'); for (let x = -92; x <= 100; x += 9) sh.line(m([[x, -45], [x, -37]]), { col: '#7ea9d1', w: .7 });
          for (let y = -76; y < -46; y += 9) for (let x = -16; x < 28; x += 9) sh.line(m([[x - 3, y - 2], [x, y + 2], [x + 3, y - 2]]), { col: '#7ea9d1', w: .55 });
        }); },
        wear(sh, M) {
      const m = p => p.map(M), V = '#54406f', Q = '#3b2b52', KN = '#a3c8ea', RB = '#7ea9d1';
      const L = [[-92, -100], [-106, -88], [-101, -74], [-109, -60], [-101, -48], [-102, -36, 1], [-66, -31], [-26, -34, 1], [-20, -62], [-30, -92, 1]];
      [[p => p, 1], [p => p.map(([x, y, k]) => [6 - x, y, k]), -1]].forEach(([f]) => {
        sh.shape(m(f(L)), V); [[[-101, -74], [-64, -68], [-23, -72]], [[-101, -49], [-62, -45], [-21, -51]]].forEach(q => sh.line(m(f(q)), { col: Q, w: 1.1 }));
        sh.line(m(f([[-31, -88], [-25, -62], [-31, -38]])), { col: '#c9c3d6', w: .55 });
        sh.shape(m(f([[-96, -108], [-62, -98], [-26, -94, 1], [-30, -80], [-62, -82], [-99, -90]])), V);   // puffy collar
      });
      sh.shape(m([[-27, -95, 1], [3, -89], [33, -95, 1], [31, -79], [3, -74], [-25, -79]]), KN); [-16, -7, 3, 13, 22].forEach(x => sh.line(m([[x, -89], [x, -78]]), { col: RB, w: .7 }));
      const z = M([-29, -34]); sh.oval(z[0], z[1] + 4, 3, 5, '#c9c3d6', { w: .5 });
        } },
      'Striped tee': { arm: '#fffdf8', sleeve: (sh, m, nn) => [1, 3, 5, 7].forEach(i => ringOn(m, nn, i, '#3f5a94', 1, sh)), suit: top('#fffdf8', (sh, m) => [-78, -65, -52, -39].forEach(y => sh.line(m([[-140, y - 8], [-60, y - 1], [4, y + 2], [68, y - 1], [148, y - 8]]), { col: '#3f5a94', w: 1.3 }))) },
      Hoodie: { arm: '#7fc3a0', sleeve: cuffs('#5da583'),
        suit: top('#7fc3a0', (sh, m) => { sh.shape(m([[-28, -58, 1], [36, -58, 1], [48, -40, 1], [48, -30, 1], [-40, -30, 1], [-40, -40, 1]]), '#7fc3a0', { w: .85 }); }),
        wear(sh, M) { const m = p => p.map(M); both(f => sh.shape(m(f([[-88, -112], [-101, -100], [-94, -86], [-56, -78], [-12, -73], [4, -76, 1], [4, -86, 1], [-40, -91]])), '#6cb18e')); [[-12, -52], [20, -48]].forEach(([x, y]) => { sh.line(m([[x, -76], [x - 1, -64], [x + 1, y - 4]]), { col: '#fff', w: .95 }); const p = M([x + 1, y - 2]); sh.dot(p[0], p[1], 2.4, '#fff'); }); } },
      'Yellow tee': { arm: '#ffd45e', sleeve: cuffs('#e0a92f'), suit: top('#ffd45e', (sh, m) => crew(sh, m, '#e0a92f')) },
      Raincoat: { long: 1, whole: 1, arm: '#ffd23f', sleeve: cuffs('#dba91c'),
        suit: top('#ffd23f', (sh, m) => { sh.line(m([[4, -88], [4, 0]])); [-68, -51, -34].forEach(y => button(sh, m, 14, y, '#fffdf8', 3.8)); both(f => sh.line(m(f([[-46, -40], [-22, -38]])), { w: .9 })); }, 1),
        wear(sh, M) { const m = p => p.map(M); both(f => sh.shape(m(f([[-90, -112], [-104, -98], [-92, -84], [-50, -78], [4, -74, 1], [4, -87, 1], [-40, -92]])), '#ffdf70')); } },
      'Shirt and tie': { arm: '#dcebfa', sleeve: cuffs('#ffffff'),
        suit: top('#dcebfa', (sh, m) => { sh.line(m([[4, -88], [4, 0]]), { w: .6 }); [-30, 46].forEach(x => sh.line(m([[x, -60], [x + 1, -40]]), { col: '#b9d2ea', w: .8 })); }),
        wear(sh, M) { const m = p => p.map(M); sh.shape(m([[-3, -78, 1], [11, -78, 1], [17, -44, 1], [4, -34, 1], [-9, -44, 1]]), '#ef5160'); [[-66, -60], [-54, -48]].forEach(([a, b]) => sh.line(m([[-5, a], [12, b]]), { col: '#ffc2c8', w: .8 })); points(sh, m, '#ffffff'); sh.shape(m([[-6, -86, 1], [14, -86, 1], [10, -73, 1], [-2, -73, 1]]), '#ef5160', { w: .85 }); } },
      'Jumper and scarf': { arm: '#fff1dc', sleeve: cuffs('#e3c9a4'),
        suit: top('#fff1dc', (sh, m) => { for (let x = -84; x <= 92; x += 22) { sh.line(m([[x - 7, -62], [x, -50, 1], [x + 7, -62, 1], [x, -40]]), { col: '#e3c9a4', w: .9 }); } }),
        wear(sh, M, t) { const m = p => p.map(M), sw = Math.sin(t * 2.4) * 2, C = '#d9463e', tail = m([[-44, -80, 1], [-16, -76, 1], [-12 + sw, -34, 1], [-42 + sw, -34, 1]]); sh.fill(tail, C); sh.inside(tail, () => [-62, -48].forEach(y => sh.line(m([[-60, y], [0, y]]), { col: '#ffd9a0', w: 1.5 }))); sh.line(tail, { closed: true }); [-39, -31, -23, -15].forEach(x => sh.line(m([[x + sw, -34], [x + sw * 1.3, -26]]), { w: .8 }));
          const w = m([[-98, -112], [-108, -98], [-100, -82], [-50, -72], [4, -69], [58, -72], [108, -82], [116, -98], [106, -112], [66, -95], [4, -90], [-58, -95]]); sh.fill(w, C); sh.inside(w, () => [-76, -48, -20, 8, 36, 64, 92].forEach(x => sh.line(m([[x, -116], [x + 6, -62]]), { col: '#ffd9a0', w: 1.5 }))); sh.line(w, { closed: true }); } },
      'Gym tee': { col: '#ff7a59', cap: '#ff7a59', sleeve: (sh, m, nn) => { short('#ff7a59')(sh, m, nn); ringOn(m, nn, 7, '#ffffff', 2, sh); },
        suit: top('#ff7a59', (sh, m) => { sh.line(m([[-140, -102], [-60, -87], [4, -83], [68, -87], [148, -102]]), { col: '#fffdf8', w: 2.4 }); const p = m([[4, -52]])[0]; sh.shape(star(p[0], p[1], 11), '#ffe169', { w: .7 }); }) },
      'Pyjama top': { arm: '#b9d4f3', sleeve: cuffs('#ffffff'),
        suit: top('#b9d4f3', (sh, m) => { [[-72, -70], [-34, -48], [-84, -36], [28, -52], [76, -72], [62, -34], [88, -46], [-14, -28]].forEach(([x, y], i) => { const p = m([[x, y]])[0]; if (i % 2) sh.fill(star(p[0], p[1], 7), '#fff3b0'); else { sh.dot(p[0], p[1], 6, '#ffffff'); sh.dot(p[0] + 3.4, p[1] - 1.6, 5, '#b9d4f3'); } }); sh.line(m([[4, -84], [4, 0]]), { col: '#fff', w: 1.4 }); [-60, -44, -29].forEach(y => button(sh, m, 4, y, '#ffffff', 3.2)); }),
        wear(sh, M) { points(sh, p => p.map(M), '#d9e8fa', 4); } },
      'Summer dress': { col: '#ff9d8a',
        wear(sh, M, t) { const m = p => p.map(M), P = '#ff9d8a', sw = Math.sin(t * 2.4) * 2; const bod = m([[-95, -98, 1], [-60, -92], [4, -88], [68, -92], [101, -98, 1], [98, -50, 1], [-92, -50, 1]]), sk = m([[-90, -52, 1], [96, -52, 1], [118 + sw, -16, 1], [92 + sw, -10], [62 + sw, -16], [32 + sw, -9], [4 + sw, -15], [-26 + sw, -9], [-56 + sw, -16], [-86 + sw, -10], [-112 + sw, -16, 1]]);
          sh.shape(bod, P); sh.fill(sk, P); sh.inside(sk, () => [[-84, -32], [-48, -38], [-14, -26], [22, -38], [56, -27], [90, -36], [-62, -16], [104, -18]].forEach(([x, y]) => flower(sh, m, x, y, 4.4, '#fffdf8', '#ffd45e'))); sh.line(sk, { closed: true }); both(f => sh.shape(m(f([[4, -89, 1], [-40, -94, 1], [-44, -80], [-22, -70], [0, -76]])), '#fffdf8', { w: .85 })); [[-66, -70], [-34, -60], [40, -60], [76, -72]].forEach(([x, y]) => flower(sh, m, x, y, 3.6, '#fffdf8', '#ffd45e')); sh.line(m([[-91, -51], [4, -47], [97, -51]]), { col: '#fffdf8', w: 1.3 }); } },
      'Denim jacket': { arm: '#6f93cb', sleeve: cuffs('#4d70a8'), suit: top('#fffdf8', (sh, m) => crew(sh, m, '#d8d2c6')),
        wear(sh, M) { open('#6f93cb', (sh2, m) => { sh.line(m([[-98, -72], [-60, -66], [-30, -68]]), { col: '#f0c27a', w: .7 }); sh.shape(m([[-66, -62, 1], [-40, -62, 1], [-41, -50], [-53, -45], [-65, -50]]), '#7fa3d9', { w: .7 }); button(sh, m, -53, -57, '#f0c27a', 2.4); [-74, -56, -38].forEach(y => button(sh, m, -29, y, '#f0c27a', 2.4)); }, -23)(sh, M); const m = p => p.map(M); both(f => sh.shape(m(f([[-88, -110], [-100, -97], [-60, -82], [-30, -66, 1], [-18, -84, 1], [-34, -94], [-60, -99]])), '#83a7dc')); } },
      'Holiday shirt': { col: '#36b3a8', cap: '#36b3a8', sleeve: short('#36b3a8'),
        suit: top('#36b3a8', (sh, m) => { [[-76, -66], [-30, -46], [34, -60], [82, -52], [-84, -44]].forEach(([x, y]) => { sh.line(m([[x - 14, y + 7], [x + 14, y - 7]]), { col: '#1f8a80', w: 1.5 }); flower(sh, m, x, y, 5.4, '#ff8fa8', '#ffe169'); }); sh.line(m([[4, -84], [4, 0]]), { w: .8 }); [-56, -42].forEach(y => button(sh, m, 10, y, '#fffdf8', 2.8)); }),
        wear(sh, M) { points(sh, p => p.map(M), '#4cc6ba', 2); } },
      'Trench coat': { long: 1, whole: 1, arm: '#d9b98a', sleeve: cuffs('#a98754'),
        suit: top('#d9b98a', (sh, m) => { sh.shape(m([[-30, -100, 1], [38, -100, 1], [4, -58, 1]]), '#fffdf8', { w: .8 }); sh.line(m([[14, -58], [12, 0]]), { w: .8 }); [[-14, -52], [24, -52]].forEach(([x, y]) => button(sh, m, x, y, '#7a5238', 3)); sh.shape(m([[-140, -45, 1], [4, -40], [148, -45, 1], [148, -34, 1], [4, -29], [-140, -34, 1]]), '#c3a06c', { w: .85 }); sh.shape(m([[-6, -43, 1], [14, -43, 1], [14, -27, 1], [-6, -27, 1]]), '#ffe9a8', { w: .85 }); }, 1),
        wear(sh, M) { const m = p => p.map(M); both(f => sh.shape(m(f([[-88, -112], [-101, -98], [-62, -84], [-40, -68, 1], [-28, -74, 1], [2, -56, 1], [-24, -92, 1], [-56, -100]])), '#c3a06c')); } },
      Apron: { long: 1, suit(sh, M) { const a = [[-46, -72, 1], [0, -68], [48, -72, 1], [58, -44], [54, -8, 1], [-54, -8, 1], [-58, -44]].map(M); sh.inside(BODY.map(M), () => { sh.shape(a, '#fff'); sh.shape([[-20, -46, 1], [24, -46, 1], [22, -26], [2, -21], [-18, -26]].map(M), '#fff', { w: .7 }); }); } },
      'Frog suit': { whole: 1, arm: '#8cc152', suit: suit('#8cc152', (sh, M) => sh.fill([[-40, -62], [4, -74], [52, -62], [60, -6], [-50, -6]].map(M), '#d9ecae')) },
      'Strawberry suit': { whole: 1, arm: '#ef5160', suit: suit('#ef5160', (sh, M) => { for (let r = 0; r < 9; r++) for (let q = -3; q <= 3; q++) { const p = M([q * 34 + (r % 2 ? 17 : 0), -230 + r * 25]); sh.blob(p[0], p[1], 2.6, 4.4, '#ffe08a'); } }) },
      'Bee suit': { whole: 1, arm: '#3e3a42', suit: suit('#ffcf3f', (sh, M) => [-58, -22, -206].forEach(y => sh.fill([[-130, y - 9, 1], [0, y - 5], [130, y - 9, 1], [130, y + 9, 1], [0, y + 13], [-130, y + 9, 1]].map(M), '#3e3a42'))),
        back(sh, t) { [-1, 1].forEach(d => { const w = Math.sin(t * 30) * 6; sh.shape([[d * 70, -96], [d * 112, -150 - w], [d * 158, -146 - w], [d * 156, -106], [d * 112, -84]], '#dff2fb'); }); } },
      'Seaweed belt': { long: 1, suit(sh, M) { sh.inside(BODY.map(M), () => sh.shape([[-130, -62, 1], [0, -58], [130, -62, 1], [130, -34, 1], [0, -30], [-130, -34, 1]].map(M), '#2f4a3c')); } },
      'Wizard cape': { col: '#5b4a9c', back(sh) { sh.shape([[-70, -100, 1], [0, -110], [74, -100, 1], [112, -40], [124, -4, 1], [0, -10], [-120, -4, 1], [-108, -40]], '#5b4a9c'); } },
      'Space suit': { whole: 1, arm: '#f4f6f8', suit(sh, M) { sh.inside(BODY.map(M), () => { sh.shape([[-130, -84, 1], [0, -74], [130, -84, 1], [130, 20, 1], [-130, 20, 1]].map(M), '#f4f6f8'); sh.shape([[-24, -58, 1], [28, -58, 1], [28, -32, 1], [-24, -32, 1]].map(M), '#cfd8df', { w: .8 }); [['#e2402f', -12], ['#ffd84a', 2], ['#5a8dee', 16]].forEach(([c, x]) => { const p = M([x, -45]); sh.dot(p[0], p[1], 4.5, c); }); }); } },
    },
    Bottoms: {
      Jeans: { col: '#5d80b8', suit: pants('#5d80b8', pockets('#47689c')) },
      Dungarees: { col: '#5d80b8', suit(sh, M) { const m = p => p.map(M); sh.inside(BODY.map(M), () => { both(f => sh.shape(m(f([[-39, -87, 1], [-27, -86, 1], [-22, -66, 1], [-33, -64, 1]])), '#5d80b8', { w: .85 })); sh.shape(m([[-140, -46, 1], [-36, -44, 1], [-32, -71, 1], [40, -71, 1], [44, -44, 1], [148, -46, 1], [148, 0, 1], [-140, 0, 1]]), '#5d80b8'); sh.shape(m([[-14, -60, 1], [22, -60, 1], [20, -42], [4, -38], [-12, -42]]), '#6f93cb', { w: .75 }); button(sh, m, -27, -66, '#ffe9a8', 3.6); button(sh, m, 35, -66, '#ffe9a8', 3.6); }); } },
      'Black jeans': { col: '#474a5a', suit: pants('#474a5a', pockets('#6b6f84')) },
      'Black joggers': { col: '#474a5a', suit: pants('#474a5a', string('#ffffff')) },
      'Grey trousers': { col: '#7d8294', suit: pants('#7d8294', (sh, m) => sh.line(m([[4, -34], [4, 0]]), { col: '#5a5d6b', w: .8 })) },
      'Brown cords': { col: '#7a5238', suit: pants('#7a5238', (sh, m) => { for (let x = -92; x <= 100; x += 12) sh.line(m([[x, -40], [x, 0]]), { col: '#94694b', w: .8 }); }) },
      'Cream trousers': { col: '#f3e2bd', suit: pants('#f3e2bd', string('#c9a86a')) },
      'Pyjama bottoms': { col: '#b9d4f3', suit: pants('#b9d4f3', (sh, m) => [[-80, -24], [-48, -16], [-20, -25], [30, -17], [60, -26], [86, -18]].forEach(([x, y], i) => { const p = m([[x, y]])[0]; if (i % 2) sh.fill(star(p[0], p[1], 6), '#fff3b0'); else { sh.dot(p[0], p[1], 5, '#ffffff'); sh.dot(p[0] + 2.8, p[1] - 1.3, 4.2, '#b9d4f3'); } })) },
      'Gym shorts': { col: '#474a5a', short: 1, suit: pants('#474a5a', (sh, m) => sh.line(m([[-140, -31], [4, -26], [148, -31]]), { col: '#fff', w: .8 })) },
    },
    Shoes: {
      'Red trainers': { col: '#ef5160' }, 'White trainers': { col: '#fffdf8' }, 'Blue trainers': { col: '#5b93f0' }, 'Brown shoes': { col: '#7a5238' }, Sandals: { col: '#c98b52' }, 'Pink slippers': { col: '#ff9fc0' },
      'Brown boots': { col: '#7a5238', boots: 1 }, 'Red wellies': { col: '#ef5160', boots: 1, legs: '#ef5160' },
    },
    };
})();
// Whole outfits, which is how the neighbours dress. Some share a piece.
const SETS = {
  None: [], Ninja: ['Ninja headband'], Chef: ['Chef hat', 'Apron'], Frog: ['Frog eyes', 'Frog suit'], Strawberry: ['Strawberry leaves', 'Strawberry suit'], Bee: ['Bee feelers', 'Bee suit'], Sushi: ['Salmon slice', 'Seaweed belt'], Wizard: ['Wizard hat', 'Wizard cape'], Pirate: ['Pirate hat'],
  Puffer: ['Puffer vest'], 'Striped tee': ['Striped tee', 'Jeans', 'Red trainers'], Hoodie: ['Hoodie', 'Black joggers', 'White trainers'], Dungarees: ['Yellow tee', 'Dungarees', 'Red trainers'], Raincoat: ['Raincoat', 'Red wellies'], Office: ['Shirt and tie', 'Grey trousers', 'Brown shoes'],
  Scarf: ['Jumper and scarf', 'Brown cords', 'Brown boots'], 'Snow day': ['Bobble hat', 'Jumper and scarf', 'Brown cords', 'Brown boots'], 'Gym kit': ['Sweatband', 'Gym tee', 'Gym shorts', 'Blue trainers'], Pyjamas: ['Pyjama top', 'Pyjama bottoms', 'Pink slippers'], 'Summer dress': ['Straw hat', 'Summer dress', 'Sandals'], 'Denim jacket': ['Denim jacket', 'Black jeans', 'White trainers'],
  'Holiday shirt': ['Holiday shirt', 'Cream trousers', 'Sandals'], 'Trench coat': ['Trench coat', 'Black jeans', 'Brown shoes'], 'Green cap': ['Green cap'], 'Ice cream': ['Ice cream hat'], Astronaut: ['Space helmet', 'Space suit'],
};
// Puts pieces together into one outfit for drawCat.
function together(names) {
  const [h, u, b, s] = Object.values(PIECES).map(P => P[names.find(n => P[n])] || {}), all = (...f) => (f = f.filter(Boolean)).length ? (...a) => f.forEach(q => q(...a)) : null;
  return { back: u.back, suit: all(...(u.long ? [b.suit, u.suit] : [u.suit, b.suit])), wear: u.wear, top: h.top, onFace: h.onFace, hat: h.hat, tall: h.tall, arm: u.arm, cuff: u.cuff, sleeve: u.sleeve, cap: u.cap,
    legs: s.legs || (b.short ? null : b.col), lap: b.col || (u.whole ? u.arm : null), shoes: s.col, boots: s.boots, cloth: u.col || u.arm, long: u.long || u.whole, pants: b.col };
}
const OUTFITS = Object.fromEntries(Object.entries(SETS).map(([n, l]) => [n, together(l)])), mixed = {};
// What a cat has on is one word: the name of a whole outfit, or its pieces with a + before each, like +Hoodie+Jeans.
const outfit = f => OUTFITS[f] || (f && f[0] === '+' ? mixed[f] || (mixed[f] = together(f.slice(1).split('+'))) : OUTFITS.None);
const piecesOf = f => f && f[0] === '+' ? f.slice(1).split('+') : SETS[f] || [];
// Two cats look dressed alike when they have the same hat or the same top. Plenty of cats have the same jeans.
const alike = (f, g) => { const G = piecesOf(g); return piecesOf(f).some(n => (PIECES.Hat[n] || PIECES.Top[n]) && G.includes(n)); };

// ---------- accessories ----------
// Things only your own cat can have. They go with the cat, not with the outfit, so it keeps them on in every pose and with any clothes.
// face: over the eyes, x and y as in face(). ear: at the bottom of an ear, side 1 is the right one. back: behind the cat, with front for the straps.
const EXTRAS = {
  'Round glasses': { slot: 'face', draw(sh, x, y) {
    const L = [[x - 33, y - 8, 35], [x + 29, y - 11, 33]], bits = [[[x - 1, y - 14], [x + 1, y - 17], [x - 1 - 1, y - 14]], [[x - 67, y - 13], [x - 84, y - 20]], [[x + 61, y - 16], [x + 78, y - 23]]];
    L.forEach(([a, b, r]) => sh.fill(ring(a, b, r, r, 0, 14), '#ffffff', { extra: 'opacity=".22"' }));
    [[7.4, INK], [4, '#ef5160']].forEach(([w, col]) => { bits.forEach(q => sh.line(q, { w: w / 2.4, col })); L.forEach(([a, b, r]) => sh.line(ring(a, b, r, r, 0, 14), { closed: true, w: w / 2.4, col })); });
  } },
  'Heart sunglasses': { slot: 'face', draw(sh, x, y) {
    [[x - 35, y - 7, 41], [x + 33, y - 9, 39]].forEach(([a, b, r]) => { const h = heart(a, b, r); sh.fill(h, '#ff5f98', { extra: 'opacity=".9"' }); sh.line(h, { closed: true, w: 1.25 }); sh.line([[a - r * .58, b - r * .28], [a - r * .48, b - r * .5], [a - r * .28, b - r * .56]], { col: '#ffffff', w: 1.7 }); });
    [[[x - 74, y - 25], [x - 88, y - 30]], [[x + 70, y - 27], [x + 82, y - 32]]].forEach(q => sh.line(q, { w: 1.5 }));
  } },
  Flower: { slot: 'ear', side: 1, draw(sh) {
    sh.shape([[-8, 14], [-34, 20], [-44, 8], [-26, 2]], '#4f9d62', { w: .9 }); sh.shape([[10, 14], [32, 24], [42, 12], [26, 4]], '#4f9d62', { w: .9 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - .3; sh.oval(Math.cos(a) * 19, Math.sin(a) * 19, 14, 14, '#ff8fb8', { w: .95 }); } sh.oval(0, 0, 12, 12, '#ffd84a', { w: .9 });
  } },
  Bow: { slot: 'ear', side: -1, draw(sh) {
    [-1, 1].forEach(d => { sh.shape([[d * 4, 6, 1], [d * 12, 34, 1], [d * 22, 27, 1], [d * 33, 32, 1], [d * 16, 4]], '#c93d4c', { w: .9 }); sh.shape([[d * 4, 0], [d * 24, -23], [d * 45, -20], [d * 49, 2], [d * 42, 20], [d * 22, 17]], '#ef5160'); sh.line([[d * 13, -2], [d * 28, -8]], { w: .8 }); }); sh.shape([[-11, -11], [11, -11], [12, 11], [-11, 11]], '#ef5160');
  } },
  Backpack: { slot: 'back',
    draw(sh, whole) {   // seen from behind it is all there; from the front it looks out past the side of the cat
      sh.line([[-20, -112], [-14, -130], [14, -130], [20, -112]], { w: 4.6 }); sh.line([[-20, -112], [-14, -130], [14, -130], [20, -112]], { w: 2.4, col: '#3f6fc9' });
      if (!whole) sh.shape([[-60, -52], [-74, -46], [-74, -20], [-58, -16]], '#3f6fc9');
      sh.shape([[-58, -14], [-64, -60], [-54, -98], [-24, -114], [24, -114], [54, -98], [64, -60], [58, -14], [30, -8], [-30, -8]], '#5a8dee');
      sh.shape([[-59, -86], [-52, -98], [-24, -114], [24, -114], [52, -98], [59, -86], [32, -72], [-32, -72]], '#3f6fc9', { w: 1 }); sh.shape([[-9, -78, 1], [9, -78, 1], [9, -62, 1], [-9, -62, 1]], '#ffd84a', { w: .8 });
      sh.shape([[-36, -52, 1], [36, -52, 1], [38, -20], [-38, -20]], '#7fa9f3', { w: 1 }); sh.shape(star(0, -35, 11), '#ffd84a', { w: .7 });
    },
    front(sh, m) { [[-44, -1], [48, 1]].forEach(([x, d]) => { const q = [[x + d * 84, -100], [x + d * 44, -99], [x + d * 13, -90], [x, -62], [x + d * 6, -40], [x + d * 26, -20], [x + d * 40, -4]].map(m); sh.line(q, { w: 5.2 }); sh.line(q, { w: 3, col: '#3f6fc9' }); const b = m([x, -60]); sh.shape([[b[0] - 9, b[1] - 6, 1], [b[0] + 9, b[1] - 6, 1], [b[0] + 9, b[1] + 6, 1], [b[0] - 9, b[1] + 6, 1]], '#ffd84a', { w: .8 }); }); } },
};
const worn = (c, slot) => (c.extras || []).map(n => EXTRAS[n]).filter(e => e && e.slot === slot);
/// Where an ear meets the head: a third of the way down from its tip.
const earAt = (P, side) => { const tip = P.filter(q => q[2] && q[0] * side > 0).reduce((a, q) => !a || q[1] < a[1] ? q : a, null) || [side * 74, -234]; return [lerp(tip[0], side * 14, .2), lerp(tip[1], -96, .27)]; };

// ---------- turning the head ----------
// The head is treated as a drum. turn: -1 (left) to 1 (right). pitch: -1 (down) to 1 (up).
// Beyond about three quarters round the drawing has no side view, so 1 is the limit.
const NONE = q => q;
function headTurn(turn, pitch) {
  if (!turn && !pitch) return { face: NONE, coat: NONE, ears: NONE };
  const R = 100, th = turn * .6, up = pitch > 0 ? pitch * 15 : pitch * 9, near = 1 - (1 - Math.cos(th)) * .55;
  const round = x => { const e = clamp(x, -R, R), a = clamp(Math.asin(e / R) + th, -Math.PI / 2, Math.PI / 2); return R * Math.sin(a) + (x - e); };
  const face = ([x, y, k]) => [round(x) + turn * 11 * Math.exp(-(((y + 116) / 24) ** 2)) * clamp(1 - ((x - 8) / 70) ** 2), y - up, k];   // the muzzle sticks out, so it moves further
  const ears = ([x, y, k]) => { const w = ease(span(-y, 186, 200)); return [lerp(x, x * near - turn * 7, w), y + (y < -200 ? up * .5 : 0), k]; };
  const coat = q => { const top = ease(span(-q[1], 190, 204)), w = ease(span(-q[1], 80, 100)), f = face(q), e = ears(q); return [lerp(lerp(q[0], f[0], w), e[0], top), lerp(lerp(q[1], f[1], w), e[1], top), q[2]]; };
  return { face, coat, ears };
}
let TURN = headTurn(0, 0);
// Small marks (a dot, a star) keep their shape and are only moved and narrowed.
function moveMark(q, map) {
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
  if (b - a > 32 || d - c > 32) return q.map(map);
  const x = (a + b) / 2, y = (c + d) / 2, m = map([x, y]), w = clamp((map([x + 4, y])[0] - map([x - 4, y])[0]) / 8, .1, 1.15);
  return q.map(p => [m[0] + (p[0] - x) * w, m[1] + p[1] - y, p[2]]);
}
function warped(sh, map, fn, marks) { // run fn with every shape it draws passed through map
  if (map === NONE) return fn();   // facing forward
  const { fill, line, inside } = sh;
  sh.fill = (q, c, o) => fill.call(sh, marks ? moveMark(q, map) : q.map(map), c, o); sh.line = (q, o) => line.call(sh, q.map(map), o); sh.inside = (q, f) => inside.call(sh, q.map(map), f);
  fn(); delete sh.fill; delete sh.line; delete sh.inside;
}

// ---------- arms ----------
// An arm of one length. The nearer the paw is to the shoulder, the more the elbow bends, towards pole.
const ARM = 58;
function bones(from, to, pole, n = 9) {
  const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1, N = [-dy / l, dx / l], h = clamp(Math.sqrt(Math.max(0, ARM * ARM - l * l)) / 2, 3, pole[2] || 19);
  const q = clamp((pole[0] * N[0] + pole[1] * N[1]) / Math.hypot(...pole) * 1.8, -1, 1) * h / .6, E = [(from[0] + to[0]) / 2 + N[0] * q, (from[1] + to[1]) / 2 + N[1] * q];
  const a = [lerp(from[0], E[0], .8), lerp(from[1], E[1], .8)], b = [lerp(to[0], E[0], .8), lerp(to[1], E[1], .8)];
  return Array.from({ length: n }, (_, i) => { const u = i / (n - 1), v = 1 - u; return [0, 1].map(k => v * v * v * from[k] + 3 * v * v * u * a[k] + 3 * v * u * u * b[k] + u * u * u * to[k]); });
}
// How far out an elbow goes is the third number in a pole. Without a pole it bends the way the arm's bend says.
// Moves through poses: [[time, value], ...]. A value is a number or a list of numbers.
const keys = (t, K) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], k = ease(span(t, a, b)); return Array.isArray(p) ? p.map((v, j) => lerp(v, q[j], k)) : lerp(p, q, k); };
// A paw placed by the angle of the arm (0 is forward, 90 is straight down) and how far it is from the shoulder, so it swings in an arc.
const swing = (S, [deg, r]) => [S[0] + Math.cos(deg * TAU / 360) * r, S[1] + Math.sin(deg * TAU / 360) * r];
// The other way about: the angle and distance of a point. And from one point to another in an arc round the shoulder.
const ARC = (p, S = EDGE) => [Math.atan2(p[1] - S[1], p[0] - S[0]) * 360 / TAU, Math.hypot(p[0] - S[0], p[1] - S[1])];
const arcTo = (S, p, q, k) => { const a = ARC(p, S), b = ARC(q, S), d = ((b[0] - a[0] + 540) % 360 + 360) % 360 - 180; return swing(S, [a[0] + d * k, lerp(a[1], b[1], k)]); };
// 0 to 1 and back again: out from a to b, back from c to d. It pulls back a little first and goes a little too far.
const act = (t, a, b, c, d) => keys(t, [[a - .16, 0], [a, -.07], [b, 1.06], [b + .16, 1], [c, 1], [d, -.04], [d + .14, 0]]);

// ---------- the cat ----------
function drawCat(sh, catName, outfitName, t, o = {}) {
  const c = typeof catName === 'object' ? catName : CATS[catName] || CATS.Marmalade; TURN = headTurn(clamp(o.turn || 0, -1, 1), clamp(o.pitch || 0, -1, 1));
  const fit = outfit(outfitName);
  BODY = o.body ? o.body.map(TURN.ears) : (c.body || B.head).map(q => c.body && (fit.arm || fit.sleeve) && Math.abs(q[0]) > 98 && q[1] > -100 ? [Math.sign(q[0]) * 97, q[1]] : q).map(TURN.ears);   // clothes flatten the fluff under them
  const sy = o.sy || 1, sx = o.sx || 1 / sy, lean = o.lean || 0;
  const M = q => [q[0] * sx - q[1] * lean, q[1] * sy, q[2]], tilt = lean * 40;
  const look = o.look || [0, 0]; look[2] = t;
  const blink = o.blink !== false && (t % 2.9) > 2.72; if (blink) look[3] = 1;
  const sway = o.sway == null ? Math.sin(t * 2.4) : o.sway;
  if (fit.back) fit.back(sh, t);
  if (o.tail !== false) {
    const tl = (o.tail || B.tail).map((q, i) => { const p = M(q); return [p[0] + sway * i * i * 1.6, p[1] - Math.abs(sway) * i]; });
    const tw = c.tailW || [19, 19];
    limb(sh, flat(curve(tl)), tw[0], tw[1], c.coat, { round: 1, tip: c.tip || c.base, marks: c.plainTail ? null : c.tailMarks ? (m, nn) => c.tailMarks(sh, m, nn) : (m, nn) => { for (let i = 6; i < m.length - 4; i += 9) sh.line([[m[i][0] + nn[i][0] * 20, m[i][1] + nn[i][1] * 20], [m[i][0] - nn[i][0] * 20, m[i][1] - nn[i][1] * 20]], { col: c.dark, w: 1.5 }); } });
  }
  if (o.arms !== false && o.face !== 'Asleep') worn(c, 'back').forEach(e => { const p = M([-46 - (o.turn || 0) * 30, -8]); group(sh, `translate(${f1(p[0])} ${f1(p[1])}) rotate(-7)`, () => e.draw(sh)); });
  if (o.behind) o.behind(M);
  const paws = c.paws || c.base;
  (o.legs || [[-28, 0], [26, 0]]).forEach(([fx, fy], i) => {
    const w = 8.5, tp = M([i ? 26 : -28, -30]), L = [[tp[0] - w, tp[1]], [fx - w, fy - 4, 1], [fx + w + 10, fy - 3], [fx + w + 11, fy - 12], [fx + w, fy - 14, 1], [tp[0] + w, tp[1]]];
    if (fit.shoes) { sh.fill(L, fit.legs || paws); sh.line(L); }
    else { // bare feet: round, with toes like the paws
      const F = [[tp[0] - w, tp[1]], [fx - w - 1, fy - 12], [fx - w + 1, fy - 3], [fx + 3, fy - 1], [fx + w + 8, fy - 2], [fx + w + 14, fy - 9], [fx + w + 8, fy - 16], [fx + w, fy - 17, 1], [tp[0] + w, tp[1]]];
      sh.fill(F, fit.legs || paws); sh.line(F); [2, 9].forEach(d => sh.line([[fx + w + d - 1, fy - 3], [fx + w + d - 2, fy - 9]], { w: .65 }));
    }
    if (fit.shoes) { sh.shape([[fx - w - 1, fy - 13, 1], [fx + w - 1, fy - 13], [fx + w + 12, fy - 9], [fx + w + 13, fy - 2, 1], [fx - w - 1, fy - 2, 1]], fit.shoes); if (!fit.boots) sh.line([[fx - w, fy - 4], [fx + w + 11, fy - 4]], { col: '#fff', w: .7 }); }
  });
  const R = o.pin ? o.R.slice() : M(o.R || REST[1]), L = M(o.L || REST[0]), s = o.S || SH, bend = o.bend || [7, -7];
  const arm = (from, to, b, col) => { const i = from === s[0] ? 0 : 1, f = M(from), way = Math.sign(b) || 1, mid = o.elbow && o.elbow[i] ? bones(f, to, o.elbow[i]) : !o.elbow && (i ? o.R : o.L) ? bones(f, to, [(f[1] - to[1]) * way, (to[0] - f[0]) * way, Math.max(3, Math.abs(b) * .9)]) : noodle(f, to, b); limb(sh, mid, 19, 17, col, fit.sleeve ? { cap: fit.cap, marks: (m, nn) => fit.sleeve(sh, m, nn) } : fit.cuff ? { marks: (m, nn) => [5, 6, 7].forEach(i => sh.line([[m[i][0] + nn[i][0] * 12, m[i][1] + nn[i][1] * 12], [m[i][0] - nn[i][0] * 12, m[i][1] - nn[i][1] * 12]], { col: fit.cuff, w: .8 })) } : c.armMarks && !fit.arm ? { marks: (m, nn) => c.armMarks(sh, m, nn) } : {}); const e = mid[8], d = mid[7]; const turn = Math.atan2(e[1] - d[1], e[0] - d[0]) + (o.wrist ? o.wrist[i] : 0); if (o.hand && o.hand[i]) o.hand[i](sh, e[0], e[1], turn, paws, 11); else K.paw(sh, B, e[0], e[1], turn, paws, 11); };   // hand: another shape for a paw
  // The arm on the side it is turned to goes behind the body, with whatever it carries. floor is the top of something it reaches over, like a counter.
  const farArm = () => { if (o.carry) o.carry(R); arm(s[1], R, bend[1], fit.arm || (c.armR ? c.armRc || c.coat : c.base)); }; if (o.far) farArm();
  const body = BODY.map(M); sh.fill(body, c.base);
  sh.inside(body, () => warped(sh, q => M(TURN.coat(q)), () => c.draw.forEach(d => d(sh)), 1));
  if (fit.suit) fit.suit(sh, M, t);
  if (o.body && fit.wear) sh.inside(body, () => fit.wear(sh, M, t));   // clothes are cut for the usual shape
  sh.line(body, { closed: true });
  if (fit.wear && !o.body) fit.wear(sh, M, t);
  if (o.arms !== false && o.face !== 'Asleep') worn(c, 'back').forEach(e => sh.inside(body, () => e.front(sh, q => M([q[0] + (o.turn || 0) * 12, q[1]]))));
  const f = M(B.face), ex = o.face || 'Bored';
  sh.add(`<g transform="rotate(${f1(tilt * .6)} ${f1(f[0])} ${f1(f[1])})${o.faceK ? ` translate(${f1(f[0])} ${f1(f[1] + (o.faceY || 0))}) scale(${o.faceK}) translate(${f1(-f[0])} ${f1(-f[1] - (o.faceY || 0))})` : ''}">`); warped(sh, TURN.face, () => face(sh, c, ex, t, f[0], f[1] + (o.faceY || 0), look)); if (ex !== 'Asleep') warped(sh, TURN.face, () => worn(c, 'face').forEach(e => e.draw(sh, f[0], f[1] + (o.faceY || 0)))); sh.add('</g>');
  if (fit.top) warped(sh, fit.onFace ? TURN.face : NONE, () => fit.top(sh, M, t, tilt));
  if (fit.hat && !o.noHat) { const h = M([-2, -196]); sh.add(`<g transform="translate(${f1(h[0] + (o.turn || 0) * 9)} ${f1(h[1] + 4 + (o.pitch || 0) * 3)}) rotate(${f1(tilt)})">`); fit.hat(sh, t); sh.add('</g>'); }
  worn(c, 'ear').forEach(e => { const p = M(earAt(BODY, e.side)); group(sh, `translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(tilt + e.side * 12)})`, () => e.draw(sh)); });
  const fx = (EXPR[ex] || EXTRA[ex]).fx; if (fx) warped(sh, TURN.face, () => FX[fx](sh, t));
  if (o.hold) o.hold(R, L, M);
  if (o.arms !== false) { arm(s[0], L, bend[0], fit.arm || (c.armL ? c.armLc || c.coat : c.base)); if (!o.far) farArm(); else if (o.floor != null) sh.outside(body, o.floor, farArm); }
  if (o.over) o.over(R, L, M);
}
// The cat turned towards something on its right: a stove, a coffee machine, a plant. Mirror it for the left.
// It keeps its wide face, both eyes and both ears. A true side view, with one eye and the nose on the tip, looks like a mouse.
// R is the paw nearest the thing. L stays at its side, or helps when it is given a place in front.
function side(sh, cat, fit, t, o = {}) {
  const R = o.R || [80, -36], L = o.L || REST[0], over = span(L[0], -60, 80), from = [lerp(SH[0][0], 34, over), lerp(SH[0][1], -60, over)];   // the other shoulder comes round as that paw comes forward
  drawCat(sh, cat, fit, t, { look: [1, 0], turn: .9, far: 1, elbow: [over > 0 ? [-.3, 1, 14] : null, [-.6, 1, 12]], ...o, S: [from, EDGE], R, L, bend: [lerp(7, 8, over), 0] });
}
// An arm that does something starts at the edge of the body, so it never crosses the face. When the cat is turned, that arm is behind the body.
const EDGE = [82, -84], elbow = (from, to) => lerp(9, -7, ease(span(Math.atan2(to[1] - from[1], to[0] - from[0]), .35, 1.45)));
const group = (sh, tr, fn) => { sh.add(`<g transform="${tr}">`); fn(); sh.add('</g>'); };
const shadow = (sh, x, w) => sh.blob(x, 2, w, 7, '#00000016');
const puff = (sh, x, y, r) => sh.shape([[x - r, y], [x - r * .8, y - r * .8], [x, y - r * 1.05], [x + r * .8, y - r * .8], [x + r, y], [x, y + r * .25]], '#e9e4da', { w: .7 });

// Sitting down: haunches either side, the back feet poking out, front paws together and the tail curled round.
// Takes the same options as drawCat, so the paws can hold something instead.
function sit(sh, cat, fit, t, o = {}) {
  const c = typeof cat === 'object' ? cat : CATS[cat] || CATS.Marmalade, F = outfit(fit), toe = F.shoes || c.paws || c.base, w = Math.sin(t * 1.7), flick = Math.max(0, Math.sin(t * 5)) * (t % 4 > 3 ? 1 : 0);
  const side = d => F.lap || (d < 0 ? (c.armL ? c.armLc || c.coat : c.base) : (c.armR ? c.armRc || c.coat : c.base));
  group(sh, 'translate(0 14)', () => drawCat(sh, cat, fit, t, { S: [[-34, -66], [36, -66]], L: [-17, -20], R: [19, -20], bend: [5, -5], ...o, legs: [], tail: false, sy: (o.sy || 1) * .96, sx: o.sx || 1.02,
    hold: (R, L, W) => {
      [-1, 1].forEach(d => { const P = [[d * 34, -18], [d * 36, -44], [d * 58, -62], [d * 84, -58], [d * 101, -36], [d * 98, -14], [d * 66, -8]]; sh.fill(P, side(d)); if (c.painted && !F.lap) sh.inside(P, () => c.draw.forEach(q => q(sh))); sh.line(P, { closed: true }); sh.shape([[d * 34, -14], [d * 40, -26], [d * 58, -28], [d * 74, -20], [d * 74, -10], [d * 52, -7]], toe); if (!F.shoes) [46, 55].forEach(x => sh.line([[d * x, -9], [d * (x - 1), -16]], { w: .65 })); });
      if (o.hold) o.hold(R, L, W);
    }, over: (R, L, W) => {
      const T = curve([[-92, -26], [-116, -10], [-92, 7], [-46, 11], [-4, 9 - flick * 3], [30 + w * 4, 1 - flick * 16]]), tw = c.tailW ? [20, 24] : [17, 16]; limb(sh, flat(T), tw[0], tw[1], c.coat, { round: 1, tip: c.tip || c.base, marks: c.plainTail ? null : c.tailMarks ? (m, nn) => c.tailMarks(sh, m, nn) : (m, nn) => { for (let i = 6; i < m.length - 4; i += 9) sh.line([[m[i][0] + nn[i][0] * 20, m[i][1] + nn[i][1] * 20], [m[i][0] - nn[i][0] * 20, m[i][1] - nn[i][1] * 20]], { col: c.dark, w: 1.5 }); } });
      if (o.over) o.over(R, L, W);
    } }));
}

// Sitting on a chair the way a person does: bottom on the seat, which is y=0, and two short legs that stick out over the edge and keep still.
const hook = { front: null };   // drawn between the lap and the paws, for a desk
function seat(sh, cat, fit, t, o = {}) {
  const c = typeof cat === 'object' ? cat : CATS[cat] || CATS.Marmalade, F = outfit(fit), toe = F.shoes || c.paws || c.base, w = Math.sin(t * 1.7);
  const side = d => F.lap || (d < 0 ? (c.armL ? c.armLc || c.coat : c.base) : (c.armR ? c.armRc || c.coat : c.base));
  const leg = d => {
    const x = d * 38, P = [[x - 21, 8, 1], [x - 21, -14], [x - 17, -26], [x, -32], [x + 17, -26], [x + 21, -14], [x + 21, 8, 1]];
    sh.fill(P, side(d)); if (c.painted && !F.lap) sh.inside(P, () => c.draw.forEach(q => q(sh))); sh.line([[x - 21, 8], [x - 21, -14], [x - 17, -26]]); sh.line([[x + 21, 8], [x + 21, -14], [x + 17, -26]]);
    const f = x + d * 2;
    sh.shape([[f - 19, 3], [f - 23, 12], [f - 18, 20], [f, 22], [f + 18, 20], [f + 23, 12], [f + 19, 3], [f, -1]], toe); if (!F.shoes) [-7, 7].forEach(q => sh.line([[f + q, 21], [f + q, 13]], { w: .65 }));
  };
  drawCat(sh, cat, fit, t, { S: [[-70, -74], [72, -76]], L: [-80, -28], R: [82, -28], bend: [10, -10], ...o, legs: [], sy: (o.sy || 1) * .97, sx: o.sx || 1.01, sway: w * .5, tail: [[-42, -26], [-104, -18], [-124, 20], [-112, 54]],
    hold: (R, L, W) => { leg(-1); leg(1); if (hook.front) hook.front(); if (o.hold) o.hold(R, L, W); } });
}

// Standing sideways with a pan held out in front at height y, tossing a fish.
function fry(sh, cat, fit, t, y) {
  const at = t => { const p = K.pose('cook', ((t % 1.8) + 1.8) % 1.8, B); return p.R[1] - B.shoulder[1][1] - 20; }, p = K.pose('cook', t % 1.8, B), d = at(t), v = d - at(t - .07);
  side(sh, cat, fit, t, { sy: p.sy, sx: 1, lean: .03 - d * .002, look: [1, clamp(p.look[1], -.9, .5)], blink: false, pin: 1, R: [122, y + d * .9], L: [-68 - d * .25, -33 - Math.abs(d) * .2], wrist: [0, clamp(v * .05, -.4, .4)], carry: R => { K.fish(sh, B, R[0] + 74, R[1] - 20 - p.fishY, p.fishA); K.pan(sh, B, R[0], R[1], p.pan + clamp(v * .02, -.16, .16)); } });
}

// ---------- actions ----------
const ACTIONS = {
  // Sits, looks about, then licks a paw and wipes its face with it.
  Sit: { len: 12, draw(sh, cat, fit, t) {
    const go = (a, b, c, d) => ease(span(t, a, b)) * (1 - ease(span(t, c, d))), x = go(1.6, 2, 3.4, 3.9) - go(4, 4.5, 5.6, 6.1), k = go(7, 7.5, 10.9, 11.4), wipe = t > 9 ? Math.sin((t - 9) * 7) * go(9, 9.3, 10.5, 10.9) : 0, lick = t > 7.4 && t < 9; shadow(sh, 0, 104);
    sit(sh, cat, fit, t, { face: k > .4 ? (lick ? 'Blep' : 'Calm') : 'Bored', blink: k < .1, turn: x * .7, look: [x * .8, k > .4 ? .6 : 0], sy: 1 + .012 * Math.sin(t * 2.6), pitch: -.18 * k, R: [lerp(19, 40 + wipe * 13, k), lerp(-20, lerp(-98 + Math.sin(t * 9) * 4, -118 + wipe * 15, ease(span(t, 8.85, 9.2))), k)], wrist: [0, -.3 * k + wipe * .25], S: [[-34, -66], [lerp(36, 66, k), lerp(-66, -72, k)]], bend: [5, -5 - 12 * k] });
  } },
  Walk: { len: 1, draw(sh, cat, fit, t) {
    const a = t * TAU; shadow(sh, 0, 84);
    side(sh, cat, fit, t, { sway: Math.sin(a), lean: .04, sy: 1 + .02 * Math.cos(a * 2), legs: [0, Math.PI].map((o, i) => [(i ? 28 : -16) + Math.sin(a + o) * 24, -Math.max(0, Math.cos(a + o)) * 14]), L: [-66 + Math.sin(a) * 14, -34], R: [90 - Math.sin(a) * 14, -34 - Math.max(0, -Math.sin(a)) * 5], blink: false });
  } },
  'Look around': { len: 5.2, draw(sh, cat, fit, t) {
    const go = (a, b, c, d) => ease(span(t, a, b)) * (1 - ease(span(t, c, d))), x = go(.4, .75, 1.6, 2.1) - go(1.6, 2.1, 2.9, 3.3), y = go(3.4, 3.7, 4.5, 4.8); shadow(sh, 0, 84);
    drawCat(sh, cat, fit, t, { turn: x, pitch: y - Math.abs(x) * .1, look: [x * .8, -y * .6], blink: false, face: 'Bored', sy: 1 + .01 * Math.sin(t * 3.9) });
  } },
  'Say no': { len: 2.4, draw(sh, cat, fit, t) {
    const k = span(t, .3, .5) * (1 - span(t, 1.6, 1.8)), x = Math.sin((t - .3) * 13) * k; shadow(sh, 0, 84);
    drawCat(sh, cat, fit, t, { turn: x * .85, face: 'Sulking', look: [0, 0], blink: false, L: [-46, -36], R: [46, -36], bend: [9, -9] });
  } },
  'Say yes': { len: 2.4, draw(sh, cat, fit, t) {
    const k = span(t, .3, .5) * (1 - span(t, 1.6, 1.8)), y = Math.sin((t - .3) * 11) * k; shadow(sh, 0, 84);
    drawCat(sh, cat, fit, t, { pitch: -y, sy: 1 - .025 * y, face: 'Happy', blink: false });
  } },
  Jump: { len: 1.4, draw(sh, cat, fit, t) {
    const up = span(t, .25, .95), h = Math.sin(up * Math.PI) * 92, air = up > 0 && up < 1, k = keys(t, [[0, 0], [.18, -.2], [.5, 1.05], [.64, 1], [.76, 1], [1.04, -.12], [1.2, 0]]), sh0 = [lerp(-57, -72, clamp(k)), lerp(-64, -92, clamp(k))], sh1 = [-sh0[0], sh0[1]], cr = bump(t, .02, .28) + bump(t, .93, 1.2) * 1.1; shadow(sh, 0, 88 - h * .4);
    group(sh, `translate(0 ${f1(-h)})`, () => drawCat(sh, cat, fit, t, { sy: 1 - .16 * cr + (air ? .05 : 0), face: air ? 'Happy' : 'Bored', blink: false, legs: air ? [[-40, 6], [34, 2]] : null, S: [sh0, sh1], L: arcTo(sh0, [-74, -33], [-122, -134], k), R: arcTo(sh1, [74, -33], [122, -138], k), bend: [9, -9], sway: air ? -1 : .3 }));
    if (t > .95 && t < 1.25) { const k = span(t, .95, 1.25);[-1, 1].forEach(d => puff(sh, d * (100 + k * 30), -4, 13 * (1 - k * .5))); }
  } },
  'Dodge roll': { len: 2.2, draw(sh, cat, fit, t) {
    const k = span(t, .3, 1.05), e = ease(k), rolling = k > 0 && k < 1, x = lerp(-70, 60, e) * (1 - ease(span(t, 1.85, 2.15))) - 70 * ease(span(t, 1.85, 2.15)), dz = t >= 1.05 && t < 1.85, tuck = ease(span(t, .14, .32)) * (1 - ease(span(t, 1.05, 1.28)));
    shadow(sh, x, 80);
    if (rolling) [-180, -120, -60].forEach((y, i) => sh.line([[x - 118 - i % 2 * 18, y], [x - 160 - i % 2 * 26, y]], { w: .8 }));
    group(sh, `translate(${f1(x)} ${f1(rolling ? -6 - 16 * Math.sin(k * Math.PI) : 0)}) rotate(${f1(e * 360)} 0 -108)`, () => drawCat(sh, cat, fit, t, rolling ? { sy: .9, sx: 1.02, face: 'Strain', legs: [[-20, -14], [20, -14]], L: [-26, -44], R: [34, -44], tail: [[-80, -42], [-104, -30], [-116, -62], [-108, -96]], sway: 0 } : { L: [lerp(-68, -26, tuck) - (dz ? Math.sin(t * 9) * 5 : 0), lerp(-33, -44, tuck)], R: [lerp(68, 34, tuck) - (dz ? Math.sin(t * 9) * 5 : 0), lerp(-33, -44, tuck)], face: dz ? 'Dizzy' : 'Fierce', lean: dz ? .07 * Math.sin(t * 9) : t < .3 ? .16 * ease(t / .3) : 0, sy: t < .3 ? 1 - .1 * ease(t / .3) : 1, blink: false }));
    if (dz) for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; sh.shape(star(x + Math.cos(a) * 84, -262 + Math.sin(a) * 16, 11), '#ffd84a', { w: .6 }); }
  } },
  'Slash a sock': { len: 1.8, fit: 'Ninja', draw(sh, cat, fit, t) {
    const p = K.pose('slash', t, B);
    group(sh, 'translate(-52 0) scale(.86)', () => {
      K.sockMonster(sh, B, 196, t);
      drawCat(sh, cat, fit, t, { sx: p.sx, sy: p.sy, lean: p.lean, turn: .5, face: p.mouth > .3 ? 'Yell' : 'Fierce', blink: false, R: p.R, L: [-70, -36], bend: [7, p.bend[1]], hold: R => {
        if (p.arc != null) { const s = [70, -76], a0 = lerp(-1.75, .1, p.arc), out = [], inn = []; for (let i = 0; i <= 16; i++) { const a = lerp(a0, .32, i / 16), r2 = 200 - 50 * Math.sin(i / 16 * 2.5 + .1); out.push([s[0] + Math.cos(a) * 200, s[1] + Math.sin(a) * 200]); inn.unshift([s[0] + Math.cos(a) * r2, s[1] + Math.sin(a) * r2]); } sh.add(`<path d="${poly(out.concat(inn))}" fill="#ffe27a" opacity="${f1(1 - p.arc * .6)}"/>`); }
        K.sword(sh, B, R[0], R[1], p.sword);
      } });
    });
  } },
  'Lift weights': { len: 2.4, fit: 'Gym kit', draw(sh, cat, fit, t) {
    const k = keys(t, [[0, 0], [.22, -.08], [.86, 1.04], [1, 1], [1.62, 1], [2.14, -.05], [2.4, 0]]), y = lerp(-44, -92, k), sh2 = k > .2 && t < 1.7 ? Math.sin(t * 50) * 1.2 : 0; shadow(sh, 0, 92);
    drawCat(sh, cat, fit, t, { sy: lerp(.95, 1.02, k), sx: 1.01, face: t > .98 && t < 1.66 ? 'Bored' : 'Strain', blink: false, S: [[-78, -80 - 3 * k], [80, -80 - 3 * k]], L: [-100 + sh2, y], R: [102 + sh2, y], elbow: [[-1, 1, 15], [1, 1, 15]], wrist: [.25 * k, -.25 * k], legs: [[-40, 0], [34, 0]], hold: (R, L) => {
      const yy = R[1]; sh.shape([[-168, yy - 4, 1], [170, yy - 4, 1], [170, yy + 4, 1], [-168, yy + 4, 1]], '#c9d2d8', { w: .8 });
      [-1, 1].forEach(d => { sh.shape([[d * 126 - 9, yy - 38], [d * 126 + 9, yy - 38], [d * 126 + 9, yy + 38], [d * 126 - 9, yy + 38]], '#ef5160'); sh.shape([[d * 148 - 8, yy - 26], [d * 148 + 8, yy - 26], [d * 148 + 8, yy + 26], [d * 148 - 8, yy + 26]], '#5a8dee'); });
    } });
  } },
  'Skip rope': { len: .8, fit: 'Gym kit', draw(sh, cat, fit, t) {
    const a = t / .8 * TAU, hop = Math.max(0, Math.cos(a)) * 34, y = Math.cos(a), front = Math.sin(a) < 0, hx = Math.sin(a) * 6, hy = -Math.cos(a) * 7; shadow(sh, 0, 88 - hop * .5);
    const rope = () => { const mid = y > 0 ? lerp(-90, 2, y) : lerp(-90, -312, -y), w = 150; sh.line([[-120 - hx, -84 - hop + hy], [-w, lerp(-86, mid, .55)], [-80, mid - (y > 0 ? 6 : -10)], [0, mid], [80, mid - (y > 0 ? 6 : -10)], [w, lerp(-86, mid, .55)], [122 + hx, -84 - hop + hy]], { col: '#e2402f', w: 1.2 }); };
    if (!front) rope();
    group(sh, `translate(0 ${f1(-hop)})`, () => drawCat(sh, cat, fit, t + 1, { sy: 1 - .06 * Math.max(0, -Math.cos(a)), S: [[-72, -80], [74, -80]], L: [-116 - hx, -82 + hy], R: [118 + hx, -82 + hy], elbow: [[-.2, 1, 13], [.2, 1, 13]], wrist: [-Math.cos(a) * .3, Math.cos(a) * .3], legs: hop > 8 ? [[-32, 5], [28, 5]] : null, blink: false, sway: Math.sin(a) * .5 }));
    if (front) rope();
  } },
  // Pulls the broom back, then pushes it away from the hip. The top paw is the pivot and the body goes with the push.
  'Sweep up': { len: 1.4, draw(sh, cat, fit, t) {
    const at = t => keys(((t % 1.4) + 1.4) % 1.4, [[0, 0], [.14, -.08], [.52, 1.06], [.74, 1], [1.4, 0]]), s = at(t), v = clamp((s - at(t - .07)) * 3.2, -1, 1), b = at(t + .07), a = lerp(.12, -.46, s), up = keys(t, [[0, 0], [.4, 0], [.62, 7], [.9, 0], [1.4, 0]]);
    const T = [lerp(102, 119, s), -90 * Math.cos(a)], along = d => [T[0] - Math.sin(a) * d, T[1] + Math.cos(a) * d - up], cut = (x, y) => { const p = along(y); return [p[0] + Math.cos(a) * x, p[1] + Math.sin(a) * x]; }; shadow(sh, -26 + 5 * b, 84);
    group(sh, `translate(${f1(-36 + 5 * b)} 0)`, () => {
      const lean = lerp(-.02, .07, b), un = q => [q[0] + q[1] * lean, q[1]];   // the paws stay on the handle however far it leans
      drawCat(sh, cat, fit, t, { lean, sx: 1, sy: 1, turn: .85, pitch: -.1, look: [1, .75], blink: false, sway: -b * .9 + .3, S: [[54, -68], EDGE], L: un(along(0)), R: un(along(33)), elbow: [[-.2, 1], [-.5, 1]], wrist: [.25 - .2 * v, .1 + .35 * v], hold: () => {
        sh.shape([[...cut(-4, -18), 1], [...cut(4, -18), 1], [...cut(4, 52), 1], [...cut(-4, 52), 1]], '#c98b52');
        const w = -v * 9; sh.shape([[...cut(-14, 50), 1], [...cut(14, 50), 1], [...cut(26 + w, 90), 1], [...cut(-26 + w, 90), 1]], '#ffd45e'); [-8, 0, 8].forEach(q => sh.line([cut(q, 60), cut(q * 1.3 + w * .3, 73), cut(q * 1.8 + w, 85)], { w: .6 })); sh.line([cut(-16, 59), cut(16, 59)], { col: '#e2402f', w: 1.4 });
      } });
      const k = span(t, .3, 1); if (k > 0 && k < 1) { puff(sh, 190 + k * 26, -5 - k * 12, 14 * (1 - k * .8)); puff(sh, 206 + k * 34, -3 - k * 26, 9 * (1 - k * .8)); }
    });
  } },
  'Carry laundry': { len: 1, draw(sh, cat, fit, t) {
    const a = t * TAU, w = Math.sin(a) * 5; shadow(sh, 0, 88);
    group(sh, 'translate(-24 0)', () => side(sh, cat, fit, t, { blink: false, lean: -.04, look: [1, .5], sway: Math.sin(a), legs: [0, Math.PI].map((o, i) => [(i ? 28 : -16) + Math.sin(a + o) * 14, -Math.max(0, Math.cos(a + o)) * 10]), L: [84, -30 + Math.abs(w) * .6 - 6], R: [124, -40], elbow: [[-.3, 1, 16], [-.6, 1]], hold: () => group(sh, `translate(98 ${f1(Math.abs(w) * .6 - 6)}) scale(.86)`, () => {
      const X = 8, bk = '#e9c188', q = (x, y) => [X + x + w * (-y - 76) / 40, y];
      // heap: a jumper, a towel and trousers, all folded over each other
      sh.shape([q(-60, -70), q(-68, -96), q(-46, -114), q(-14, -110), q(10, -122), q(44, -112), q(66, -94), q(60, -70)], '#8fd0ea');
      sh.shape([q(-8, -72), q(-2, -104), q(12, -121), q(44, -113), q(67, -92), q(62, -70)], '#f7b6cf'); sh.line([q(14, -108), q(24, -98), q(38, -101), q(42, -110)]);
      sh.line([q(-54, -98), q(-38, -92), q(-20, -96)], { w: .7 }); sh.line([q(-50, -86), q(-30, -82), q(-12, -88)], { w: .7 });
      sh.shape([[X - 74, -76, 1], [X + 74, -76, 1], [X + 62, -14, 1], [X - 62, -14, 1]], bk);
      [-58, -41, -26].forEach(y => sh.line([[X - 70 + (y + 76) * .18, y], [X + 70 - (y + 76) * .18, y]], { w: .5 })); [-44, -22, 0, 22, 44].forEach(k => sh.line([[X + k, -74], [X + k * .86, -16]], { w: .5 }));
      // striped towel hanging over the front
      const tw = [[X - 50, -88, 1], [X - 12, -90, 1], [X - 10 + w * .3, -44, 1], [X - 46 + w * .3, -42, 1]]; sh.fill(tw, '#fff'); sh.inside(tw, () => [-78, -64, -50].forEach(y => sh.line([[X - 60, y], [X, y - 1]], { col: '#5a8dee', w: 1.5 }))); sh.line(tw, { closed: true });
      // sock hanging off the side
      const so = [[X + 22, -88, 1], [X + 42, -88, 1], [X + 42 + w * .3, -58], [X + 58 + w * .5, -48], [X + 54 + w * .5, -36], [X + 32 + w * .4, -37], [X + 22 + w * .3, -52]]; sh.fill(so, '#fff'); sh.inside(so, () => { sh.fill([[X + 10, -92, 1], [X + 50, -92, 1], [X + 50, -78, 1], [X + 10, -78, 1]], '#e2402f'); sh.dot(X + 58 + w * .5, -40, 9, '#e2402f'); }); sh.line(so, { closed: true });
    }) }));
  } },
  'Cook a fish': { len: 1.8, fit: 'Chef', draw(sh, cat, fit, t) {
    shadow(sh, -44, 80);
    group(sh, 'translate(-50 0) scale(.92)', () => fry(sh, cat, fit, t, B.shoulder[1][1] + 6));
  } },
  'Eat noodles': { len: 1.6, draw(sh, cat, fit, t) {
    const k = (t / .8) % 1, lift = Math.sin(t / 1.6 * TAU); shadow(sh, 0, 92);
    drawCat(sh, cat, fit, t, { face: 'Slurp', sy: 1 + .012 * lift, L: [-46, -40], R: [90 + lift * 2, -94 + lift * 9], S: [[-57, -64], [76, -74]], elbow: [[-1, .6, 12], [.7, 1, 15]], wrist: [0, -lift * .15], hold: R => {
      for (let i = -2; i <= 2; i++) { const p = []; for (let y = 0; y <= 6; y++) p.push([9 + i * lerp(3.4, 9, y / 6) + Math.sin(y * 1.5 + k * TAU + i) * 2.6, -112 + y * 9.5]); sh.line(p, { w: 1.7 }); sh.line(p, { col: '#ffe08a', w: .95 }); }
      sh.oval(9, -110, 12, 6, null, { w: .8 });
      sh.shape([[-52, -56, 1], [8, -60], [70, -56, 1], [56, -24], [34, -10, 1], [-16, -10, 1], [-40, -24]], '#e2402f'); sh.line([[-50, -46], [8, -42], [68, -46]], { col: '#fff', w: 1.1 }); sh.shape([[-52, -56], [8, -66], [70, -56], [8, -49]], '#ffd9a0', { w: .8 }); sh.oval(38, -58, 10, 5, '#fff', { w: .6 }); sh.dot(38, -58, 3, PINK);
      [-3, 4].forEach(q => sh.line([[R[0] + 16, R[1] - 12 + q], [-4, -88 + lift * 6 + q * 1.4]], { w: 1.2, col: '#8a4b2a' }));
    } });
  } },
  'Open a pack': { len: 3.2, draw(sh, cat, fit, t) {
    const shake = t < .8 ? Math.sin(t * 38) * 3 * span(t, .1, .7) : 0, tear = ease(span(t, .85, 1.15)), pop = ease(span(t, 1.15, 1.6)), done = 1 - span(t, 2.95, 3.2); shadow(sh, 0, 88);
    const X = 8 + shake;
    drawCat(sh, cat, fit, t, { face: t < .85 ? 'Peek' : pop < .3 ? 'Strain' : 'Wow', blink: false, sy: 1 + .03 * bump(t, 1.15, 1.6), S: [[-78, -80], [82, -80]], L: [X - 54, -44], R: arcTo([82, -80], [X + 54, -70], [126, -116], tear * done), bend: [12, -11], behind: () => {
      if (pop > 0) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .5, r0 = 150, r1 = 150 + 34 * pop * done, c = [0, -170]; sh.line([[c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0], [c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1]], { col: '#ffc93c', w: 2 }); }
    }, hold: R => {
      const z = (y, n = 8, amp = 5) => Array.from({ length: n + 1 }, (_, i) => [X - 46 + 92 * i / n, y + (i % 2 ? amp : -amp), 1]);
      if (pop > 0) { const y = lerp(-60, -286, pop) + Math.sin(t * 5) * 4; sh.add(`<g opacity="${f1(done)}" transform="translate(${f1(X)} ${f1(y)}) scale(${f1(lerp(.4, .95, pop))})">`); sh.shape([[-46, 24, 1], [-52, -24, 1], [-24, -2, 1], [0, -36, 1], [24, -2, 1], [52, -24, 1], [46, 24, 1]], '#ffd84a'); [[-26, '#ef4a5e'], [0, '#5a8dee'], [26, '#ef4a5e']].forEach(([q, c]) => sh.oval(q, 10, 6, 6, c, { w: .6 })); sh.add('</g>'); }
      const open = tear > 0; const p = (open ? z(-96) : [[X - 46, -112, 1], [X + 46, -112, 1]]).concat([[X + 46, -14, 1], [X - 46, -14, 1]]); sh.shape(p, '#6f5cc0');
      if (!open) sh.line([[X - 46, -97], [X + 46, -97]], { w: .6 }); sh.line([[X - 46, -24], [X + 46, -24]], { w: .6 });
      sh.oval(X, -58, 24, 21, '#ffd84a', { w: .9 }); sh.shape([[X - 13, -50, 1], [X - 14, -72, 1], [X - 5, -65, 1], [X + 5, -65, 1], [X + 14, -72, 1], [X + 13, -50], [X, -45]], INK, { w: .4 });
      if (open && done > .5) { const q = rotAt([[-40, -7, 1], [20, -7, 1], [22, 6, 1], [10, 2, 1], [-2, 8, 1], [-14, 2, 1], [-26, 8, 1], [-40, 4, 1]], R[0] - 4, R[1] - 12, -.5); sh.shape(q, '#6f5cc0'); }
    } });
  } },
  Nap: { len: 4.8, fit: 'Pyjamas', draw(sh, cat, fit, t) {
    const b = Math.sin(t / 2.4 * TAU); shadow(sh, 6, 132);
    sh.shape([[-128, -4], [-134, -20], [-60, -28], [60, -28], [138, -20], [132, -4], [0, 2]], '#5a8dee'); [-90, -30, 30, 90].forEach(x => sh.line([[x, -24], [x + 3, -4]], { col: '#fff', w: 1.4 }));
    group(sh, 'translate(0 -6)', () => drawCat(sh, cat, fit, t, { face: 'Asleep', sy: .72 + .018 * b, sx: 1.2 - .012 * b, legs: [], blink: false, L: [-34, -26], R: [46, -26], S: [[-56, -52], [62, -52]], bend: [6, -6], tail: [[-78, -36], [-116, -22], [-140, -44], [-128, -84]], sway: b * .4 }));
    const r = 9 + 8 * (b + 1) / 2; sh.oval(16 + r * .8, -92 + r * .5, r, r, '#d6effb', { w: .6, }); sh.dot(16 + r * .5, -96 + r * .3, r * .2, '#fff');
  } },
};

const faceView = fit => { const top = Math.min(-272, outfit(fit).tall || 0), h = -16 - top; return [-h * .625, top, h * 1.25, h].map(f1); };

const seed = t => 1 + Math.floor(t * 6) % 3, sheet = (t, still) => new Sheet(B.pen, INK, still ? 1 : seed(t));
const CLOTHES = ['Puffer', 'Striped tee', 'Hoodie', 'Dungarees', 'Raincoat', 'Office', 'Scarf', 'Gym kit', 'Pyjamas', 'Summer dress', 'Denim jacket', 'Holiday shirt', 'Trench coat', 'Green cap'];
root.Marker = {
  EXTRAS, kit: { worn, earAt, keys, swing, ARC, arcTo, act, drawCat, side, EDGE, elbow, fry, sit, seat, hook, shadow, puff, star, heart, group, B, INK },   // used by game.js
  CLOTHES,
  HUES, PATTERNS, paint, FUNKY: [...Object.keys(FUNKY), 'Confetti'],
  CATS, OUTFITS, PIECES, SETS, outfit, alike, EXPR, ACTIONS, faceView,
  FACEVIEW: [-160, -272, 320, 256], VIEW: [-206, -390, 412, 412],
  face(name, t, cat, fit, still) { const sh = sheet(t, still); drawCat(sh, cat, fit, t, { face: name, sy: 1 + .01 * Math.sin(t * 3.9), look: [0, 0], blink: typeof EXPR[name].eye === 'object' }); return sh.out.join(''); },
  action(name, t, cat, fit, still) { const A = ACTIONS[name], sh = sheet(t, still); t = ((t % A.len) + A.len) % A.len; A.draw(sh, cat, fit === 'Auto' || !fit ? A.fit || 'None' : fit, t); return sh.out.join(''); },
  stand(t, cat, fit, still, aim) { const sh = sheet(t, still); shadow(sh, 0, 84); drawCat(sh, cat, fit, t, { sy: 1 + .012 * Math.sin(t * 3.9), look: aim ? [aim[0] * .8, -aim[1] * .6] : [Math.sin(t * .9) > .3 ? .9 : 0, 0], turn: aim ? aim[0] : .55 * ease(span(Math.sin(t * .9), .25, .45)), pitch: aim ? aim[1] : 0 }); return sh.out.join(''); },
};
})(typeof module !== 'undefined' ? module.exports : window);
