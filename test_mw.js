const sql = require('mssql');
const config = {
  server: '151.242.25.230',
  port: 1433,
  database: 'MuOnline',
  user: 'sa',
  password: 'Jl130400' + String.fromCharCode(33),
  options: { trustServerCertificate: true }
};
async function main() {
  const pool = await sql.connect(config);
  const cols = await pool.request().query('SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = ' + "'mw_items'" + ' ORDER BY ORDINAL_POSITION');
  console.log('Colunas:', cols.recordset.map(r => r.COLUMN_NAME).join(', '));
  const items = await pool.request().query('SELECT TOP 3 * FROM mw_items');
  console.log(JSON.stringify(items.recordset, null, 2));
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
