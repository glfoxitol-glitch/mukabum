import sql from 'mssql';

// Pool de conexão único e reaproveitado em todas as queries.
// As credenciais vêm do .env.local (nunca commitar esse arquivo).
const config: sql.config = {
  server: process.env.DB_SERVER || '',
  port: Number(process.env.DB_PORT) || 1433,
  database: process.env.DB_DATABASE || 'MuOnline',
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log('[db] Conectado ao SQL Server');
        return pool;
      })
      .catch((err) => {
        poolPromise = null; // permite tentar reconectar na próxima chamada
        console.error('[db] Erro ao conectar no SQL Server:', err.message);
        throw err;
      });
  }
  return poolPromise;
}

// Helper simples para SELECTs. Uso: const rows = await query('SELECT * FROM mw_posts');
export async function query<T = any>(text: string, params?: Record<string, any>): Promise<T[]> {
  const pool = await getPool();
  const request = pool.request();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      request.input(key, value);
    }
  }
  const result = await request.query(text);
  return result.recordset as T[];
}

export { sql };
