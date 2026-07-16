const sql = require('mssql');

const config = {
  server: '151.242.25.230',
  port: 1433,
  database: 'MuOnline',
  user: 'sa',
  password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

// SLOT mapping que o route.ts usa
const SLOT_TO_SECTION = { 0: 7, 1: 8, 2: 9, 3: 10, 4: 11, 5: 0, 6: 6, 7: 12 };
const SLOT_TO_NAME = { 0: 'helm', 1: 'armor', 2: 'pants', 3: 'gloves', 4: 'boots', 5: 'weapon', 6: 'shield', 7: 'wing' };

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  const result = await pool.request().query(`
    SELECT TOP 5 c.Name, c.Class, c.ResetCount, c.cLevel, c.MasterResetCount, c.ExtInventory,
      CASE WHEN c.ExtInventory > 0 THEN CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), c.HolyInventory), 2) 
      ELSE CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(c.Inventory, 1, 64)), 2) END as InventoryHex
    FROM [Character] c
    WHERE c.Name IN ('LuisADM', 'SUMM', 'KmmR')
    ORDER BY c.ResetCount DESC
  `);
  
  for (const row of result.recordset) {
    console.log('\n=== ' + row.Name + ' ===');
    console.log('Class:', row.Class, 'ExtInventory:', row.ExtInventory);
    
    if (!row.InventoryHex) { console.log('  NO INVENTORY DATA'); continue; }
    
    const hex = row.InventoryHex;
    console.log('Hex:', hex);
    console.log('Hex length:', hex.length, 'chars =', hex.length/2, 'bytes');
    
    // No Inventory normal (sem ExtInventory):
    // Cada slot de equipamento tem 4 bytes (8 hex chars)
    // b0 = item index (section 0-based)
    // b1 = (section << 3) | (index >> 8) & 0x07  (bits 0-2 = high bits do index, bits 3-6 = section)
    // Ou no caso do Takumi: b0 = section, b1 = index
    
    if (row.ExtInventory > 0) {
      // HolyInventory - formato Takumi
      // Tenta com 10 bytes/slot (padrão do MU para inv extendido)
      // ou 14 bytes/slot
      for (const slotBytes of [10, 14, 8]) {
        const slotChars = slotBytes * 2;
        console.log('\n  --- Tentando ' + slotBytes + ' bytes/slot (' + Math.floor(hex.length/slotChars) + ' slots) ---');
        for (let slot = 0; slot < Math.min(8, Math.floor(hex.length/slotChars)); slot++) {
          const off = slot * slotChars;
          if (off + 4 > hex.length) break;
          const b0 = parseInt(hex.slice(off, off+2), 16);
          const b1 = parseInt(hex.slice(off+2, off+4), 16);
          
          if (b0 === 0xFF && b1 === 0xFF) { console.log('    Slot ' + slot + ' (' + SLOT_TO_NAME[slot] + '): VAZIO'); continue; }
          if (b0 === 0 && b1 === 0) { console.log('    Slot ' + slot + ' (' + SLOT_TO_NAME[slot] + '): zero'); continue; }
          
          // Decode: section = (b1 >> 3) & 0x0F, itemIdx = b0 | ((b1 & 0x07) << 8)
          const section = (b1 >> 3) & 0x0F;
          const itemIdx = b0 | ((b1 & 0x07) << 8);
          const sectionLiteral = b1;
          console.log('    Slot ' + slot + ' (' + SLOT_TO_NAME[slot] + '): b0=' + b0.toString(16).padStart(2,'0') + ' b1=' + b1.toString(16).padStart(2,'0') + ' section(dec)=' + section + ' section(lit)=' + sectionLiteral + ' idx=' + itemIdx + ' full8=' + hex.slice(off, off+8));
        }
      }
    } else {
      console.log('\n  --- Inventory normal (4 bytes/slot) ---');
      for (let slot = 0; slot < 12; slot++) {
        const off = slot * 8;
        if (off + 8 > hex.length) break;
        const slice = hex.slice(off, off + 8);
        if (slice.length < 8) break;
        const b0 = parseInt(slice.slice(0,2), 16);
        const b1 = parseInt(slice.slice(2,4), 16);
        
        if (b0 === 0xFF || b1 === 0xFF) {
          continue;
        }
        
        const section = (b1 >> 3) & 0x0F;
        const itemIdx = b0 | ((b1 & 0x07) << 8);
        
        if (slot < 8) {
          console.log('    Slot ' + slot + ' (' + (SLOT_TO_NAME[slot]||'inv') + '): b0=' + b0.toString(16).padStart(2,'0') + ' b1=' + b1.toString(16).padStart(2,'0') + ' section=' + section + ' idx=' + itemIdx + ' -> ' + slice);
        }
      }
    }
  }
  
  await pool.close();
})();
