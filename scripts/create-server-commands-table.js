// Script único para criar a tabela server_commands no SQL Server do MU.
// Uso: node scripts/create-server-commands-table.js
const fs = require("fs");
const path = require("path");
const sql = require("mssql");

const envPath = path.join(__dirname, "..", ".env.local");
for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
  const match = line.match(/^([A-Z_]+)=(.*)$/);
  if (match) process.env[match[1]] = match[2].trim();
}

async function main() {
  const config = {
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT) || 1433,
    database: process.env.DB_DATABASE || "MuOnline",
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
      encrypt: process.env.DB_ENCRYPT === "true",
      trustServerCertificate: true,
    },
  };

  const pool = await sql.connect(config);

  const exists = await pool.request().query(`
    SELECT 1 FROM sysobjects WHERE name='server_commands' AND xtype='U'
  `);

  if (exists.recordset.length > 0) {
    console.log("Tabela server_commands já existe.");
  } else {
    await pool.request().query(`
      CREATE TABLE server_commands (
        id INT IDENTITY(1,1) PRIMARY KEY,
        comando VARCHAR(500),
        executado INT DEFAULT 0,
        resultado VARCHAR(500),
        criado_em DATETIME DEFAULT GETDATE()
      )
    `);
    console.log("Tabela server_commands criada com sucesso.");
  }

  await pool.close();
}

main().catch((err) => {
  console.error("Erro:", err.message);
  process.exit(1);
});
