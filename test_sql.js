const sql = require('mssql');
const config = {
  server: '151.242.25.230',
  port: 1433,
  database: 'MuOnline',
  user: 'sa',
  password: 'Jl130400!',
  options: { trustServerCertificate: true }
};
sql.connect(config)
  .then(() => { console.log('CONEXAO OK'); process.exit(0); })
  .catch(e => { console.log('ERRO:', e.message); process.exit(1); });
