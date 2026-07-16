const sql = require('mssql');
const config = {
  server: '151.242.25.230', port: 1433, database: 'MuOnline',
  user: 'sa', password: 'Jl130400!',
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 1, min: 0, idleTimeoutMillis: 10000 },
};
(async () => {
  const pool = await new sql.ConnectionPool(config).connect();
  
  // Ver a tabela mw_items (item catalog)
  console.log('=== mw_items columns ===');
  const cols = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'mw_items' ORDER BY ORDINAL_POSITION");
  cols.recordset.forEach(c => console.log(c.COLUMN_NAME, c.DATA_TYPE));
  
  console.log('\n=== mw_items (first 10) ===');
  const items = await pool.request().query("SELECT TOP 10 * FROM mw_items");
  items.recordset.forEach(i => console.log(JSON.stringify(i)));
  
  console.log('\n=== Total mw_items count: ===');
  const cnt = await pool.request().query("SELECT COUNT(*) as cnt FROM mw_items");
  console.log(cnt.recordset[0].cnt);
  
  // Ver DefaultClassType
  console.log('\n=== DefaultClassType columns ===');
  const cols2 = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'DefaultClassType' ORDER BY ORDINAL_POSITION");
  cols2.recordset.forEach(c => console.log(c.COLUMN_NAME, c.DATA_TYPE));
  
  console.log('\n=== DefaultClassType ===');
  const dct = await pool.request().query("SELECT * FROM DefaultClassType");
  dct.recordset.forEach(r => console.log(JSON.stringify(r)));
  
  // Ver items com 'Fable' no nome
  console.log('\n=== Items com Fable ===');
  const fable = await pool.request().query("SELECT * FROM mw_items WHERE name LIKE '%Fable%' OR name LIKE '%fable%'");
  if (fable.recordset.length > 0) {
    fable.recordset.forEach(i => console.log(JSON.stringify(i)));
  } else {
    console.log('Nenhum item Fable encontrado em mw_items');
  }
  
  // Ver items com Peste Negra
  console.log('\n=== Items com Peste ===');
  const peste = await pool.request().query("SELECT * FROM mw_items WHERE name LIKE '%Peste%' OR name LIKE '%Negra%'");
  if (peste.recordset.length > 0) {
    peste.recordset.forEach(i => console.log(JSON.stringify(i)));
  } else {
    console.log('Nenhum item Peste encontrado em mw_items');
  }
  
  await pool.close();
})();
