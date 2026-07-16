const sql = require('mssql');
const config = { server:'151.242.25.230', port:1433, database:'MuOnline', user:'sa', password:'Jl130400'+String.fromCharCode(33), options:{trustServerCertificate:true} };
async function main() {
  const pool = await sql.connect(config);
  const r = await pool.request().query("SELECT Name, Class, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 64)), 2) as hex FROM Character WHERE Name = 'LuisADM'");
  const p = r.recordset[0];
  console.log('Class:', p.Class);
  console.log('HEX:', p.hex);
  for (let slot = 0; slot < 8; slot++) {
    const off = slot * 8;
    const b0 = parseInt(p.hex.slice(off, off+2), 16);
    const b1 = parseInt(p.hex.slice(off+2, off+4), 16);
    const b2 = parseInt(p.hex.slice(off+4, off+6), 16);
    const b3 = parseInt(p.hex.slice(off+6, off+8), 16);
    if (b0 === 0xFF || (b3 === 0xFF && b2 === 0xFF)) continue;
    console.log('Slot ' + slot + ': b0=' + b0 + ' section=' + b1);
  }
  pool.close();
}
main().catch(e => console.log(e.message));
