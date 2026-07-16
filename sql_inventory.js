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
    
    const r1 = await pool.request().query("SELECT TOP 1 Name, Class, CONVERT(VARBINARY(MAX), Inventory) as Inventory FROM MuOnline.dbo.[Character] WHERE Name = 'Ignis'");
    if (r1.recordset.length > 0) {
      const row = r1.recordset[0];
      console.log('--- Inventory of ' + row.Name + ' (Class ' + row.Class + ') ---');
      if (row.Inventory) {
        const buf = Buffer.from(row.Inventory);
        console.log('Inventory length: ' + buf.length + ' bytes');
        console.log('First 200 bytes (hex): ' + buf.slice(0, 200).toString('hex'));
        const lines = [];
        for (let i = 0; i < 64 && i < buf.length; i += 16) {
          const hex = buf.slice(i, i + 16).toString('hex').match(/.{1,4}/g).join(' ');
          lines.push(hex);
        }
        console.log('First 64 bytes (formatted):');
        lines.forEach(l => console.log('  ' + l));
      } else {
        console.log('Inventory is NULL');
      }
    } else {
      console.log('Ignis not found');
    }
    
    const r2 = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Character' AND TABLE_SCHEMA = 'dbo' ORDER BY ORDINAL_POSITION");
    console.log('--- Columns of Character table ---');
    r2.recordset.forEach(col => console.log(col.COLUMN_NAME + ' (' + col.DATA_TYPE + ')'));
    
    await pool.close();
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
