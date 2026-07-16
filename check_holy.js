const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  const r = await pool.request().query("SELECT CONVERT(VARCHAR(2000), CONVERT(VARBINARY(MAX), HolyInventory), 2) as HolyHex, ExtInventory FROM [Character] WHERE Name = 'LuisADM'");
  const row = r.recordset[0];
  const hex = row.HolyHex;
  console.log('HolyInventory length:', hex.length, 'chars =', hex.length/2, 'bytes');
  console.log('ExtInventory:', row.ExtInventory);

  // Testar formato: b0=itemType, b1=section  
  console.log('\n=== Tentando b0=itemType, b1=section literal ===');
  const slotSize14 = 28;
  for (let i = 0; i < Math.min(16, Math.floor(hex.length/slotSize14)); i++) {
    const off = i * slotSize14;
    const slice = hex.slice(off, off+slotSize14);
    if (slice.length < 8) break;
    const b0 = parseInt(slice.slice(0,2), 16);
    const b1 = parseInt(slice.slice(2,4), 16);
    if (b0 === 0 && b1 === 0) { console.log('  Slot ' + i.toString().padEnd(2) + ': VAZIO'); continue; }
    console.log('  Slot ' + i.toString().padEnd(2) + ': b0=' + b0.toString(16).padStart(2,'0') + ' b1=' + b1.toString(16).padStart(2,'0') + ' section(literal)=' + b1 + ' slice=' + slice);
  }

  await pool.close();
})();
