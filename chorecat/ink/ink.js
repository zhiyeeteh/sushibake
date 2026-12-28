// Hand-drawn cats, drawn by code as SVG. No image files.
// scene(style, action, t) returns SVG markup for one moment in time (t in seconds).
// Coordinates: the cat stands at x=0, the floor is y=0, up is negative.
(function (root) {
'use strict';

// ---------- small maths ----------
const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const span = (t, a, b) => clamp((t - a) / (b - a));
const hash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const noise = (x, s) => { const i = Math.floor(x), f = x - i; return lerp(hash(i, s), hash(i + 1, s), f * f * (3 - 2 * f)); };
const f1 = v => Math.round(v * 10) / 10;

// ---------- lines ----------
// Points are [x, y] or [x, y, 1] where 1 marks a sharp corner (an ear tip).
// curve() returns a list of runs, split at the corners, each a dense list of points.
function curve(pts, closed) {
  const n = pts.length, runs = [[]], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    let p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    let p3 = closed ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)];
    if (p1[2]) p0 = p1;
    if (p2[2]) p3 = p2;
    const steps = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4));
    if (p1[2] && runs[runs.length - 1].length > 1) runs.push([]);
    for (let s = runs[runs.length - 1].length ? 1 : 0; s <= steps; s++) {
      const u = s / steps, u2 = u * u, u3 = u2 * u;
      const c = k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u3);
      runs[runs.length - 1].push([c(0), c(1)]);
    }
  }
  return runs;
}
const flat = runs => [].concat(...runs);
const poly = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
const fillPath = (pts, col, extra = '') => `<path d="${poly(pts)}" fill="${col}" ${extra}/>`;

function normals(pts) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
}
// One pen stroke: a filled shape whose thickness changes along its length.
function stroke(run, pen, seed, col) {
  if (run.length < 2) return '';
  const nn = normals(run), L = [], R = [];
  let len = 0; const at = run.map((p, i) => (len += i ? Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0));
  run.forEach((p, i) => {
    const [nx, ny] = nn[i], d = at[i];
    const off = noise(d / 26, seed) * pen.wob;
    let w = pen.w * (1 + noise(d / 34, seed + 9) * pen.vary);
    if (pen.brush) w *= 0.55 + 0.75 * Math.abs(nx * 0.85 + ny * 0.25);        // fat downstrokes, thin sideways ones
    if (pen.taper) w *= 0.35 + 0.65 * Math.sqrt(clamp(Math.min(d, len - d) / pen.taper));
    const rough = pen.rough ? noise(d / 3.2, seed + 3) * pen.rough : 0;
    const rough2 = pen.rough ? noise(d / 3.2, seed + 5) * pen.rough : 0;
    L.push([p[0] + nx * (off + w / 2 + rough), p[1] + ny * (off + w / 2 + rough)]);
    R.push([p[0] + nx * (off - w / 2 + rough2), p[1] + ny * (off - w / 2 + rough2)]);
  });
  const cap = (a, b) => `<circle cx="${f1((a[0] + b[0]) / 2)}" cy="${f1((a[1] + b[1]) / 2)}" r="${f1(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2)}" fill="${col}"/>`;
  return fillPath(L.concat(R.reverse()), col) + cap(L[0], R[R.length - 1]) + cap(L[L.length - 1], R[0]);
}

const PENS = {
  brush: { w: 7.5, wob: 1.5, vary: 0.28, brush: 1, rough: 0.75, taper: 10 },
  marker: { w: 4, wob: 0.9, vary: 0.12, rough: 0.22 },
  soft: { w: 4.2, wob: 0.5, vary: 0.12, taper: 26 },
  blend: { w: 4.6, wob: 0.9, vary: 0.2, rough: 0.2, taper: 14 },
};

// ---------- a sheet to draw on ----------
let uid = 0;
class Sheet {
  constructor(pen, ink, seed) { this.pen = pen; this.ink = ink; this.seed = seed; this.out = []; this.k = 0; }
  add(s) { this.out.push(s); return this; }
  // Outline. gaps: list of [from,to] fractions left open, used for fur.
  line(pts, o = {}) {
    const pen = { ...this.pen, ...(o.pen || {}) }; if (o.w) pen.w *= o.w; if (pen.tint && o.col && o.col !== this.ink) pen.w *= pen.tint;
    curve(pts, o.closed).forEach(run => {
      const s = this.seed * 17 + (++this.k);
      if (o.fur) this.furry(run, pen, s, o); else this.add(stroke(run, pen, s, o.col || this.ink));
    });
  }
  // Fur outline: the line breaks up and short hairs poke out where it does.
  furry(run, pen, s, o) {
    const n = run.length, nn = normals(run), k0 = this.k; let i = 0, chunk = 0;
    while (i < n - 1) {
      const long = 16 + Math.floor((hash(k0 * 5 + chunk, 1) + 1) * 7), e = Math.min(n - 1, i + long);
      this.add(stroke(run.slice(i, e + 1), pen, s + chunk, o.col || this.ink));
      if (e < n - 6) for (let h = 0; h < 2; h++) {
        const j = Math.min(n - 1, e + 1 + h * 2), p = run[j], m = nn[j], a = run[Math.min(n - 1, j + 1)], d = [a[0] - p[0], a[1] - p[1]];
        this.add(stroke([[p[0] - m[0], p[1] - m[1]], [p[0] - m[0] * 4 * o.fur + d[0], p[1] - m[1] * 4 * o.fur + d[1]]], { ...pen, w: pen.w * .75, taper: 0 }, s + h, o.col || this.ink));
      }
      i = e + 5; chunk++;
    }
  }
  fill(pts, col, o = {}) { this.add(fillPath(flat(curve(pts, true)), col, o.extra)); }
  shape(pts, col, o = {}) { if (col) this.fill(pts, col); this.line(pts, { closed: true, ...o }); }
  // Draw things that only show inside a shape (markings on a coat).
  inside(pts, draw) {
    const id = 'c' + (++uid);
    this.add(`<clipPath id="${id}"><path d="${poly(flat(curve(pts, true)))}"/></clipPath><g clip-path="url(#${id})">`); draw(); this.add('</g>');
  }
  // Draw things that only show outside a shape and above a height.
  outside(pts, floor, draw) {
    const P = flat(curve(pts, true)), n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, area = P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
    const hole = P.map(p => [cx + (p[0] - cx) * 1.012, cy + (p[1] - cy) * 1.012]); if (area > 0) hole.reverse();   // it has to run the other way round from the box to cut a hole in it
    const id = 'c' + (++uid), box = y => [[-600, -600, 1], [600, -600, 1], [600, y, 1], [-600, y, 1]];
    this.inside(box(floor), () => { this.add(`<clipPath id="${id}"><path d="${poly(box(600))}${poly(hole)}"/></clipPath><g clip-path="url(#${id})">`); draw(); this.add('</g>'); });
  }
  oval(x, y, rx, ry, col, o = {}) { this.shape(ring(x, y, rx, ry, o.rot), col, o); }
  blob(x, y, rx, ry, col, rot) { this.fill(ring(x, y, rx, ry, rot), col); }
  dot(x, y, r, col) { this.blob(x, y, r, r, col || this.ink); }
}
const ring = (x, y, rx, ry, rot = 0, n = 10) => Array.from({ length: n }, (_, i) => {
  const a = i / n * TAU, c = Math.cos(rot), s = Math.sin(rot), px = Math.cos(a) * rx, py = Math.sin(a) * ry;
  return [x + px * c - py * s, y + px * s + py * c];
});
const rotAt = (pts, x, y, a) => pts.map(p => { const c = Math.cos(a), s = Math.sin(a); return [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c, p[2]]; });

// ---------- limbs ----------
function noodle(from, to, bend, n = 9) {
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2, dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1;
  const c = [mx - dy / l * bend, my + dx / l * bend];
  return Array.from({ length: n }, (_, i) => { const u = i / (n - 1), v = 1 - u; return [v * v * from[0] + 2 * v * u * c[0] + u * u * to[0], v * v * from[1] + 2 * v * u * c[1] + u * u * to[1]]; });
}
function limb(sh, mid, w0, w1, col, o = {}) {
  const nn = normals(mid), L = [], R = [];
  mid.forEach((p, i) => { const w = lerp(w0, w1, i / (mid.length - 1)) / 2, n = nn[i]; L.push([p[0] + n[0] * w, p[1] + n[1] * w]); R.push([p[0] - n[0] * w, p[1] - n[1] * w]); });
  const body = L.concat(R.slice().reverse());
  if (!o.round) sh.dot(mid[0][0], mid[0][1], w0 * .46, o.cap || col);   // rounded shoulder
  sh.add(fillPath(body, col));
  if (o.marks) { const id = 'c' + (++uid); sh.add(`<clipPath id="${id}"><path d="${poly(body)}"/></clipPath><g clip-path="url(#${id})">`); o.marks(mid, nn); sh.add('</g>'); }
  if (o.round) { // closed tip, for tails
    const e = mid[mid.length - 1], d = [e[0] - mid[mid.length - 2][0], e[1] - mid[mid.length - 2][1]], l = Math.hypot(...d) || 1, r = w1 * .55;
    const tip = [e[0] + d[0] / l * r, e[1] + d[1] / l * r];
    const all = L.concat([tip], R.slice().reverse());
    sh.fill(all, o.tip || col); sh.add(fillPath(body, col));
    if (o.marks) { const id = 'c' + (++uid); sh.add(`<clipPath id="${id}"><path d="${poly(body)}"/></clipPath><g clip-path="url(#${id})">`); o.marks(mid, nn); sh.add('</g>'); }
    sh.line(all, { fur: o.fur });
  } else { sh.line(L); sh.line(R); }
}
function paw(sh, S, x, y, a, col, r) {
  if (S.mitten) { // a round mitten, open at the wrist, with two short lines that make three equal toes
    const f = [[-r * .55, -r * .78], [-r * .05, -r * 1.12], [r * .6, -r * 1.16], [r * 1.16, -r * .78], [r * 1.38, 0], [r * 1.16, r * .78], [r * .6, r * 1.16], [-r * .05, r * 1.12], [-r * .55, r * .78]];
    const p = rotAt(f, x, y, a); sh.fill(p, col); sh.line(p);
    [-1, 1].forEach(k => sh.line(rotAt([[r * 1.22, r * .42 * k], [r * .92, r * .4 * k], [r * .66, r * .34 * k]], x, y, a), { w: .72 }));
  } else {
    sh.oval(x, y, r * 1.1, r, col, { rot: a });
    [-.32, .32].forEach(k => sh.line(rotAt([[r * .45, r * k], [r * 1.0, r * k * 1.15]], x, y, a), { w: .75 }));
  }
}

// ---------- markings shared by the coats ----------
const furMarks = (sh, list, col) => list.forEach(([x, y, w, flip], i) => {
  const p = [], n = 5; for (let k = 0; k <= n; k++) p.push([x + (k / n - .5) * w, y + Math.sin(k / n * Math.PI) * 5 * (flip ? -1 : 1), 0]);
  for (let k = n; k >= 0; k--) p.push([x + (k / n - .5) * w * .86 + (k % 2 ? 3 : -1), y + 7 + Math.sin(k / n * Math.PI) * 5 * (flip ? -1 : 1) + (k % 2 ? 4 : 0), 1]);
  sh.fill(p, col);
});

// ---------- the four styles ----------
const STYLES = {
  A: {
    name: 'Brush', pen: PENS.brush, ink: '#111', white: '#fff', coat: '#f08a24', dark: '#c9630f', bg: '#0f6f6a', panel: 1, steel: '#fff', hatCol: '#fff', cloth: '#e2402f', sock: '#fff', sockTrim: '#e2402f', fish: '#fff',
    head: [[-72, -190], [-62, -214], [-56, -268, 1], [-28, -230, 1], [0, -228], [26, -231, 1], [58, -270, 1], [66, -212], [76, -188], [62, -160], [30, -148], [0, -146], [-32, -148], [-60, -162]],
    body: [[-40, -168], [-72, -128], [-94, -70], [-84, -26], [-40, -18], [0, -20], [44, -18], [86, -26], [94, -72], [70, -128], [40, -168]],
    neck: [0, -156], shoulder: [[-66, -118], [58, -118]], rest: [[-96, -44], [92, -44]], arm: [26, 22], paw: 13, leg: [30, 22], legs: [-40, 34], tail: [[-78, -36], [-128, -8], [-168, -40], [-178, -88]], tailW: [15, 13],
    hat: [0, -226, 1], face: [4, -186],
    drawFace(sh, S, p, x, y) {
      moustache(sh, S, x, y + 14, 1, p);
      eyes2(sh, S, x, y - 6, 17, 4.6, p);
      sh.fill([[x - 9, y + 4, 1], [x + 9, y + 3, 1], [x + 1, y + 13, 1]], S.ink);
      mouth(sh, x, y + 12, 9, p, S, 8);
      whiskers(sh, x, y + 8, 48, 52, 1);
    },
    coatHead(sh, S) { sh.fill([[-90, -290], [-14, -240, 1], [-20, -212], [-46, -192], [-90, -186]], S.coat); sh.fill([[90, -290], [18, -240, 1], [22, -210], [50, -190], [90, -186]], S.coat); },
    coatBody(sh, S) { sh.fill([[30, -40], [40, -84], [80, -104], [110, -60], [100, -10], [50, -8]], S.coat); },
  },
  B: {
    name: 'Marker', pen: PENS.marker, ink: '#151515', white: '#fff6e6', coat: '#f39b3d', dark: '#d97a1f', bg: '#ffffff', steel: '#dfe9ef', hatCol: '#ffffff', cloth: '#5a8dee', sock: '#f7b6cf', sockTrim: '#e1628f', fish: '#8fd0ea', mitten: 1,
    head: [[-82, -36], [-96, -96], [-94, -168], [-92, -232, 1], [-52, -198, 1], [0, -196], [46, -199, 1], [84, -238, 1], [94, -166], [100, -96], [88, -34], [48, -20], [0, -18], [-50, -20]],
    neck: [0, -30], shoulder: [[-52, -78], [52, -76]], rest: [[-60, -36], [66, -34]], arm: [19, 17], paw: 11, leg: [19, 17], legs: [-28, 26], tail: [[-84, -42], [-122, -10], [-160, -34], [-146, -86]], tailW: [19, 19],
    hat: [-2, -196, 1.12], face: [8, -140],
    drawFace(sh, S, p, x, y) {
      moustache(sh, S, x, y + 32, 1.35, p);
      lidEye(sh, S, x - 33, y - 8, 27, 24, p, 0); lidEye(sh, S, x + 29, y - 11, 25, 25, p, 1);
      sh.shape([[x - 9, y + 14, 1], [x + 9, y + 13, 1], [x + 1, y + 24, 1]], '#f6a2b4', { w: .8 });
      mouth(sh, x + 1, y + 24, 13, p, S, 10);
      whiskers(sh, x, y + 20, 78, 40, .7);
    },
    coatHead(sh, S) {
      sh.fill([[-130, -250], [-30, -210, 1], [-18, -176], [-34, -146], [-70, -124], [-130, -118]], S.coat); sh.fill([[130, -260], [22, -210, 1], [18, -172], [38, -142], [76, -122], [130, -120]], S.coat);
      sh.fill([[40, -10], [44, -52], [76, -72], [120, -60], [110, 0]], S.coat);
    },
  },
  C: {
    name: 'Fluffy', pen: PENS.soft, ink: '#141212', white: '#fffaf0', coat: '#eda650', dark: '#d18534', light: '#f8c988', shade: '#eadfce', bg: '#ffffff', steel: '#e4ebee', hatCol: '#fffdf8', cloth: '#c79bd2', sock: '#b9d3e8', sockTrim: '#7f9fc4', fish: '#9cc3cf', shadow: 1, blush: 1, inner: '#f7c3c5', fur: 1, bothArms: 1,
    head: [[-86, -196], [-78, -222], [-72, -262, 1], [-36, -236, 1], [0, -240], [34, -237, 1], [70, -266, 1], [78, -222], [88, -196], [92, -160], [66, -128], [28, -116], [-4, -114], [-40, -118], [-76, -132], [-94, -162]],
    body: [[-58, -136], [-88, -96], [-104, -52], [-88, -12], [-40, -4], [0, -8], [40, -4], [88, -12], [104, -52], [88, -96], [56, -136]],
    neck: [0, -128], shoulder: [[-66, -102], [62, -102]], rest: [[-62, -48], [60, -48]], arm: [40, 32], paw: 17, leg: null, legs: [-42, 40], tail: [[-84, -28], [-124, -6], [-164, -22], [-184, -64]], tailW: [36, 26],
    hat: [0, -236, 1.15], face: [6, -168],
    drawFace(sh, S, p, x, y) {
      moustache(sh, S, x, y + 12, 1.0, p);
      eyes2(sh, S, x, y - 7, 31, 6.4, p, 1.25);
      sh.fill([[x - 8, y], [x, y - 3], [x + 8, y], [x + 1, y + 9]], S.ink);
      mouth(sh, x, y + 8, 6, p, S, 8, .8);
    },
    coatHead(sh, S) {
      sh.fill([[-130, -290], [-12, -250, 1], [-9, -206], [-22, -176], [-58, -146], [-130, -138]], S.coat); sh.fill([[130, -290], [14, -250, 1], [18, -206], [32, -176], [68, -146], [130, -138]], S.coat);
      [[-46, -226, 14], [-30, -224, 18], [34, -226, 18], [50, -228, 14]].forEach(([x, y, l]) => sh.line([[x, y], [x * .94, y + l]], { col: S.dark, w: 1.4 }));
      furMarks(sh, [[-72, -176, 26], [-66, -158, 20], [80, -174, 26], [74, -156, 20]], S.dark); furMarks(sh, [[-58, -204, 20], [64, -204, 20]], S.light);
      furMarks(sh, [[-20, -126, 30], [26, -126, 28]], S.shade);
    },
    coatBody(sh, S) {
      sh.fill([[-130, -150], [-34, -140, 1], [-30, -100], [-38, -56], [-56, -20], [-130, 6]], S.coat); sh.fill([[130, -150], [34, -140, 1], [30, -100], [40, -56], [58, -20], [130, 6]], S.coat);
      furMarks(sh, [[-78, -74, 30], [-84, -46, 32], [-72, -22, 26], [80, -74, 30], [86, -46, 32], [74, -22, 26]], S.dark); furMarks(sh, [[-66, -58, 18], [70, -60, 18], [62, -34, 18]], S.light);
      furMarks(sh, [[0, -100, 44], [2, -64, 40], [0, -30, 40]], S.shade);
    },
  },
  D: {
    name: 'Mix', pen: PENS.blend, ink: '#17120f', white: '#fff8ec', coat: '#f29a3a', dark: '#d2741b', bg: '#ffffff', steel: '#dce8ee', hatCol: '#ffffff', cloth: '#e4503f', sock: '#a9d4e6', sockTrim: '#3f7fb0', fish: '#8cc9dd', blush: 1, inner: '#f8b9b4', shadow: 1,
    head: [[-86, -186], [-80, -212], [-78, -254, 1], [-40, -224, 1], [0, -226], [36, -225, 1], [72, -258, 1], [80, -212], [90, -184], [98, -146], [78, -108], [36, -92], [0, -90], [-40, -92], [-80, -110], [-98, -148]],
    body: [[-48, -112], [-70, -80], [-78, -46], [-62, -22], [-30, -16], [0, -16], [30, -16], [62, -22], [78, -46], [70, -80], [48, -112]],
    neck: [0, -100], shoulder: [[-54, -78], [52, -78]], rest: [[-82, -36], [80, -36]], arm: [21, 18], paw: 13, leg: [22, 19], legs: [-30, 28], tail: [[-68, -34], [-108, -6], [-150, -30], [-144, -84]], tailW: [21, 19],
    hat: [-2, -222, 1.15], face: [8, -148],
    drawFace(sh, S, p, x, y) {
      moustache(sh, S, x, y + 17, 1.32, p);
      eyes2(sh, S, x, y - 10, 34, 6.6, p, 1.15);
      sh.shape([[x - 9, y + 1], [x, y - 1], [x + 9, y], [x + 1, y + 10]], '#ee8f8f', { w: .7 });
      mouth(sh, x + 1, y + 10, 10, p, S, 9);
      whiskers(sh, x, y + 12, 84, 34, .7);
    },
    coatHead(sh, S) {
      sh.fill([[-130, -280], [-16, -236, 1], [-12, -196], [-26, -160], [-62, -134], [-130, -126]], S.coat); sh.fill([[130, -280], [14, -236, 1], [20, -196], [36, -160], [74, -134], [130, -126]], S.coat);
      [[-52, -216, 15], [-34, -217, 20], [36, -217, 20], [53, -217, 15]].forEach(([x, y, l]) => sh.line([[x, y], [x * .95, y + l]], { col: S.dark, w: 1.3 }));
    },
    coatBody(sh, S) { sh.fill([[24, -8], [30, -46], [54, -64], [100, -60], [100, -6]], S.coat); },
  },
};

// ---------- face parts ----------
function moustache(sh, S, x, y, k, p) {
  const tw = p.twitch || 0;
  [-1, 1].forEach(d => {
    const q = (px, py) => [x + d * px * k, y + (py - tw * px * .12) * k];
    const pts = [q(1, -7), q(13, -10), q(26, -4), q(33, 6), q(25, 13), q(12, 11), q(2, 5)];
    sh.fill(pts, S.coat);
    if (S.pen.brush) sh.line([q(4, -8), q(16, -10), q(28, -3), q(34, 7)], { w: .5 });
    [[14, -3], [21, 1], [13, 4]].forEach(([a, b]) => sh.line([q(a - 3, b), q(a + 4, b + 1.5)], { col: S.dark, w: .75 }));
  });
}
function eyes2(sh, S, x, y, gap, r, p, tall = 1) {
  [-1, 1].forEach(d => {
    const ex = x + d * gap + p.look[0] * 3, ey = y + p.look[1] * 3;
    if (p.eye === 'shut') sh.line([[ex - r * 1.5, ey], [ex, ey + r * .45], [ex + r * 1.5, ey]], { w: .95 });
    else if (p.eye === 'fierce') { sh.dot(ex, ey, r); sh.line([[ex - r * 1.9, ey - r * (d < 0 ? 2.3 : 1.1)], [ex + r * 1.9, ey - r * (d < 0 ? 1.1 : 2.3)]], { w: 1.15 }); }
    else { sh.blob(ex, ey, r, r * tall, S.ink); if (r > 5.5) sh.dot(ex + r * .3, ey - r * .45, r * .28, '#fff'); }
    if (S.blush) sh.blob(x + d * (gap + 19), y + 15, 9, 5.5, '#f7a9a5');
  });
}
function lidEye(sh, S, x, y, rx, ry, p, right) {
  const e = ring(x, y, rx, ry, 0, 12), lid = p.eye === 'shut' ? 1 : p.eye === 'fierce' ? .3 : .42;
  sh.fill(e, '#ffd84a');
  sh.inside(e, () => {
    const px = x + p.look[0] * 11 + 3, py = y + 4 + p.look[1] * 9;
    sh.blob(px, py, 9, 13, S.ink); sh.dot(px + 3, py - 5, 2.6, '#fff');
    const ly = y - ry + ry * 2 * lid, tilt = p.eye === 'fierce' ? (right ? -9 : 9) : (right ? 1 : -1);
    sh.fill([[x - rx - 6, y - ry - 8, 1], [x + rx + 6, y - ry - 8, 1], [x + rx + 6, ly + tilt, 1], [x - rx - 6, ly - tilt, 1]], S.coat);
    sh.line([[x - rx - 2, ly - tilt], [x + rx + 2, ly + tilt]]);
  });
  sh.line(e, { closed: true });
}
function mouth(sh, x, y, w, p, S, drop, k = 1) {
  if (p.mouth) { // open: a shout
    const h = 17 * p.mouth; sh.shape([[x - w, y + 4], [x, y + 1], [x + w, y + 4], [x + w * .8, y + 5 + h], [x, y + 8 + h], [x - w * .8, y + 5 + h]], '#7a1f2b', { w: .8 });
    sh.blob(x, y + 3 + h, w * .5, 4, '#f28a97'); return;
  }
  sh.line([[x, y], [x, y + drop]], { w: .8 });
  sh.line([[x - w, y + drop + 5 * k, 0], [x - w * .4, y + drop + 1], [x, y + drop], [x + w * .4, y + drop + 1], [x + w, y + drop + 5 * k]], { w: .8 });
}
function whiskers(sh, x, y, from, len, w) {
  [-1, 1].forEach(d => [-1, 0, 1].forEach(i => sh.line([[x + d * from, y + i * 8], [x + d * (from + len * .5), y + i * 11 - 1], [x + d * (from + len), y + i * 15]], { w: w * .6 })));
}

// ---------- props ----------
function sword(sh, S, x, y, a) {
  const at = p => rotAt(p, x, y, a);
  const w = S.pen.brush ? .55 : 1;
  sh.shape(at([[14, -5, 1], [104, -7, 1], [124, 5, 1], [14, 5, 1]]), S.steel, { w }); if (w === 1) sh.line(at([[24, 1], [100, 0]]), { w: .5 });
  sh.shape(at([[-18, -5, 1], [10, -5, 1], [10, 5, 1], [-18, 5, 1]]), S.ink); sh.shape(at([[9, -13, 1], [15, -13, 1], [15, 13, 1], [9, 13, 1]]), '#f4c542', { w });
}
function pan(sh, S, x, y, a) {
  const at = p => rotAt(p, x, y, a);
  sh.shape(at([[-8, -5, 1], [36, -4, 1], [36, 4, 1], [-8, 5, 1]]), S.ink);
  sh.shape(at([[34, -9, 1], [116, -9, 1], [106, 12], [75, 15], [44, 12]]), S.panel ? S.white : '#59636d'); sh.line(at([[36, -4], [114, -4]]), { w: .5 });
}
function fish(sh, S, x, y, a, lookUp) {
  const at = p => rotAt(p, x, y, a);
  sh.shape(at([[-24, 0], [-14, -12], [6, -14], [24, -4], [38, -14, 1], [36, 0], [39, 13, 1], [24, 4], [6, 13], [-14, 11]]), S.fish);
  sh.line(at([[-6, -11], [-3, 0], [-6, 10]]), { w: .7 }); const e = at([[-14, -3]])[0]; sh.dot(e[0], e[1], 2.6); sh.line(at([[-23, 5], [-17, 4]]), { w: .6 });
}
function chefHat(sh, S, x, y, k, a) {
  const at = p => rotAt(p.map(q => [q[0] * k, q[1] * k, q[2]]), x, y, a);
  sh.shape(at([[-27, -8, 1], [-42, -26], [-36, -50], [-16, -52], [0, -64], [18, -52], [38, -50], [43, -26], [27, -8, 1]]), S.hatCol);
  sh.shape(at([[-28, 6, 1], [-28, -13, 1], [0, -16], [28, -13, 1], [28, 6, 1], [0, 3]]), S.hatCol);
  [-9, 10].forEach(q => sh.line(at([[q, -20], [q * 1.2, -36]]), { w: .6 }));
}
function band(sh, S, headPts, y, flap) { // ninja headband, clipped to the head
  sh.shape([[-80, y - 2], [-112, y - 8 + flap], [-140, y + 4 + flap * 1.6], [-136, y + 16 + flap * 1.6], [-110, y + 6 + flap], [-80, y + 12]], S.cloth, { w: .85 });
  sh.shape([[-82, y + 4], [-106, y + 16 - flap], [-128, y + 34 - flap], [-116, y + 42 - flap], [-98, y + 26], [-78, y + 14]], S.cloth, { w: .85 });
  sh.inside(headPts, () => { sh.shape([[-120, y - 5, 1], [0, y - 9], [120, y - 5, 1], [120, y + 12, 1], [0, y + 9], [-120, y + 12, 1]], S.cloth); });
}
const SOCK = [[-24, -150], [24, -150], [25, -96], [30, -62], [62, -48], [78, -24], [62, -4], [10, -2], [-22, -10], [-30, -46], [-26, -96]];
function sockFace(sh, S, hurt) {
  sh.fill([[-30, -156, 1], [30, -156, 1], [30, -132, 1], [-30, -132, 1]], S.sockTrim); sh.line([[-26, -131], [26, -131]], { w: .8 });
  sh.fill([[52, -60], [90, -50], [90, 4], [56, 4], [48, -24]], S.sockTrim);
  if (hurt) [-10, 12].forEach(x => { sh.line([[x - 5, -98], [x + 5, -88]]); sh.line([[x + 5, -98], [x - 5, -88]]); });
  else [-10, 12].forEach((x, i) => { sh.dot(x, -92, 4); sh.line(i ? [[x - 7, -99], [x + 8, -105]] : [[x - 8, -105], [x + 7, -99]]); });
  sh.line([[-8, -70], [2, -75], [12, -70]], { w: .9 });
}
function sockMonster(sh, S, x, t) {
  const cut = .42, back = 1.35;
  const draw = (dx, dy, a, half) => {
    const at = p => rotAt(p, x + dx, dy, a);
    const body = at(SOCK); const id = 'c' + (++uid), big = half === 0 ? [[-200, -300], [200, -300], [200, 100], [-200, 100]] : half === 1 ? [[-200, -300], [200, -300], [200, -112], [-200, -52]] : [[-200, -52], [200, -112], [200, 100], [-200, 100]];
    sh.add(`<clipPath id="${id}"><path d="${poly(rotAt(big, x + dx, dy, a))}"/></clipPath><g clip-path="url(#${id})">`);
    sh.fill(body, S.sock);
    sh.inside(body, () => { sh.add(`<g transform="translate(${f1(x + dx)} ${f1(dy)}) rotate(${f1(a * 57.3)})">`); sockFace(sh, S, half); sh.add('</g>'); });
    sh.line(body, { closed: true }); sh.add('</g>');
    if (half) sh.line(at([[-27, -78], [27, -86]]), { w: .9 });
  };
  if (t < cut || t > back) { const drop = t > back ? 1 - ease(span(t, back, 1.55)) : 0; draw(Math.sin(t * 9) * 2, -drop * 190, Math.sin(t * 7) * .04, 0); return; }
  const k = span(t, cut, 1.0), fade = 1 - span(t, .98, 1.18);
  sh.add(`<g opacity="${f1(fade)}">`); draw(0, 0, .05 * k, 2); draw(24 * k + 10 * ease(k), -46 * Math.sin(k * 3.1) + 38 * k * k, .95 * k * k + .1 * k, 1); sh.add('</g>');
}

// ---------- movement ----------
const LENGTH = { stand: 3.2, slash: 1.8, cook: 1.8 };
function pose(action, t, S) {
  const p = { sx: 1, sy: 1, lean: 0, tilt: 0, eye: 'open', mouth: 0, look: [0, 0], twitch: 0, sway: Math.sin(t * TAU / LENGTH[action]), hop: 0, R: S.rest[1].slice(), L: S.rest[0].slice(), bend: [10, -10] };
  if (action === 'stand') {
    p.sy = 1 + .014 * Math.sin(t * TAU / 1.6); p.sx = 1 / p.sy;
    p.look = [t < 1.1 ? 0 : t < 2.1 ? 1 : lerp(1, 0, span(t, 2.1, 2.2)), 0]; p.tilt = t > 1.1 && t < 2.1 ? .05 : 0;
    if ((t > .55 && t < .68) || (t > 2.5 && t < 2.63)) p.eye = 'shut';
    if (t > 1.45 && t < 1.95) p.twitch = Math.sin((t - 1.45) * 25);
  } else if (action === 'slash') {
    const up = ease(span(t, .02, .3)), hit = ease(span(t, .36, .46)), back = ease(span(t, .85, 1.25)), [sx, sy] = S.shoulder[1];
    const a = lerp(lerp(lerp(-.9, -2.15, up), .3, hit), -.9, back);
    const r = lerp(lerp(66, 74, up), 96, hit) - 30 * back, ha = lerp(lerp(lerp(-.2, -1.15, up), .1, hit), -.2, back);
    p.R = [sx + Math.cos(ha) * r, sy + Math.sin(ha) * r]; p.sword = a; p.bend = [10, 14 - 24 * hit * (1 - back)];
    p.L = [S.rest[0][0] - 14, S.rest[0][1] - 24]; p.lean = -.1 * up + .24 * hit - .14 * back; p.tilt = -.06 * up + .12 * hit - .06 * back;
    p.sy = 1 - .06 * up + .1 * hit - .04 * back; p.sx = 1 / p.sy; p.eye = 'fierce'; p.look = [.8, 0]; p.mouth = hit * (1 - ease(span(t, .7, .85))); p.arc = t > .37 && t < .6 ? span(t, .37, .6) : null;
  } else {
    const toss = span(t, .3, 1.25), dip = Math.sin(clamp(span(t, .08, .42)) * Math.PI);
    p.R = [S.shoulder[1][0] + 38, S.shoulder[1][1] + 20 + 12 * dip - (t > .28 ? 16 * Math.sin(span(t, .28, .6) * Math.PI) : 0) + 9 * Math.sin(span(t, 1.25, 1.5) * Math.PI)];
    p.bend = [10, -16]; p.pan = -.05; p.L = [S.shoulder[0][0] - 22, S.shoulder[0][1] + 44]; p.bend[0] = 26;
    p.fishY = toss > 0 && toss < 1 ? Math.sin(toss * Math.PI) * 150 : 0; p.fishA = toss * TAU; p.look = [.9, .2 - p.fishY / 110]; p.tilt = -.05 * p.fishY / 150;
    p.sy = 1 - .035 * dip; p.sx = 1 / p.sy; if (t > 1.5 && t < 1.7) p.eye = 'shut';
  }
  return p;
}

// ---------- putting the cat together ----------
function cat(sh, S, action, t) {
  const p = pose(action, t, S);
  const T = q => [q[0] * p.sx - q[1] * p.lean, q[1] * p.sy, q[2]];
  const nk = S.neck, H = q => { const r = rotAt([[q[0] - nk[0], q[1] - nk[1], q[2]]], nk[0], nk[1], S.body ? p.tilt : 0)[0]; return T(r); };
  const head = S.head.map(H), body = S.body && S.body.map(T);
  const shR = T(S.shoulder[1]), shL = T(S.shoulder[0]);
  if (S.shadow) sh.blob(4, 1, S.leg ? 74 : 106, 8, '#00000018');
  // tail
  const tl = S.tail.map((q, i) => T([q[0] + p.sway * i * i * 1.6, q[1] - Math.abs(p.sway) * i]));
  limb(sh, flat(curve(tl)), S.tailW[0], S.tailW[1], S.coat, { round: 1, fur: S.fur, tip: S.white, marks: S.pen.brush ? null : (m, nn) => { for (let i = 6; i < m.length - 4; i += 9) sh.line([[m[i][0] + nn[i][0] * 20, m[i][1] + nn[i][1] * 20], [m[i][0] - nn[i][0] * 20, m[i][1] - nn[i][1] * 20]], { col: S.dark, w: 1.5 }); } });
  // legs
  const feet = () => S.legs.forEach((x, i) => {
    if (S.leg) {
      const step = action === 'slash' ? (i ? 14 : -14) * ease(span(t, .3, .45)) * (1 - ease(span(t, .85, 1.2))) : 0, w = S.leg[1] / 2, top = T([x, -30]), fx = x + step;
      const L = [[top[0] - w, top[1]], [fx - w, -4, 1], [fx + w + 10, -3], [fx + w + 11, -12], [fx + w, -14, 1], [top[0] + w, top[1]]];
      sh.fill(L, S.white); sh.line(L);
    } else {
      sh.shape([[x - 24, -2], [x - 24, -16], [x, -22], [x + 24, -16], [x + 24, -2], [x, 1]], S.white); [-7, 7].forEach(q => sh.line([[x + q, -10], [x + q, -1]], { w: .7 }));
    }
  });
  if (S.leg) feet();
  const armOf = (side, from, to, bend) => {
    const mid = noodle(from, to, bend); limb(sh, mid, S.arm[0], S.arm[1], side || S.bothArms ? S.coat : S.white, {});
    const e = mid[mid.length - 1], b = mid[mid.length - 2]; paw(sh, S, e[0], e[1], Math.atan2(e[1] - b[1], e[0] - b[0]), S.white, S.paw);
  };
  const marks = (fn, pts, map) => { // markings follow the body as it squashes
    const own = sh.fill, ownL = sh.line; sh.inside(pts, () => { sh.fill = (q, c, o) => own.call(sh, q.map(map), c, o); sh.line = (q, o) => ownL.call(sh, q.map(map), o); fn(sh, S); delete sh.fill; delete sh.line; });
  };
  if (body) { sh.fill(body, S.white); marks(S.coatBody, body, T); sh.line(body, { closed: true, fur: S.fur }); if (!S.leg) feet(); }
  if (body) armOf(0, shL, T(p.L), p.bend[0]);
  // head
  sh.fill(head, S.white); marks(S.coatHead, head, H);
  const tips = head.map((q, i) => [q, i]).filter(([q]) => q[2]);
  if (S.inner) [[0, 1], [3, 2]].forEach(([ti, bi]) => { // pink inner ears
    const tip = S.head[S.head.indexOf(S.head.filter(q => q[2])[ti])], base = S.head.filter(q => q[2])[bi], out = [Math.sign(tip[0]) * (Math.abs(tip[0]) + 1), base[1] + 8];
    const c = [(tip[0] + base[0] + out[0]) / 3, (tip[1] + base[1] + out[1]) / 3], sm = q => H([lerp(c[0], q[0], .58), lerp(c[1], q[1], .62), 1]);
    sh.fill([sm(tip), sm(base), sm(out)], S.inner);
  });
  sh.line(head, { closed: true, fur: S.fur });
  const f = H(S.face);
  sh.add(`<g transform="rotate(${f1((S.body ? p.tilt : 0) * 57.3 + p.lean * 20)} ${f1(f[0])} ${f1(f[1])})">`); S.drawFace(sh, S, p, f[0], f[1]); sh.add('</g>');
  const ha = (S.body ? p.tilt : 0) + p.lean * .4;
  if (action === 'slash') {
    const yb = { A: -214, B: -180, C: -212, D: -200 }[S.id]; const c = H([0, yb]);
    sh.add(`<g transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(ha * 57.3)})">`);
    const local = S.head.map(q => [q[0] * p.sx, (q[1] - yb) * p.sy, q[2]]); band(sh, S, local, 0, Math.sin(t * 20) * 4 - p.lean * 30); sh.add('</g>');
  }
  if (action === 'cook') { const h = H([S.hat[0], S.hat[1]]); chefHat(sh, S, h[0], h[1] + 4, S.hat[2], ha); }
  if (!body) armOf(0, shL, T(p.L), p.bend[0]);
  // the working arm goes on top
  const R = T(p.R);
  if (p.arc != null) {
    const a0 = lerp(-1.75, .1, p.arc), a1 = .32, r1 = 205, cx = shR[0], cy = shR[1], out = [], inn = [];
    for (let i = 0; i <= 16; i++) { const a = lerp(a0, a1, i / 16); out.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); const r2 = r1 - 52 * Math.sin(i / 16 * Math.PI * .8 + .1); inn.unshift([cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]); }
    sh.add(fillPath(out.concat(inn), S.panel ? '#fff' : '#ffe27a', `opacity="${f1(1 - p.arc * .6)}"`));
  }
  if (p.sword != null) sword(sh, S, R[0], R[1], p.sword);
  if (p.pan != null) { fish(sh, S, R[0] + 74, R[1] - 20 - p.fishY, p.fishA); pan(sh, S, R[0], R[1], p.pan); }
  armOf(1, shR, R, p.bend[1]);
}

const COATS = {
  Marmalade: null, // each style's own orange
  Smoke: { coat: '#9aa3ad', dark: '#737d89', light: '#bcc4cb' },
  Cocoa: { coat: '#a9714b', dark: '#80502f', light: '#c99a76' },
  Soot: { coat: '#5a5a63', dark: '#3f3f47', light: '#7b7b85' },
};
const VIEW = [-204, -330, 520, 360];
function scene(id, action, t, boil = 1, coat) {
  const S = { ...STYLES[id], ...(COATS[coat] || {}), id }; const len = LENGTH[action]; t = ((t % len) + len) % len;
  const sh = new Sheet(S.pen, S.ink, boil ? 1 + Math.floor(t * 6) % 3 : 1);   // redraw the line 6 times a second so it looks hand-inked
  if (S.panel) sh.fill([[-184, -312], [0, -318], [292, -314], [304, -160], [298, -34], [30, -28], [-180, -32], [-190, -160]], S.bg);
  if (action === 'slash') sockMonster(sh, S, 206, t);
  cat(sh, S, action, t);
  return sh.out.join('');
}
root.Ink = { kit: { TAU, lerp, clamp, ease, span, hash, curve, flat, poly, ring, rotAt, noodle, limb, paw, Sheet, PENS, f1, sword, pan, fish, chefHat, band, sockMonster, pose, whiskers }, scene, COATS, STYLES, LENGTH, VIEW, svg: (id, a, t, boil, coat) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.join(' ')}">${scene(id, a, t, boil, coat)}</svg>` };
})(typeof module !== 'undefined' ? module.exports : window);
