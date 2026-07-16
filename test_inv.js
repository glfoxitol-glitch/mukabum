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
  const r = await pool.request().query('SELECT TOP 1 Name, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 56)), 2) as hex FROM Character WHERE Name = \\'vinigaysm\\'');
  const hex = r.recordset[0].hex;
  console.log('RAW HEX:', hex);
  for (let slot = 0; slot < 7; slot++) {
    const off = slot * 8;
    const b = [0,1,2,3].map(i => parseInt(hex.slice(off+i*2, off+i*2+2), 16));
    console.log('Slot ' + slot + ': ' + b.map(x => x.toString(16).padStart(2,'0')).join(' ') + ' -> b0=' + b[0] + ' b1=' + b[1] + ' b2=' + b[2] + ' b3=' + b[3]);
  }
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
