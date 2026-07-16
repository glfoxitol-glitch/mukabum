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
  const items = await pool.request().query('SELECT id, section, [index], name, slot FROM mw_items WHERE id >= 1800 AND id <= 1950 ORDER BY id');
  items.recordset.forEach(r => console.log('id=' + r.id + ' sec=' + r.section + ' idx=' + r.index + ' name=' + r.name + ' slot=' + r.slot));
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
