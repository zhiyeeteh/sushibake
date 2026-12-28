// node build.js : puts the drawing code inside each page so it works as one file
const fs = require('fs'), d = __dirname + '/', read = f => fs.readFileSync(d + f, 'utf8');
for (const p of ['styles', 'marker']) fs.writeFileSync(d + p + '.html', read(p + '.template.html').replace('/*INK*/', () => read('ink.js')).replace('/*MARKER*/', () => read('marker.js')));
