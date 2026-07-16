const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  // Check ExtInventory and HolyInventory for LuisADM
  const r1 = await pool.request().query("SELECT Name, Class, ExtInventory, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), HolyInventory), 2) as HolyHex FROM [Character] WHERE Name = 'LuisADM'");
  console.log('--- LuisADM Ext info ---');
  console.log('ExtInventory:', r1.recordset[0].ExtInventory);
  console.log('HolyInventory hex:', r1.recordset[0].HolyHex);

  // Check what SUMM has (class 82 - Summoner)
  const r2 = await pool.request().query("SELECT TOP 1 Name, Class, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as InvHex FROM [Character] WHERE Name = 'SUMM'");
  console.log('\n--- SUMM ---');
  console.log('Name:', r2.recordset[0].Name, 'Class:', r2.recordset[0].Class);
  console.log('InvHex:', r2.recordset[0].InvHex);

  // Try reading inventory from byte 0 instead of 1 for LuisADM
  const r3 = await pool.request().query("SELECT CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 0, 48)), 2) as InvFrom0 FROM [Character] WHERE Name = 'LuisADM'");
  console.log('\n--- LuisADM Inventory from byte 0 ---');
  console.log(r3.recordset[0].InvFrom0);

  await pool.close();
})();
