import sql from 'mssql';
import crypto from 'crypto';
import { getPool as getPlatformPool } from './db';

// ============================================================================
// Gerenciador de pools de conexão por cliente (multi-tenant).
// Cada cliente pode apontar o site para o próprio SQL Server. As credenciais
// ficam guardadas (criptografadas) na tabela client_db_config do banco da
// PLATAFORMA (o mesmo banco de lib/db.ts) — não no banco do cliente, já que
// é justamente esse banco que estamos tentando descobrir.
//
// Se o cliente nunca configurou nada, getClientDb() cai de volta no pool
// padrão (lib/db.ts, variáveis de ambiente) — o site nunca fica sem banco.
// ============================================================================

const TTL_MS = 30 * 60 * 1000; // 30 minutos
const DEFAULT_CLIENT_ID = 'default';

interface CachedPool {
  pool: sql.ConnectionPool;
  expiresAt: number;
}

interface ClientDbRow {
  client_id: string;
  db_server: string;
  db_port: number;
  db_user: string;
  db_password_enc: string;
  db_database: string;
}

export interface ClientDbInput {
  ip: string;
  porta: number;
  usuario: string;
  senha: string;
  banco: string;
}

export interface ClientDbPublicConfig {
  ip: string;
  porta: number;
  usuario: string;
  banco: string;
  configurado: boolean;
}

const cache = new Map<string, CachedPool>();

function getEncryptionKey(): Buffer {
  const secret = process.env.DB_CONFIG_ENCRYPTION_KEY || process.env.SESSION_SECRET || 'troque-este-segredo-antes-de-ir-pra-producao';
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join('.');
}

function decryptSecret(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split('.');
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);
  return decrypted.toString('utf8');
}

let tableEnsured = false;
async function ensureTable(): Promise<void> {
  if (tableEnsured) return;
  const pool = await getPlatformPool();
  await pool.request().query(`
    IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'client_db_config')
    CREATE TABLE client_db_config (
      id INT IDENTITY(1,1) PRIMARY KEY,
      client_id VARCHAR(100) NOT NULL UNIQUE,
      db_server VARCHAR(255) NOT NULL,
      db_port INT NOT NULL,
      db_user VARCHAR(255) NOT NULL,
      db_password_enc NVARCHAR(500) NOT NULL,
      db_database VARCHAR(255) NOT NULL,
      updated_at DATETIME NOT NULL DEFAULT GETDATE()
    )
  `);
  tableEnsured = true;
}

async function loadRow(clientId: string): Promise<ClientDbRow | null> {
  await ensureTable();
  const pool = await getPlatformPool();
  const result = await pool.request().input('clientId', clientId).query(
    'SELECT client_id, db_server, db_port, db_user, db_password_enc, db_database FROM client_db_config WHERE client_id = @clientId'
  );
  return (result.recordset[0] as ClientDbRow) || null;
}

// Abre uma conexão de teste com um timeout curto e fecha em seguida.
// Usado tanto pela rota de config quanto internamente antes de trocar o pool.
export async function testConnection(input: ClientDbInput): Promise<{ ok: boolean; error?: string }> {
  const testPool = new sql.ConnectionPool({
    server: input.ip,
    port: input.porta,
    database: input.banco,
    user: input.usuario,
    password: input.senha,
    connectionTimeout: 5000,
    requestTimeout: 5000,
    options: { encrypt: false, trustServerCertificate: true },
  });
  try {
    await testPool.connect();
    await testPool.close();
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err.message };
  }
}

export async function saveClientDbConfig(clientId: string, input: ClientDbInput): Promise<void> {
  await ensureTable();
  const pool = await getPlatformPool();
  const encrypted = encryptSecret(input.senha);
  await pool
    .request()
    .input('clientId', clientId)
    .input('server', input.ip)
    .input('port', input.porta)
    .input('user', input.usuario)
    .input('password', encrypted)
    .input('database', input.banco)
    .query(`
      IF EXISTS (SELECT 1 FROM client_db_config WHERE client_id = @clientId)
        UPDATE client_db_config
        SET db_server = @server, db_port = @port, db_user = @user, db_password_enc = @password, db_database = @database, updated_at = GETDATE()
        WHERE client_id = @clientId
      ELSE
        INSERT INTO client_db_config (client_id, db_server, db_port, db_user, db_password_enc, db_database)
        VALUES (@clientId, @server, @port, @user, @password, @database)
    `);
  invalidateClientDb(clientId);
}

export async function getClientDbConfig(clientId: string = DEFAULT_CLIENT_ID): Promise<ClientDbPublicConfig | null> {
  const row = await loadRow(clientId);
  if (!row) return null;
  return {
    ip: row.db_server,
    porta: row.db_port,
    usuario: row.db_user,
    banco: row.db_database,
    configurado: true,
  };
}

export function invalidateClientDb(clientId: string = DEFAULT_CLIENT_ID): void {
  const cached = cache.get(clientId);
  if (cached) {
    cached.pool.close().catch(() => {});
    cache.delete(clientId);
  }
}

// Retorna o pool de conexão do cliente. Se ele nunca configurou um banco
// próprio, cai de volta no pool padrão (lib/db.ts / .env.local) — o site
// continua funcionando normalmente (ex: mukabum.com).
export async function getClientDb(clientId: string = DEFAULT_CLIENT_ID): Promise<sql.ConnectionPool> {
  const cached = cache.get(clientId);
  if (cached && cached.expiresAt > Date.now()) return cached.pool;

  const row = await loadRow(clientId);
  if (!row) return getPlatformPool();

  const pool = new sql.ConnectionPool({
    server: row.db_server,
    port: row.db_port,
    database: row.db_database,
    user: row.db_user,
    password: decryptSecret(row.db_password_enc),
    options: { encrypt: false, trustServerCertificate: true },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  });
  await pool.connect();
  cache.set(clientId, { pool, expiresAt: Date.now() + TTL_MS });
  return pool;
}
