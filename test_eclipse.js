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

// Ver todos os itens Eclipse
Object.entries(sectionMap).forEach(([sec, items]) => {
  Object.entries(items).forEach(([idx, item]) => {
    if (item.name.includes('Eclipse')) {
      console.log('Section=' + sec + ' Index=' + idx + ' Name=' + item.name + ' Model=' + item.model);
    }
  });
});
