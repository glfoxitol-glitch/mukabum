const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

function describeSlots(hex, slotCount, bytesPerSlot) {
  const charsPerSlot = bytesPerSlot * 2;
  for (let i = 0; i < slotCount; i++) {
    const off = i * charsPerSlot;
    if (off + charsPerSlot > hex.length) break;
    const slotHex = hex.slice(off, off + charsPerSlot);
    const isEquip = i < 12 ? '(equip)' : '(inv)';
    
    // Tenta parse como 4 bytes de item (formato padrão MU)
    if (bytesPerSlot >= 4) {
      const b0 = parseInt(slotHex.slice(0, 2), 16);
      const b1 = parseInt(slotHex.slice(2, 4), 16);
      const b3 = parseInt(slotHex.slice(6, 8), 16);
      const section = (b1 >> 3) & 0x0F;
      const itemIdx = b0 | ((b1 & 0x07) << 8);
      const isEmpty = b3 >= 0xFE || (b0 === 0xFF && b1 === 0xFF);
      console.log(`Slot ${i} ${isEquip}: ${slotHex.slice(0,8)}...${slotHex.slice(-4)} -> b0=${b0} b1=${b1} section=${section} idx=${itemIdx}${isEmpty ? ' [VAZIO]' : ''}`);
    } else {
      console.log(`Slot ${i} ${isEquip}: ${slotHex}`);
    }
  }
}

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  const r1 = await pool.request().query(
    "SELECT CONVERT(VARCHAR(2000), CONVERT(VARBINARY(MAX), HolyInventory), 2) as HolyHex, ExtInventory FROM [Character] WHERE Name = 'LuisADM'"
  );
  const holyHex = r1.recordset[0].HolyHex;
  console.log('LuisADM - ExtInventory:', r1.recordset[0].ExtInventory);
  console.log('HolyInventory length:', holyHex.length, 'chars =', holyHex.length/2, 'bytes');
  console.log('\n--- HolyInventory (full) ---');
  console.log(holyHex);
  
  // Tenta 18 bytes por slot
  console.log('\n--- Parse como 18 bytes/slot ---');
  describeSlots(holyHex, 16, 18);
  
  // Tenta 4 bytes por slot (formato padrão)
  console.log('\n--- Parse como 4 bytes/slot ---');
  describeSlots(holyHex, 16, 4);
  
  // Tenta ler o Inventory normal tbm
  const r2 = await pool.request().query(
    "SELECT CONVERT(VARCHAR(500), CONVERT(VARBINARY(MAX), SUBSTRING(Inventory, 1, 64)), 2) as InvHex FROM [Character] WHERE Name = 'LuisADM'"
  );
  console.log('\n--- Inventory normal (primeiros 64 bytes) ---');
  console.log(r2.recordset[0].InvHex);
  describeSlots(r2.recordset[0].InvHex, 12, 4);
  
  await pool.close();
})();
