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
    
    // Top 5 by ResetCount
    const r1 = await pool.request().query("SELECT TOP 5 Name, Class, ResetCount, CONVERT(VARBINARY(MAX), Inventory) as Inventory FROM MuOnline.dbo.[Character] ORDER BY ResetCount DESC");
    console.log('--- Top 5 Characters ---');
    for (const row of r1.recordset) {
      const buf = row.Inventory ? Buffer.from(row.Inventory) : null;
      const len = buf ? buf.length : 0;
      const hex = buf ? buf.slice(0, 24).toString('hex') : 'NULL';
      console.log(row.Name + ' (Class ' + row.Class + ', Resets ' + row.ResetCount + ') - InvSize: ' + len + ' - First 24 hex: ' + hex);
    }
    
    // Size of Inventory
    const r2 = await pool.request().query("SELECT TOP 1 Name, LEN(Inventory) as TamanhoInventory, SUBSTRING(Inventory, 1, 24) as PrimeirosBytes FROM MuOnline.dbo.[Character] ORDER BY ResetCount DESC");
    console.log('\n--- Inventory Size ---');
    if (r2.recordset.length > 0) {
      const row = r2.recordset[0];
      console.log('Name: ' + row.Name);
      console.log('Tamanho: ' + row.TamanhoInventory + ' bytes');
      console.log('Primeiros 24 bytes (hex): ' + (row.PrimeirosBytes ? Buffer.from(row.PrimeirosBytes).toString('hex') : 'NULL'));
    }
    
    await pool.close();
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
