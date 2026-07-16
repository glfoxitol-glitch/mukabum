const fs = require('fs');
const b = fs.readFileSync('public/data/Player/player.bmd');
if (b.slice(0,3).toString() !== 'BMD') { console.log('Not BMD'); process.exit(); }
const ver = b[3];
let off = 4;
const name = b.slice(off,off+32).toString('ascii').replace(/\0/g,'');
off+=32;
const mc = b.readUInt16LE(off); off+=2;
const bc = b.readUInt16LE(off); off+=2;
const ac = b.readUInt16LE(off); off+=2;
console.log('player.bmd: version=' + ver + ' meshes=' + mc + ' bones=' + bc + ' actions=' + ac);
console.log('Actions available: 0 to ' + (ac-1));
if (ac > 11) console.log('Action 11 EXISTS');
else console.log('Action 11 NOT available (max is ' + (ac-1) + ')');
