import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { tipo, player, motivo } = await request.json();

    if (tipo !== "kick" && tipo !== "ban") {
      return NextResponse.json({ error: "Tipo inválido. Use 'kick' ou 'ban'" }, { status: 400 });
    }

    if (!player || typeof player !== "string") {
      return NextResponse.json({ error: "Player obrigatório" }, { status: 400 });
    }

    const comando =
      tipo === "kick"
        ? `kick ${player}`
        : `ban ${player}${motivo && typeof motivo === "string" ? " " + motivo : ""}`;

    const pool = await getPool();
    await pool
      .request()
      .input("comando", comando.slice(0, 500))
      .query("INSERT INTO server_commands (comando) VALUES (@comando)");

    return NextResponse.json({ success: true, message: "Comando enviado" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
