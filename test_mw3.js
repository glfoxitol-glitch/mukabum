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
  const items = await pool.request().query('SELECT id, section, [index], name, slot FROM mw_items WHERE id IN (1804,1807,1811,1814,1806,1813,1815,1942,1942)');
  items.recordset.forEach(r => console.log('id=' + r.id + ' sec=' + r.section + ' idx=' + r.index + ' name=' + r.name + ' slot=' + r.slot));
  const helms = await pool.request().query('SELECT id, section, [index], name, slot FROM mw_items WHERE section = 0 AND [index] < 40 ORDER BY [index]');
  helms.recordset.forEach(r => console.log('HELM id=' + r.id + ' idx=' + r.index + ' name=' + r.name));
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
