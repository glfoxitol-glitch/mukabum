const fs = require('fs');
const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item.txt', 'utf8').split('\n');

const itemMap = {};
lines.forEach(line => {
  if (line.startsWith('//') || line.trim() === '') return;
  const parts = line.trim().split(/\s+/);
  if (parts.length < 10) return;
  const itemNum = parseInt(parts[0]);
  const group = parseInt(parts[1]);
  const kind2 = parseInt(parts[4]);
  const nameMatch = line.match(/"([^"]+)"/);
  const name = nameMatch ? nameMatch[1] : '';
  if (isNaN(itemNum) || isNaN(kind2)) return;
  if (!itemMap[itemNum]) itemMap[itemNum] = [];
  itemMap[itemNum].push({ group, kind2, name });
});

// Testar com os ItemNumbers que aparecem no inventário
const targets = [154, 35, 769, 257, 1025, 1537];
targets.forEach(num => {
  const items = itemMap[num];
  if (items) {
    items.forEach(i => console.log('ItemNum=' + num + ' Group=' + i.group + ' Kind2=' + i.kind2 + ' Name=' + i.name));
  } else {
    console.log('ItemNum=' + num + ': NOT FOUND');
  }
});
