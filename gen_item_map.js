const sql = require('mssql');
const fs = require('fs');

const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  // Pega TODOS os itens do banco
  const r = await pool.request().query("SELECT section, [index], name, slot FROM mw_items ORDER BY section, [index]");
  
  const map = {};
  for (const row of r.recordset) {
    const s = row.section;
    const idx = row.index;
    if (!map[s]) map[s] = {};
    
    // Gera nome do modelo baseado no nome do item e slot
    const slot = parseInt(row.slot) || 0;
    let model = '';
    
    const nameClean = row.name
      .replace(/[^a-zA-Z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .toLowerCase();
    
    if (slot >= 2 && slot <= 6) {
      // Armadura (helm, armor, pants, gloves, boots)
      const prefixMap = { 2: 'Helm', 3: 'Armor', 4: 'Pant', 5: 'Glove', 6: 'Boot' };
      const prefix = prefixMap[slot] || 'Item';
      model = prefix + nameClean.charAt(0).toUpperCase() + nameClean.slice(1);
    } else {
      model = 'item_' + nameClean;
    }
    
    map[s][idx] = { name: row.name, model };
  }
  
  fs.writeFileSync('lib/bmd/item_section_map.json', JSON.stringify(map, null, 2));
  console.log('item_section_map.json regenerado com', Object.keys(map).length, 'sections');
  console.log('Sections:', Object.keys(map).map(Number).sort((a,b)=>a-b).join(', '));
  
  await pool.close();
})();
