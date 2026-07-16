import { NextRequest, NextResponse } from 'next/server';
import { getPool, sql } from '@/lib/db';

// ============================================================================
// CONFIRMADO com o Hermes em 01/07/2026: a MEMB_INFO guarda a senha em
// TEXTO PURO (sem hash nenhum) — testado com conta real (memb__pwd = "1212").
// Isso é assim porque o GameServer (Takumi) espera comparar a senha crua.
// Não tem como mudar isso sem recompilar o emulador, então o site precisa
// seguir a mesma convenção pra as contas conseguirem logar no jogo.
// ============================================================================

function normalizePassword(plain: string): string {
  return plain; // sem hash — grava exatamente como o jogador digitou
}

function validate(body: any): string | null {
  const { username, password, confirmPassword, name, email, confirmEmail, country, whatsapp } = body;

  if (!name || name.trim().length < 3) return 'Nome deve ter no mínimo 3 caracteres';
  if (!username || username.length < 4 || username.length > 10) return 'Usuário deve ter entre 4 e 10 caracteres';
  if (!/^[a-zA-Z0-9]+$/.test(username)) return 'Usuário deve conter apenas letras e números';
  if (!password || password.length < 4 || password.length > 10) return 'Senha deve ter entre 4 e 10 caracteres';
  if (password !== confirmPassword) return 'As senhas não coincidem';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'E-mail inválido';
  if (email !== confirmEmail) return 'Os e-mails não coincidem';
  if (!country) return 'Selecione um país';
  if (!whatsapp || whatsapp.replace(/\D/g, '').length < 10) return 'Telefone inválido';

  return null;
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Requisição inválida' }, { status: 400 });
  }

  const validationError = validate(body);
  if (validationError) {
    return NextResponse.json({ success: false, error: validationError }, { status: 400 });
  }

  const { username, password, name, email } = body;

  try {
    const pool = await getPool();

    // checa se usuário ou e-mail já existem
    const existing = await pool
      .request()
      .input('username', sql.VarChar, username)
      .input('email', sql.VarChar, email)
      .query(`SELECT memb___id FROM MEMB_INFO WHERE memb___id = @username OR mail_addr = @email`);

    if (existing.recordset.length > 0) {
      return NextResponse.json(
        { success: false, error: 'Usuário ou e-mail já cadastrado' },
        { status: 409 }
      );
    }

    // ✅ CONFIRMADO com o Hermes em 01/07/2026 — INSERT mínimo necessário:
    // memb___id, memb__pwd, memb_name, sno__numb, bloc_code, ctl1_code + mail_addr
    // (mail_addr aceita nulo mas é bom preencher). memb_guid é IDENTITY (auto).
    // Os outros NOT NULL (AccountLevel, AccountExpireDate, Lock, tfa_enabled)
    // têm DEFAULT no banco, não precisam ser informados.
    //
    // sno__numb: Hermes confirmou que "geralmente repete o memb___id" — é o
    // que estamos usando abaixo. Se o Hermes confirmar outro padrão, é só
    // trocar essa linha.
    //
    // ⚠️ tel_numb (telefone/WhatsApp) NÃO estava na lista de colunas confirmadas
    // pelo Hermes — removido do INSERT por segurança (poderia dar erro de
    // "coluna não existe"). O telefone continua sendo coletado e validado no
    // formulário, só não está sendo salvo em lugar nenhum ainda. Se quiser
    // guardar esse dado, decide com o Hermes onde ele deveria ir (nova coluna
    // na MEMB_INFO, ou uma tabela separada) e eu conecto.
    await pool
      .request()
      .input('id', sql.VarChar, username)
      .input('pwd', sql.VarChar, normalizePassword(password))
      .input('name', sql.VarChar, name)
      .input('mail', sql.VarChar, email)
      .query(`
        INSERT INTO MEMB_INFO (memb___id, memb__pwd, memb_name, sno__numb, bloc_code, ctl1_code, mail_addr)
        VALUES (@id, @pwd, @name, @id, '0', '0', @mail)
      `);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/register] erro ao criar conta:', err.message);
    return NextResponse.json(
      { success: false, error: 'Erro ao criar conta. Tente novamente em instantes.' },
      { status: 500 }
    );
  }
}
