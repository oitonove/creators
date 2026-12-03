// /logout - limpa o cookie de sessão e volta pro login.
// POST-only: GET tem efeito colateral (derruba sessão) e é alvo de
// prefetch/crawler/CSRF via link - evitado de propósito.
import { NextRequest, NextResponse } from "next/server";
import { revokeSessionToken } from "@/lib/crm";
import { clearSessionToken } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  let destination = "/login";
  try {
    await revokeSessionToken();
  } catch {
    destination = "/login?erro=logout_local";
  }
  await clearSessionToken();
  return NextResponse.redirect(new URL(destination, req.nextUrl.origin), { status: 303 });
}
