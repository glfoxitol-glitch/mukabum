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
  // Ver inventário do LuisADM em detalhes
  const result = await pool.request().query(`
    SELECT TOP 1 Name, Class,
    CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 48)), 2) as EquipHex
    FROM Character WHERE Name = 'LuisADM'
  `);
  const hex = result.recordset[0].EquipHex;
  console.log('InventoryHex:', hex);
  // Parsear os slots
  for (let slot = 0; slot < 6; slot++) {
    const offset = slot * 8;
    const b0 = parseInt(hex.slice(offset, offset+2), 16);
    const b1 = parseInt(hex.slice(offset+2, offset+4), 16);
    const b2 = parseInt(hex.slice(offset+4, offset+6), 16);
    const b3 = parseInt(hex.slice(offset+6, offset+8), 16);
    if (b3 === 0xFF && b2 === 0xFF) { console.log(`Slot ${slot}: vazio`); continue; }
    const itemNum = b0 | ((b1 & 0x07) << 8);
    const itemGroup = (b1 >> 3) & 0x0F;
    console.log(`Slot ${slot}: Group=${itemGroup} ItemNum=${itemNum} (hex: ${b0.toString(16).padStart(2,'0')} ${b1.toString(16).padStart(2,'0')})`);
  }
}
main().catch(e => console.log('ERRO:', e.message));
