const sql = require('mssql');
const fs = require('fs');

const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};

(async () => {
  // 1) Carrega o map existente (Item_back.xml -> sections 0-15)
  const existingPath = 'lib/bmd/item_section_map.json.bak';
  let map = {};
  if (fs.existsSync(existingPath)) {
    map = JSON.parse(fs.readFileSync(existingPath, 'utf8'));
    console.log('Carregado backup com', Object.keys(map).length, 'sections');
  }

  // 2) Pega itens custom do banco (section >= 100)
  const pool = await new sql.ConnectionPool(config).connect();
  const r = await pool.request().query(
    "SELECT section, [index], name, slot FROM mw_items WHERE section >= 100 ORDER BY section, [index]"
  );

  let added = 0;
  for (const row of r.recordset) {
    const s = row.section;
    const idx = row.index;
    if (!map[s]) map[s] = {};

    // Gera nome do modelo baseado no padrao dos BMDs existentes
    const slot = parseInt(row.slot) || 0;
    let model = '';

    if (slot >= 2 && slot <= 6 && s < 200) {
      // Armadura: padrao ClassXX
      const prefixMap = { 2: 'Helm', 3: 'Armor', 4: 'Pant', 5: 'Glove', 6: 'Boot' };
      const prefix = prefixMap[slot];
      // Usa o section como numero da classe (ex: FableV2 section=150 -> Class150)
      model = prefix + 'Class' + s;
    } else {
      // Weapon / Shield / Wing: nome do item
      const nameClean = row.name
        .replace(/[^a-zA-Z0-9]/g, '_')
        .replace(/_+/g, '_')
        .toLowerCase();
      model = 'item_' + nameClean;
    }

    map[s][idx] = { name: row.name, model };
    added++;
  }

  // Salva
  fs.writeFileSync('lib/bmd/item_section_map.json', JSON.stringify(map, null, 2));
  console.log('Salvo! Sections:', Object.keys(map).length, '| Itens custom adicionados:', added);
  console.log('Sections:', Object.keys(map).map(Number).sort((a,b)=>a-b).join(', '));

  // Mostra itens Fable V2
  if (map[150]) {
    console.log('\nFable V2 (section 150):');
    Object.keys(map[150]).forEach(k => console.log('  [' + k + ']:', map[150][k].name, '->', map[150][k].model));
  }

  await pool.close();
})();
