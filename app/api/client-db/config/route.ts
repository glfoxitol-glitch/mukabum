import { NextRequest, NextResponse } from "next/server";
import { getClientDbConfig, saveClientDbConfig, testConnection } from "@/lib/db-manager";

const CLIENT_ID = "default";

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
    const config = await getClientDbConfig(CLIENT_ID);
    return NextResponse.json(config || { configurado: false });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!getUser(request)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  try {
    const body = await request.json();
    const { ip, porta, usuario, senha, banco, testOnly } = body;

    if (!ip || !porta || !usuario || !senha || !banco) {
      return NextResponse.json({ error: "Preencha IP, porta, usuário, senha e banco" }, { status: 400 });
    }

    const input = { ip, porta: Number(porta), usuario, senha, banco };
    const result = await testConnection(input);
    if (!result.ok) {
      return NextResponse.json({ error: "Não foi possível conectar: " + result.error }, { status: 400 });
    }

    if (testOnly) {
      return NextResponse.json({ message: "Conexão bem-sucedida!" });
    }

    await saveClientDbConfig(CLIENT_ID, input);
    return NextResponse.json({ message: "Configuração salva e conexão atualizada!" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
