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
    SELECT DISTINCT Class, COUNT(*) as Total
    FROM Character
    GROUP BY Class
    ORDER BY Total DESC
  `);
  console.log(JSON.stringify(result.recordset, null, 2));
}
main().catch(e => console.log('ERRO:', e.message));
