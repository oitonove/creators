import { NextRequest, NextResponse } from "next/server";

const CRM_API_BASE_URL = process.env.CRM_API_BASE_URL || "https://crm.oitonove.com.br";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  try {
    const res = await fetch(`${CRM_API_BASE_URL}/api/creators/onboarding/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const json = await res.json();
    const responseBody = json && typeof json === "object" ? json : {};
    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        error: responseBody.error === "invalid_or_expired_token" ? responseBody.error : "onboarding_failed",
      }, { status: res.status });
    }
    if (responseBody.ok !== true) throw new Error("unexpected_response");
    return NextResponse.json({ ok: true, warning: typeof responseBody.warning === "string" ? responseBody.warning : undefined });
  } catch {
    return NextResponse.json({ ok: false, error: "upstream_unavailable" }, { status: 502 });
  }
}
