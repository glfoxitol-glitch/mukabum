import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { comando: comandoBruto } = await request.json();

    if (!comandoBruto || typeof comandoBruto !== "string") {
      return NextResponse.json({ error: "Comando obrigatório" }, { status: 400 });
    }

    let comando = comandoBruto.trim();
    if (comando.startsWith("/")) {
      comando = comando.slice(1).trim();
    }

    if (!/^make\s+\S+/i.test(comando)) {
      return NextResponse.json(
        {
          error:
            "Comando inválido. Use o formato: make section type level skill luck option exc set socket",
        },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("comando", comando.slice(0, 500))
      .query("INSERT INTO server_commands (comando) OUTPUT INSERTED.id VALUES (@comando)");

    const comandoId = result.recordset[0]?.id;

    return NextResponse.json({
      success: true,
      message: "Comando make enviado",
      comandoId,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
