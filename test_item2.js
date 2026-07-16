const fs = require('fs');
const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item2.txt', 'utf8').split('\n');
lines.forEach((line, i) => {
  if (line.startsWith('//') || line.trim() === '') return;
  const parts = line.trim().split(/\s+/);
  if (parts.length < 5) return;
  const group = parseInt(parts[1]);
  if (group === 15) {
    const nameMatch = line.match(/"([^"]+)"/);
    console.log('Line ' + i + ': num=' + parts[0] + ' group=' + group + ' ' + (nameMatch ? nameMatch[1] : ''));
  }
});
