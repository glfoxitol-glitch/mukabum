
import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

function getUser(request: NextRequest): string | null {
  const auth = request.headers.get("authorization") || "";
  const token = auth.replace("Bearer ", "");
  if (!token) return null;
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString());
    return decoded.u;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const pool = await getPool();
    const result = await pool.request().query("SELECT * FROM mw_streamers ORDER BY account ASC");
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { account, twitch, status, link } = await request.json();
    if (!account) return NextResponse.json({ error: "Conta obrigatória" }, { status: 400 });
    const pool = await getPool();
    const result = await pool
      .request()
      .input("account", account)
      .input("twitch", twitch || "")
      .input("status", status || "offline")
      .input("link", link || "")
      .query("INSERT INTO mw_streamers (account, twitch, status, link) VALUES (@account, @twitch, @status, @link); SELECT SCOPE_IDENTITY() as id");
    return NextResponse.json({ id: result.recordset[0]?.id, message: "Streamer criado" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
