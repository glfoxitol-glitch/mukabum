const fs = require('fs');
const groups = new Set();
['Item.txt', 'Item2.txt'].forEach(file => {
  const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/' + file, 'utf8').split('\n');
  lines.forEach(line => {
    if (line.startsWith('//') || line.trim() === '') return;
    const parts = line.trim().split(/\s+/);
    if (parts.length < 3) return;
    const group = parseInt(parts[1]);
    if (!isNaN(group)) groups.add(group);
  });
});
console.log('Grupos encontrados:', [...groups].sort((a,b)=>a-b).join(', '));
