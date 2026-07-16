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
  const items = await pool.request().query('SELECT id, section, index, name, slot FROM mw_items WHERE id IN (1804,1807,1811,1814,1806,1813,1815,1942) OR (section = 0 AND index < 40)');
  items.recordset.forEach(r => console.log('id=' + r.id + ' section=' + r.section + ' index=' + r.index + ' name=' + r.name + ' slot=' + r.slot));
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
