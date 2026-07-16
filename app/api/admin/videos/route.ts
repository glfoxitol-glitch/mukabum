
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
    const result = await pool.request().query("SELECT * FROM mw_videos ORDER BY created_at DESC");
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { title, description, url, active } = await request.json();
    if (!title || !url) return NextResponse.json({ error: "Título e URL obrigatórios" }, { status: 400 });
    const pool = await getPool();
    const result = await pool
      .request()
      .input("title", title)
      .input("description", description || "")
      .input("url", url)
      .input("active", active !== false ? 1 : 0)
      .query("INSERT INTO mw_videos (title, description, url, active, created_at) VALUES (@title, @description, @url, @active, GETDATE()); SELECT SCOPE_IDENTITY() as id");
    return NextResponse.json({ id: result.recordset[0]?.id, message: "Vídeo criado" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
