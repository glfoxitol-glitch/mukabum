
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
    const result = await pool.request().query("SELECT config_key, config_value FROM site_config");
    const config: Record<string, string> = {};
    result.recordset.forEach((row: any) => {
      config[row.config_key] = row.config_value;
    });
    return NextResponse.json(config);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { updates } = await request.json();
    if (!updates || typeof updates !== "object") {
      return NextResponse.json({ error: "Formato inválido. Envie {updates: {chave: valor}}" }, { status: 400 });
    }
    const pool = await getPool();
    for (const [key, value] of Object.entries(updates)) {
      await pool
        .request()
        .input("key", key)
        .input("value", String(value || ""))
        .query(`IF EXISTS (SELECT 1 FROM site_config WHERE config_key = @key)
          UPDATE site_config SET config_value = @value WHERE config_key = @key
          ELSE INSERT INTO site_config (config_key, config_value) VALUES (@key, @value)`);
    }
    return NextResponse.json({ message: "Configurações salvas" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
