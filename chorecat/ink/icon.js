// node icon.js out.html : draws the app icon, 1024 x 1024. tools/icon.sh turns it into a picture.
const { Ink } = require('./ink.js'), { Marker: M } = require('./marker.js'), K = Ink.kit, { B, INK, drawCat, group } = M.kit;
const sh = new K.Sheet(B.pen, INK, 1), W = '#ffd84a', L = '#ffe88f';
sh.fill([[-200, -200, 1], [200, -200, 1], [200, 200, 1], [-200, 200, 1]], W);
for (let i = 0; i < 14; i++) { const a = i / 14 * K.TAU + .1, b = a + K.TAU / 28; sh.fill([[0, 14, 1], [Math.cos(a) * 320, 14 + Math.sin(a) * 320, 1], [Math.cos(b) * 320, 14 + Math.sin(b) * 320, 1]], L); }
group(sh, 'translate(-2 194) scale(1.06)', () => drawCat(sh, 'Marmalade', 'None', 1, { face: 'Smug', blink: false, look: [0, 0] }));
require('fs').writeFileSync(process.argv[2], `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="-128 -128 256 256" style="display:block">${sh.out.join('')}</svg>`);
