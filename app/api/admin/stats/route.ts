
import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";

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
    const pool = await getPool();

    const accountsResult = await pool.request().query("SELECT COUNT(*) as total FROM MEMB_INFO");
    const onlineResult = await pool.request().query("SELECT COUNT(*) as total FROM MEMB_STAT WHERE ConnectStat = 1");
    const newsResult = await pool.request().query("SELECT COUNT(*) as total FROM mw_posts WHERE active = 1");
    const eventsResult = await pool.request().query("SELECT COUNT(*) as total FROM mw_events");

    return NextResponse.json({
      totalAccounts: accountsResult.recordset[0]?.total || 0,
      online: onlineResult.recordset[0]?.total || 0,
      totalNews: newsResult.recordset[0]?.total || 0,
      totalEvents: eventsResult.recordset[0]?.total || 0,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
