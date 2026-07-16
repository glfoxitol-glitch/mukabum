import { NextRequest, NextResponse } from "next/server";
import { validateLicense } from "@/lib/license";

export async function POST(request: NextRequest) {
  try {
    const { domain } = await request.json();
    if (!domain || typeof domain !== "string") {
      return NextResponse.json({ error: "Informe o campo 'domain'" }, { status: 400 });
    }
    const result = await validateLicense(domain);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
