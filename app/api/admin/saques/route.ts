import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

function getToken(request: NextRequest): string | null {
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
  const user = getToken(request);
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const rows = await query<any>(
      `SELECT id, account, amount, fee, net_amount, pix_key, pix_key_type, status, mp_payment_id, created_at, paid_at
       FROM mw_saques ORDER BY created_at DESC`
    );
    return NextResponse.json(rows);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
