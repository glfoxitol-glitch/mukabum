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

// Testar com offset diferente - talvez o grupo use 5 bits não 4
const tests = [
  {label:'Helm b=[0c,7f]', b0:0x0c, b1:0x7f},
  {label:'Armor b=[01,3b]', b0:0x01, b1:0x3b},
  {label:'Pants b=[00,58]', b0:0x00, b1:0x58},
  {label:'WeaponR b=[01,3b]', b0:0x01, b1:0x3b},
  {label:'WeaponL b=[00,68]', b0:0x00, b1:0x68},
  {label:'Pet b=[1e,7f]', b0:0x1e, b1:0x7f},
];

tests.forEach(({label, b0, b1}) => {
  // Formato: itemGroup = b1 >> 3, itemIndex = b0 | ((b1&7)<<8) - formato original MU
  const g_orig = (b1 >> 3) & 0x1F; // 5 bits
  const n_orig = b0 | ((b1 & 0x07) << 8);
  // Formato 2: group = top nibble
  const g2 = b1 >> 4;
  const n2 = b0 | ((b1 & 0x0f) << 8);
  
  const i1 = sectionMap[g_orig] && sectionMap[g_orig][n_orig];
  const i2 = sectionMap[g2] && sectionMap[g2][b0];
  
  console.log(label + ':');
  console.log('  5bits: G=' + g_orig + ' N=' + n_orig + ' -> ' + (i1 ? i1.name + ' [' + i1.model + ']' : 'NOT FOUND'));
  console.log('  nibble: G=' + g2 + ' N=' + b0 + ' -> ' + (i2 ? i2.name + ' [' + i2.model + ']' : 'NOT FOUND'));
});
