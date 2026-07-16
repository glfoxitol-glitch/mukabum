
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
    const result = await pool.request().input("id", id).query("SELECT * FROM mw_slides WHERE id = @id");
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
    const { image, title, url, active, sequence } = await request.json();
    const pool = await getPool();
    await pool
      .request()
      .input("id", id)
      .input("image", image)
      .input("title", title || "")
      .input("url", url || "")
      .input("active", active !== false ? 1 : 0)
      .input("sequence", sequence || 0)
      .query("UPDATE mw_slides SET image = @image, title = @title, url = @url, active = @active, sequence = @sequence WHERE id = @id");
    return NextResponse.json({ message: "Banner atualizado" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { id } = await params;
  try {
    const pool = await getPool();
    await pool.request().input("id", id).query("DELETE FROM mw_slides WHERE id = @id");
    return NextResponse.json({ message: "Banner excluído" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
