const sql = require('mssql');
const config = {
  server: '151.242.25.230',
  port: 1433,
  database: 'MuOnline',
  user: 'sa',
  password: 'Jl130400!',
  options: { trustServerCertificate: true }
};
async function main() {
  const pool = await sql.connect(config);
  const result = await pool.request().query(`
    SELECT DISTINCT c.Class, c.Name, c.ResetCount
    FROM Character c
    ORDER BY c.Class
  `);
  result.recordset.forEach(r => console.log(`Class ${r.Class}: ${r.Name} (${r.ResetCount} resets)`));
}
main().catch(e => console.log('ERRO:', e.message));
