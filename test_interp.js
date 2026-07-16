const fs = require('fs');
const xml = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item_back.xml', 'utf8');
const sectionRe = /<Section Index="(\d+)">[\s\S]*?(?=<Section|<\/ItemList)/g;
const sectionMap = {};
let sm;
while ((sm = sectionRe.exec(xml)) !== null) {
  const sec = parseInt(sm[1]);
  const block = sm[0];
  sectionMap[sec] = {};
  for (const item of block.matchAll(/<Item Index="(\d+)"[^>]*Name="([^"]*)"[^>]*Model="([^"]*)"[^>]*\/?>/g)) {
    sectionMap[sec][parseInt(item[1])] = { name: item[2], model: item[3] };
  }
}

// vinigaysm: 0C7FFF00 013BD17F 001D1DFF ...
const invBytes = [
  {slot:0, b0:0x0C, b1:0x7F},
  {slot:1, b0:0x01, b1:0x3B},
  {slot:4, b0:0x0F, b1:0xFF},
  {slot:5, b0:0x01, b1:0x3B},
];

invBytes.forEach(({slot, b0, b1}) => {
  // Tentar diferentes interpretações
  const g1 = (b1 >> 3) & 0x0F;
  const n1 = b0 | ((b1 & 0x07) << 8);
  const g2 = b1 >> 4;
  const n2 = b0;
  const g3 = (b1 >> 3);
  const n3 = b0;

  const item1 = sectionMap[g1] && sectionMap[g1][n1];
  const item2 = sectionMap[g2] && sectionMap[g2][n2];
  const item3 = sectionMap[g3] && sectionMap[g3][n3];

  console.log('Slot=' + slot + ':');
  console.log('  Interp1 G=' + g1 + ' N=' + n1 + ' -> ' + (item1 ? item1.name : 'NOT FOUND'));
  console.log('  Interp2 G=' + g2 + ' N=' + n2 + ' -> ' + (item2 ? item2.name : 'NOT FOUND'));
  console.log('  Interp3 G=' + g3 + ' N=' + n3 + ' -> ' + (item3 ? item3.name : 'NOT FOUND'));
});
