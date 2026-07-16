import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

const TIPOS_VALIDOS = [
  "all",
  "item",
  "common",
  "skill",
  "monster",
  "character",
  "event",
  "custom",
  "shop",
  "cashshop",
  "chaosmix",
  "command",
  "move",
  "quest",
  "bots",
  "hack",
  "util",
  "eventitembag",
];

export async function POST(request: NextRequest) {
  try {
    const { tipo } = await request.json();

    if (!tipo || typeof tipo !== "string" || !TIPOS_VALIDOS.includes(tipo)) {
      return NextResponse.json(
        { error: `Tipo inválido. Use um dos seguintes: ${TIPOS_VALIDOS.join(", ")}` },
        { status: 400 }
      );
    }

    const comando = `reload ${tipo}`;

    const pool = await getPool();
    const result = await pool
      .request()
      .input("comando", comando)
      .query("INSERT INTO server_commands (comando) OUTPUT INSERTED.id VALUES (@comando)");

    const comandoId = result.recordset[0]?.id;

    return NextResponse.json({
      success: true,
      message: "Reload enviado para execucao",
      comandoId,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
