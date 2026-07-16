import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { mensagem } = await request.json();

    if (!mensagem || typeof mensagem !== "string") {
      return NextResponse.json({ error: "Mensagem obrigatória" }, { status: 400 });
    }

    const comando = `anuncio ${mensagem}`;

    const pool = await getPool();
    await pool
      .request()
      .input("comando", comando.slice(0, 500))
      .query("INSERT INTO server_commands (comando) VALUES (@comando)");

    return NextResponse.json({ success: true, message: "Anuncio enviado" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
