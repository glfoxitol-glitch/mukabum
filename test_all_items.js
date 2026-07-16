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
    SELECT TOP 20 Name, Class,
    CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as EquipHex
    FROM Character ORDER BY ResetCount DESC
  `);
  
  const slots = ['Helm','Armor','Pants','Gloves','Boots','WeaponR','WeaponL'];
  result.recordset.forEach(p => {
    const hex = p.EquipHex;
    const items = [];
    for (let slot = 0; slot < 7; slot++) {
      const offset = slot * 8;
      const b0 = parseInt(hex.slice(offset, offset+2), 16);
      const b1 = parseInt(hex.slice(offset+2, offset+4), 16);
      const b2 = parseInt(hex.slice(offset+4, offset+6), 16);
      const b3 = parseInt(hex.slice(offset+6, offset+8), 16);
      if (b3 === 0xFF && b2 === 0xFF) continue;
      const itemNum = b0 | ((b1 & 0x07) << 8);
      const itemGroup = (b1 >> 3) & 0x0F;
      items.push(`${slots[slot]}:G${itemGroup}N${itemNum}`);
    }
    console.log(`${p.Name}(${p.Class}): ${items.join(', ')}`);
  });
}
main().catch(e => console.log('ERRO:', e.message));
