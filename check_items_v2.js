const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  // Test LuisADM com HolyInventory
  const r1 = await pool.request().query(
    "SELECT CONVERT(VARCHAR(1000), CONVERT(VARBINARY(MAX), HolyInventory), 2) as HolyHex FROM [Character] WHERE Name = 'LuisADM'"
  );
  console.log('LuisADM HolyInventory (full):', r1.recordset[0].HolyHex);
  console.log('Length:', r1.recordset[0].HolyHex.length, 'chars');

  // Test SUMM com Inventory normal
  const r2 = await pool.request().query(
    "SELECT CONVERT(VARCHAR(1000), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 64)), 2) as InvHex FROM [Character] WHERE Name = 'SUMM'"
  );
  console.log('\nSUMM Inventory (64 bytes):', r2.recordset[0].InvHex);

  // Test KmmR
  const r3 = await pool.request().query(
    "SELECT CONVERT(VARCHAR(1000), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 64)), 2) as InvHex, ExtInventory FROM [Character] WHERE Name = 'KmmR'"
  );
  console.log('\nKmmR ExtInventory:', r3.recordset[0].ExtInventory);
  console.log('KmmR Inventory (64 bytes):', r3.recordset[0].InvHex);

  await pool.close();
})();
