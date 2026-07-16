const fs = require('fs');
const lines = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/item_model.txt', 'utf8').split('\n');
const targets = [1804, 1807, 1811, 1814, 1806, 1813, 1815, 1942, 35, 769, 257];
lines.forEach(line => {
  const parts = line.trim().split(/\s+/);
  if (parts.length >= 3) {
    const itemNum = parseInt(parts[2]);
    if (targets.includes(itemNum)) {
      console.log('Line:', line.trim());
    }
  }
});
