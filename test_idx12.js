const fs = require('fs');
const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item.txt', 'utf8').split('\n');
lines.forEach((line, i) => {
  if (line.startsWith('//') || line.trim() === '') return;
  const parts = line.trim().split(/\s+/);
  if (parts.length < 5) return;
  const itemNum = parseInt(parts[0]);
  const group = parseInt(parts[1]);
  const kind2 = parseInt(parts[4]);
  const nameMatch = line.match(/"([^"]+)"/);
  const name = nameMatch ? nameMatch[1] : '';
  if (itemNum === 12 && (kind2 === 16 || kind2 === 17 || kind2 === 18 || kind2 === 19 || kind2 === 20)) {
    console.log('num=' + itemNum + ' group=' + group + ' kind2=' + kind2 + ' name=' + name);
  }
});
