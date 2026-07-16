const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  const r1 = await pool.request().query("SELECT CONVERT(VARCHAR(500), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as InvHex FROM [Character] WHERE Name = 'SUMM'");
  const hex = r1.recordset[0].InvHex;
  console.log('SUMM Inventory (48 bytes):', hex);
  for (let i = 0; i < 12; i++) {
    const off = i * 8;
    const b0 = parseInt(hex.slice(off, off+2), 16);
    const b1 = parseInt(hex.slice(off+2, off+4), 16);
    if (b0 === 255 || b1 === 255) { console.log('  Slot', i, ': VAZIO'); continue; }
    const section = (b1 >> 3) & 0x0F;
    const idx = b0 | ((b1 & 0x07) << 8);
    console.log('  Slot', i, ': section=' + section + ' index=' + idx + ' hex=' + hex.slice(off, off+8));
  }
  
  await pool.close();
})();
