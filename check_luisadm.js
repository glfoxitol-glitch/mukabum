const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  const r = await pool.request().query("SELECT TOP 1 Name, Class, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as InvHex FROM [Character] WHERE Name = 'LuisADM'");
  const row = r.recordset[0];
  console.log('Name:', row.Name, 'Class:', row.Class);
  console.log('InventoryHex:', row.InvHex);
  console.log('Length:', row.InvHex.length, 'chars =', row.InvHex.length/2, 'bytes');
  for (let slot = 0; slot < 12; slot++) {
    const off = slot * 8;
    const hex = row.InvHex.slice(off, off + 8);
    const b0 = parseInt(hex.slice(0,2), 16);
    const b1 = parseInt(hex.slice(2,4), 16);
    const itemIdx = b0;
    const section = (b1 >> 3) & 0x0F;
    console.log('Slot', slot, ':', hex, 'b0=' + b0, 'section=' + section, 'itemIdx=' + itemIdx);
  }
  await pool.close();
})();
