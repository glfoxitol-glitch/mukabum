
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
    const result = await pool.request().query("SELECT id, title, slug, create_date, active FROM mw_posts ORDER BY id DESC");
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { title, slug, body, active } = await request.json();
    if (!title || !slug) {
      return NextResponse.json({ error: "Título e slug obrigatórios" }, { status: 400 });
    }
    const pool = await getPool();
    const result = await pool
      .request()
      .input("title", title)
      .input("slug", slug)
      .input("body", body || "")
      .input("active", active !== false ? 1 : 0)
      .query("INSERT INTO mw_posts (title, slug, body, create_date, active) VALUES (@title, @slug, @body, GETDATE(), @active); SELECT SCOPE_IDENTITY() as id");
    return NextResponse.json({ id: result.recordset[0]?.id, message: "Notícia criada" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
