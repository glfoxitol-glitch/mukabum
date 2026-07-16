const fs = require('fs');
const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item.txt', 'utf8').split('\n');
const itemMap = {};
lines.forEach(line => {
  if (line.startsWith('//') || line.trim() === '') return;
  const parts = line.trim().split(/\s+/);
  if (parts.length < 5) return;
  const itemNum = parseInt(parts[0]);
  const group = parseInt(parts[1]);
  const kind1 = parseInt(parts[3]);
  const kind2 = parseInt(parts[4]);
  const nameMatch = line.match(/"([^"]+)"/);
  const name = nameMatch ? nameMatch[1] : '';
  if (!itemMap[group]) itemMap[group] = {};
  itemMap[group][itemNum] = { kind1, kind2, name };
});

const invItems = [
  {slot:0, b0:0x0C, b1:0x7F},
  {slot:1, b0:0x01, b1:0x3B},
  {slot:4, b0:0x0F, b1:0xFF},
  {slot:5, b0:0x01, b1:0x3B},
];

invItems.forEach(({slot, b0, b1}) => {
  const itemNum = b0;
  const itemGroup = (b1 >> 3) & 0x0F;
  const item = itemMap[itemGroup] && itemMap[itemGroup][itemNum];
  console.log('Slot=' + slot + ' Group=' + itemGroup + ' ItemNum=' + itemNum + ' -> ' + (item ? item.name + ' Kind2=' + item.kind2 : 'NOT FOUND'));
});
