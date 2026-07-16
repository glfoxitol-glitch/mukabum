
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
    const result = await pool.request().query("SELECT * FROM mw_slides ORDER BY sequence ASC");
    return NextResponse.json(result.recordset);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { image, title, url, active, sequence } = await request.json();
    if (!image) return NextResponse.json({ error: "Imagem obrigatória" }, { status: 400 });
    const pool = await getPool();
    const result = await pool
      .request()
      .input("image", image)
      .input("title", title || "")
      .input("url", url || "")
      .input("active", active !== false ? 1 : 0)
      .input("sequence", sequence || 0)
      .query("INSERT INTO mw_slides (image, title, url, active, sequence) VALUES (@image, @title, @url, @active, @sequence); SELECT SCOPE_IDENTITY() as id");
    return NextResponse.json({ id: result.recordset[0]?.id, message: "Banner criado" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
