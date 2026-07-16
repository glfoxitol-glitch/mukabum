import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { comando } = await request.json();
    if (!comando || typeof comando !== "string") {
      return NextResponse.json({ error: "Comando obrigatório" }, { status: 400 });
    }

    const pool = await getPool();
    await pool
      .request()
      .input("comando", comando.slice(0, 500))
      .query("INSERT INTO server_commands (comando) VALUES (@comando)");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .query("SELECT TOP (20) id, comando, executado, resultado, criado_em FROM server_commands ORDER BY id DESC");
    return NextResponse.json({ comandos: result.recordset });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
