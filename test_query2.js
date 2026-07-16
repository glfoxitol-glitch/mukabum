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
    SELECT TOP 3 c.Name, c.Class, c.ResetCount, c.cLevel, c.MasterResetCount,
    CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(c.Inventory, 1, 48)), 2) as InventoryHex
    FROM Character c
    ORDER BY c.ResetCount DESC
  `);
  console.log(JSON.stringify(result.recordset, null, 2));
}
main().catch(e => console.log('ERRO:', e.message));
