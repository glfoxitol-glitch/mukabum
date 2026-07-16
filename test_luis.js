const fs = require('fs');
const customMap = JSON.parse(fs.readFileSync('lib/bmd/custom_items_map.json', 'utf8'));

// Simular o inventoryHex do LuisADM (vazio pois ele desequipou)
// Precisamos ver o hex atual dele
const sql = require('mssql');
const config = { server:'151.242.25.230', port:1433, database:'MuOnline', user:'sa', password:'Jl130400'+String.fromCharCode(33), options:{trustServerCertificate:true} };

async function main() {
  const pool = await sql.connect(config);
  const r = await pool.request().query("SELECT Name, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 64)), 2) as hex FROM Character WHERE Name = 'LuisADM'");
  const hex = r.recordset[0].hex;
  console.log('RAW HEX:', hex);
  for (let slot = 0; slot < 8; slot++) {
    const off = slot * 8;
    const b0 = parseInt(hex.slice(off, off+2), 16);
    const b1 = parseInt(hex.slice(off+2, off+4), 16);
    const b2 = parseInt(hex.slice(off+4, off+6), 16);
    const b3 = parseInt(hex.slice(off+6, off+8), 16);
    if (b0 === 0xFF || (b3 === 0xFF && b2 === 0xFF)) { console.log('Slot ' + slot + ': VAZIO'); continue; }
    const section = b1;
    const custom = customMap[section];
    console.log('Slot ' + slot + ': b0=' + b0 + ' b1(section)=' + b1 + ' custom=' + JSON.stringify(custom));
  }
  pool.close();
}
main().catch(e => console.log(e.message));
