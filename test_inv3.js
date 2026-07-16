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
  const q = "SELECT Name, CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 96)), 2) as hex FROM Character WHERE Name = 'vinigaysm'";
  const r = await pool.request().query(q);
  const hex = r.recordset[0].hex;
  const slots = ['Helm','Armor','Pants','Gloves','Boots','WeaponR','WeaponL','Wing','Pet','RingR','RingL','Pendant'];
  for (let s = 0; s < 12; s++) {
    const off = s * 8;
    const b = [0,1,2,3].map(i => parseInt(hex.slice(off+i*2,off+i*2+2),16));
    if (b[3] === 0xFF && b[2] === 0xFF) { console.log(slots[s] + ': vazio'); continue; }
    const g = b[1] >> 4;
    const n = b[0];
    console.log(slots[s] + ': b=[' + b.map(x=>x.toString(16).padStart(2,'0')).join(',') + '] G=' + g + ' N=' + n);
  }
  pool.close();
}
main().catch(e => console.log('ERRO:', e.message));
