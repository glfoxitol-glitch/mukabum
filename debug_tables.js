const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};
(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  const r = await pool.request().query("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME");
  r.recordset.forEach(t => console.log(t.TABLE_NAME));
  await pool.close();
})();
