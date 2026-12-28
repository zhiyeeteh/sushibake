// node sheet.js out.html : contact sheet of chosen moments, for checking by eye
const { Ink } = require('./ink.js'); const fs = require('fs');
const ids = (process.argv[3] || 'ABCD').split(''), W = +(process.argv[4] || 330);
const shots = [["stand", 1.6], ["slash", .47], ["slash", .7], ["cook", .6]];
fs.writeFileSync(process.argv[2], `<style>body{margin:0;background:#fff}div{display:flex}svg{width:${W}px;flex:none}</style>` + ids.map(i => `<h2 style="font:600 30px -apple-system,sans-serif;margin:0;padding:18px 24px 6px">${'ABCD'.indexOf(i) + 1}. ${Ink.STYLES[i].name}</h2>` + '<div>' + shots.map(s => Ink.svg(i, ...s)).join('') + '</div>').join(''));
