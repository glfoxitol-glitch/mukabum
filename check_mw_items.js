const sql = require('mssql');
const config = {
  server: '151.242.25.230',
  port: 1433, database: 'MuOnline', user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  try {
    const pool = await new sql.ConnectionPool(config).connect();
    console.log('Connected!');

    const r1 = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'mw_items' ORDER BY ORDINAL_POSITION");
    console.log('--- mw_items columns ---');
    r1.recordset.forEach(c => console.log(c.COLUMN_NAME + ' (' + c.DATA_TYPE + ')'));

    const r2 = await pool.request().query("SELECT TOP 10 id, section, [index], name, slot FROM mw_items ORDER BY id");
    console.log('\n--- Top 10 mw_items ---');
    r2.recordset.forEach(r => console.log(JSON.stringify(r)));

    const r3 = await pool.request().query("SELECT DISTINCT slot FROM mw_items ORDER BY slot");
    console.log('\n--- Distinct slots ---');
    r3.recordset.forEach(r => console.log('slot:', r.slot));

    await pool.close();
  } catch (err) {
    console.error('Error:', err.message);
    if (err.message.includes('Invalid object')) console.log('mw_items table does not exist');
  }
})();
