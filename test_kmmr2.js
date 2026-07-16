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

// KmmR bytes
const kmmrItems = [
  {slot:'Helm',   b0:0x23, b1:0x38},
  {slot:'Armor',  b0:0x01, b1:0x0B},
  {slot:'Pants',  b0:0x00, b1:0x00},
  {slot:'Boots',  b0:0x23, b1:0x48},
  {slot:'WeaponR',b0:0x01, b1:0x0B},
  {slot:'WeaponL',b0:0x00, b1:0x00},
];

console.log('=== Tentando todas as interpretações para KmmR ===');
kmmrItems.forEach(({slot, b0, b1}) => {
  console.log(slot + ':');
  // Tentar todas as combinações possíveis de group/index
  for (let shift = 3; shift <= 5; shift++) {
    const g = (b1 >> shift) & 0x1F;
    const n = b0 | ((b1 & ((1<<shift)-1)) << 8);
    const item = sectionMap[g] && sectionMap[g][n];
    const item2 = sectionMap[g] && sectionMap[g][b0];
    if (item) console.log('  shift=' + shift + ' G=' + g + ' N=' + n + ' -> ' + item.name + ' [' + item.model + ']');
    if (item2 && n !== b0) console.log('  shift=' + shift + ' G=' + g + ' N=' + b0 + '(b0only) -> ' + item2.name + ' [' + item2.model + ']');
  }
});
