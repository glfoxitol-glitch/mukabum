import { query } from './db';

// ============================================================================
// Saldo em mw_balance (moeda usada pelo sistema de saque automático).
// Toda variação de saldo também grava uma linha em mw_balance_log, então o
// extrato em app/saldo é só um SELECT dessa tabela — nunca calculado on the fly.
// ============================================================================

export type BalanceLogEntry = {
  id: number;
  amount: number;
  type: string;
  referenceId: number | null;
  description: string | null;
  createdAt: string;
};

export async function getBalance(account: string): Promise<number> {
  const rows = await query<any>(`SELECT amount FROM mw_balance WHERE account = @account`, { account });
  return rows[0]?.amount ?? 0;
}

export async function getBalanceLog(account: string): Promise<BalanceLogEntry[]> {
  const rows = await query<any>(
    `SELECT TOP 100 id, amount, type, reference_id, description, created_at
     FROM mw_balance_log WHERE account = @account ORDER BY created_at DESC`,
    { account }
  );
  return rows.map((r) => ({
    id: r.id,
    amount: r.amount,
    type: r.type,
    referenceId: r.reference_id,
    description: r.description,
    createdAt: r.created_at,
  }));
}

export async function addBalance(
  account: string,
  amount: number,
  type: string,
  referenceId?: number,
  description?: string
): Promise<void> {
  const existing = await query<any>(`SELECT account FROM mw_balance WHERE account = @account`, { account });
  if (existing.length > 0) {
    await query(`UPDATE mw_balance SET amount = amount + @amount WHERE account = @account`, { account, amount });
  } else {
    await query(`INSERT INTO mw_balance (account, amount) VALUES (@account, @amount)`, { account, amount });
  }
  await query(
    `INSERT INTO mw_balance_log (account, amount, type, reference_id, description)
     VALUES (@account, @amount, @type, @referenceId, @description)`,
    { account, amount, type, referenceId: referenceId ?? null, description: description ?? null }
  );
}

export async function deductBalance(
  account: string,
  amount: number,
  type: string,
  referenceId?: number,
  description?: string
): Promise<void> {
  await query(`UPDATE mw_balance SET amount = amount - @amount WHERE account = @account`, { account, amount });
  await query(
    `INSERT INTO mw_balance_log (account, amount, type, reference_id, description)
     VALUES (@account, @amount, @type, @referenceId, @description)`,
    { account, amount: -amount, type, referenceId: referenceId ?? null, description: description ?? null }
  );
}
