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

// Mapeamento slot fisico -> section XML
const SLOT_TO_SECTION = { 0:7, 1:8, 2:9, 3:10, 4:11, 5:0, 6:6, 7:12, 8:13 };
const slotNames = ['Helm','Armor','Pants','Gloves','Boots','WeaponR','WeaponL','Wing','Pet'];

// KmmR raw bytes (b0 = itemIndex)
const kmmrRaw = [
  0x23, 0x01, 0x00, 0xFF, 0x23, 0x01, 0x00
];

kmmrRaw.forEach((b0, slot) => {
  const sec = SLOT_TO_SECTION[slot];
  const item = sectionMap[sec] && sectionMap[sec][b0];
  console.log(slotNames[slot] + ' (b0=' + b0 + ') -> Section ' + sec + ': ' + (item ? item.name + ' [' + item.model + ']' : 'NOT FOUND'));
});
