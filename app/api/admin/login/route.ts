
import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ error: "Usuário e senha obrigatórios" }, { status: 400 });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("username", username)
      .input("password", password)
      .query("SELECT memb___id, memb__pwd, memb_name, AccountLevel FROM MEMB_INFO WHERE memb___id = @username");

    if (result.recordset.length === 0) {
      return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 });
    }

    const user = result.recordset[0];
    if (user.AccountLevel < 1) {
      return NextResponse.json({ error: "Acesso não autorizado" }, { status: 403 });
    }

    const token = Buffer.from(JSON.stringify({ u: user.memb___id, t: Date.now() })).toString("base64");

    return NextResponse.json({ token, user: { name: user.memb_name || user.memb___id } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "Token não fornecido" }, { status: 401 });
  }
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString());
    return NextResponse.json({ valid: true, user: decoded.u });
  } catch {
    return NextResponse.json({ error: "Token inválido" }, { status: 401 });
  }
}
