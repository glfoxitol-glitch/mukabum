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

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();

  // Vamos ver TODAS as sections que o Item.txt do servidor usa
  // Primeiro, ver os itens de armadura que o LuisADM tem
  // No Inventory normal (para quem nao tem ExtInventory)
  // e no HolyInventory (para quem tem)
  
  const r = await pool.request().query(`
    SELECT c.Name, c.Class, c.ExtInventory,
      CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), SUBSTRING(c.Inventory, 1, 48)), 2) as Inv48,
      CASE WHEN c.ExtInventory > 0 THEN CONVERT(VARCHAR(MAX), CONVERT(VARBINARY(MAX), c.HolyInventory), 2) ELSE NULL END as HolyHex
    FROM [Character] c
    WHERE c.Name IN ('LuisADM', 'Suell', 'David', 'Peke', 'Mendigo', 'Guerreiro', 'Cachorr', 'KmmR', 'SUMM', 'louismk')
    ORDER BY c.Name
  `);
  
  const fs = require('fs');
  const map = JSON.parse(fs.readFileSync('lib/bmd/item_section_map.json', 'utf8'));
  
  for (const row of r.recordset) {
    console.log('\n=== ' + row.Name + ' (Class:' + row.Class + ', Ext:' + row.ExtInventory + ') ===');
    
    let invHex = null;
    if (row.ExtInventory > 0 && row.HolyHex) {
      // Para HolyInventory, processar
      invHex = row.HolyHex;
      console.log('HolyInventory (' + invHex.length/2 + ' bytes)');
    } else if (row.Inv48) {
      invHex = row.Inv48;
      console.log('Inventory normal (48 bytes)');
    }
    
    if (!invHex) { console.log('  Sem dados'); continue; }
    
    const bytes = [];
    for (let i = 0; i < invHex.length; i += 2) bytes.push(parseInt(invHex.slice(i, i+2), 16));
    
    // Slots de equipamento: 0-7 (first 8 slots no Inventory normal)
    // No HolyInventory, usar 4 bytes/slot mas os slots 0-27 sao o Inventory normal
    // e slots 28+ sao extras
    
    // Inventory normal: slots de equipamento sao 0,1,2,3,4,5,6,7 (offset 0-31 bytes)
    // HolyInventory: mesmos slots, mas em 108 bytes de Inventory + 144 bytes extras
    
    const slotsToCheck = [0, 1, 5, 6, 7]; // weapon, shield, helm, armor, pants, gloves, boots, wings
    // No Inventory: slot 0=weapon, 1=shield, 2=helm, 3=armor, 4=pants, 5=gloves, 6=boots, 7=wings
    const slotNames = ['weapon', 'shield', 'helm', 'armor', 'pants', 'gloves', 'boots', 'wings'];
    const slotSectionMap = [0, 6, 7, 8, 9, 10, 11, 12]; // weapon->section0, shield->6, helm->7, etc
    
    for (let slot = 0; slot < 8; slot++) {
      const off = slot * 4;
      if (off + 4 > bytes.length) break;
      const b0 = bytes[off];
      const b1 = bytes[off + 1];
      
      if (b0 === 0 && b1 === 0) { /* empty */ continue; }
      if (b0 === 0xFF && b1 === 0xFF) continue;
      
      const sectionDecoded = (b1 >> 3) & 0x0F;
      const itemIdx = b0 | ((b1 & 0x07) << 8);
      const expectedSection = slotSectionMap[slot];
      
      // Procurar no map
      let itemName = 'DESCONHECIDO';
      let itemModel = null;
      if (map[expectedSection] && map[expectedSection][b0]) {
        itemName = map[expectedSection][b0].name;
        itemModel = map[expectedSection][b0].model;
      } else if (map[sectionDecoded] && map[sectionDecoded][b0]) {
        itemName = map[sectionDecoded][b0].name + ' (section ' + sectionDecoded + ')';
        itemModel = map[sectionDecoded][b0].model;
      }
      
      const b0hex = b0.toString(16).padStart(2,'0');
      const b1hex = b1.toString(16).padStart(2,'0');
      console.log('  ' + slotNames[slot].padEnd(8) + ': b0=' + b0hex + ' b1=' + b1hex + ' sec(dec)=' + sectionDecoded + ' sec(esp)=' + expectedSection + ' idx=' + itemIdx + ' -> ' + itemName + ' model=' + itemModel);
    }
  }

  await pool.close();
})();
