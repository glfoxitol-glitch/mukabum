const fs = require('fs');
const xml = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item_back.xml', 'utf8');

const sectionRe = /<Section Index="(\d+)">[\s\S]*?(?=<Section|<\/ItemList)/g;
const sectionMap = {};
let sm;
while ((sm = sectionRe.exec(xml)) !== null) {
  const sec = parseInt(sm[1]);
  const block = sm[0];
  const items = block.matchAll(/<Item Index="(\d+)"[^>]*Name="([^"]*)"[^>]*Model="([^"]*)"[^>]*\/?>/g);
  sectionMap[sec] = {};
  for (const item of items) {
    sectionMap[sec][parseInt(item[1])] = { name: item[2], model: item[3] };
  }
}

console.log('=== Section 15 ===');
const sec15 = sectionMap[15];
if (sec15) {
  Object.entries(sec15).forEach(([k,v]) => console.log('Item=' + k + ' Name=' + v.name + ' Model=' + v.model));
} else {
  console.log('Section 15 vazia!');
}

console.log('=== Section 2 (Helms) primeiros 20 ===');
const sec2 = sectionMap[2];
if (sec2) {
  Object.entries(sec2).slice(0,20).forEach(([k,v]) => console.log('Item=' + k + ' Name=' + v.name + ' Model=' + v.model));
}
