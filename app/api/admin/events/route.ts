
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
    const result = await pool.request().query("SELECT * FROM mw_events ORDER BY event_date DESC");
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { title, description, event_date } = await request.json();
    if (!title) return NextResponse.json({ error: "Título obrigatório" }, { status: 400 });
    const pool = await getPool();
    const result = await pool
      .request()
      .input("title", title)
      .input("description", description || "")
      .input("event_date", event_date || new Date().toISOString())
      .query("INSERT INTO mw_events (title, description, event_date, created_at) VALUES (@title, @description, @event_date, GETDATE()); SELECT SCOPE_IDENTITY() as id");
    return NextResponse.json({ id: result.recordset[0]?.id, message: "Evento criado" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
