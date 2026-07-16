const fs = require('fs');
const xml = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item_back.xml', 'utf8');
const matches = xml.matchAll(/Item Index="(\d+)"[^>]*Name="([^"]+)"[^>]*(?:Model="([^"]+)")?[^>]*\/>/g);
let count = 0;
for (const m of matches) {
  if (m[3] && count < 20) {
    console.log('Index=' + m[1] + ' Name=' + m[2] + ' Model=' + m[3]);
    count++;
  }
}
