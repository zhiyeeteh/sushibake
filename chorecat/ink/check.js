// node check.js CAT : draw every action, outfit and expression for that cat and look for broken numbers
// node check.js     : do the same for a spread of painted cats
const { Marker: M } = require('./marker.js'); let n = 0; const bad = new Set(), only = process.argv[2];
const ok = (k, s) => { n++; if (/NaN|undefined|Infinity/.test(s)) bad.add(k); };
for (const c of only ? [only] : []) for (const o in M.OUTFITS) {
  for (const a in M.ACTIONS) for (let t = 0; t < M.ACTIONS[a].len; t += .15) ok([a, c, o].join(), M.action(a, t, c, o));
  for (let x = -1; x <= 1; x += .5) for (let y = -1; y <= 1; y += .5) ok(['turn', x, y, c, o].join(), M.stand(1, c, o, 0, [x, y]));
  for (const e in M.EXPR) for (let t = 0; t < 3; t += .5) ok([e, c, o].join(), M.face(e, t, c, o));
}
if (!only) { // every pattern in a spread of colours
  const H = Object.values(M.HUES);
  for (const p in M.PATTERNS) for (let i = 0; i < H.length; i++) { const c = M.paint({ fur: H[i], pattern: p, a: H[(i + 3) % H.length], b: H[(i + 7) % H.length] }); for (const a in M.ACTIONS) ok(['paint', p, a].join(), M.action(a, .6, c, 'None')); ok(['paint', p].join(), M.face('Happy', 1, c, 'Frog')); }
}
console.log(only || 'painted cats', n, 'frames, broken:', [...bad].join(' | ') || 'none'); process.exit(bad.size ? 1 : 0);
