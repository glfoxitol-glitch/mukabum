const fs = require('fs');
const xml = fs.readFileSync('/var/www/mukabum/mukabum-nextjs/lib/bmd/Item_back.xml', 'utf8');
// Mostrar primeiras 3000 chars
console.log(xml.slice(0, 3000));
