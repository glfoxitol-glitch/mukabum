import { NextResponse } from "next/server";
import os from "os";
import { execSync } from "child_process";
import { getPool } from "@/lib/db";

function getProcessosOnline(): number | null {
  try {
    const output = execSync("ps -e --no-headers | wc -l").toString().trim();
    return parseInt(output, 10);
  } catch {
    return null;
  }
}

export async function GET() {
  const sistema = {
    versaoServidor: `${os.type()} ${os.release()}`,
    uptimeSegundos: Math.floor(os.uptime()),
    processosOnline: getProcessosOnline(),
    memoriaLivreMB: Math.round(os.freemem() / 1024 / 1024),
    memoriaTotalMB: Math.round(os.totalmem() / 1024 / 1024),
  };

  try {
    const pool = await getPool();

    const accountsResult = await pool.request().query("SELECT COUNT(*) as total FROM MEMB_INFO");
    const charactersResult = await pool.request().query("SELECT COUNT(*) as total FROM Character");
    const onlineResult = await pool.request().query("SELECT COUNT(*) as total FROM MEMB_STAT WHERE ConnectStat = 1");

    return NextResponse.json({
      online: true,
      contas: accountsResult.recordset[0]?.total || 0,
      personagens: charactersResult.recordset[0]?.total || 0,
      jogadoresOnline: onlineResult.recordset[0]?.total || 0,
      ...sistema,
    });
  } catch (err: any) {
    return NextResponse.json({ online: false, error: err.message, ...sistema }, { status: 200 });
  }
}
