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
    SELECT TOP 1 * FROM Character ORDER BY ResetCount DESC
  `);
  console.log('Colunas:', Object.keys(result.recordset[0]).join(', '));
}
main().catch(e => console.log('ERRO:', e.message));
