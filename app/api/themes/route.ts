import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { THEME_PRESETS, getPreset } from "@/app/themes/presets";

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

export async function GET() {
  return NextResponse.json({ themes: THEME_PRESETS });
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const { themeId } = await request.json();
    const preset = getPreset(themeId);

    const updates: Record<string, string> = {
      tema_ativo: preset.id,
      cor_fundo: preset.colors.void,
      cor_iron: preset.colors.iron,
      cor_destaque: preset.colors.ember,
      cor_crimson: preset.colors.crimson,
      cor_logo: preset.colors.gold,
      cor_arcane: preset.colors.arcane,
      cor_texto: preset.colors.bone,
    };

    const pool = await getPool();
    for (const [key, value] of Object.entries(updates)) {
      await pool
        .request()
        .input("key", key)
        .input("value", value)
        .query(`IF EXISTS (SELECT 1 FROM site_config WHERE config_key = @key)
          UPDATE site_config SET config_value = @value WHERE config_key = @key
          ELSE INSERT INTO site_config (config_key, config_value, config_group) VALUES (@key, @value, 'tema')`);
    }

    return NextResponse.json({ message: "Tema aplicado", theme: preset });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
