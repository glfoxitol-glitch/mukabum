const sql = require('mssql');
const config = {
  server: '151.242.25.230',
  port: 1433,
  database: 'MuOnline',
  user: 'sa',
  password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  try {
    const pool = await new sql.ConnectionPool(config).connect();
    console.log('Connected!');
    
    // First 48 bytes (12 equipment slots) of LuisADM
    const r1 = await pool.request().query("SELECT TOP 1 Name, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as EquipSlots FROM MuOnline.dbo.[Character] WHERE Name = 'LuisADM'");
    if (r1.recordset.length > 0) {
      console.log('--- Equipment Slots (48 bytes) of', r1.recordset[0].Name, '---');
      const hex = r1.recordset[0].EquipSlots;
      console.log(hex);
      // Format in groups of 4 bytes (32 bits per slot)
      const formatted = hex.match(/.{1,8}/g).join(' ');
      console.log('Formatted (4 bytes per slot):', formatted);
    }
    
    // Check for Items table
    const r2 = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Items' ORDER BY ORDINAL_POSITION");
    console.log('\n--- Columns of Items table ---');
    if (r2.recordset.length > 0) {
      r2.recordset.forEach(col => console.log(col.COLUMN_NAME + ' (' + col.DATA_TYPE + ')'));
    } else {
      console.log('Items table not found');
    }
    
    // Also check for DefaultItemType or ItemTemplate tables
    const r3 = await pool.request().query("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND (TABLE_NAME LIKE '%Item%' OR TABLE_NAME LIKE '%item%') ORDER BY TABLE_NAME");
    console.log('\n--- Item-related tables ---');
    if (r3.recordset.length > 0) {
      r3.recordset.forEach(t => console.log(t.TABLE_NAME));
    } else {
      console.log('No item tables found');
    }
    
    await pool.close();
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
