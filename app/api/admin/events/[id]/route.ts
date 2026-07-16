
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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await params;
  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query("SELECT * FROM mw_events WHERE id = @id");
    if (result.recordset.length === 0) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
    return NextResponse.json(result.recordset[0]);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await params;
  try {
    const { title, description, event_date } = await request.json();
    const pool = await getPool();
    await pool
      .request()
      .input("id", id)
      .input("title", title)
      .input("description", description || "")
      .input("event_date", event_date)
      .query("UPDATE mw_events SET title = @title, description = @description, event_date = @event_date WHERE id = @id");
    return NextResponse.json({ message: "Evento atualizado" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await params;
  try {
    const pool = await getPool();
    await pool.request().input("id", id).query("DELETE FROM mw_events WHERE id = @id");
    return NextResponse.json({ message: "Evento excluído" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
