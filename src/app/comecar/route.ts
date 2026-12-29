import { NextResponse, type NextRequest } from "next/server"; import { eu } from "@/lib/sessao";
export const dynamic = "force-dynamic";
/** O campo da página inicial chega aqui: com conta vai para a captura, sem conta passa pelo cadastro. */
export async function GET(q: NextRequest) { const u = (q.nextUrl.searchParams.get("url") ?? "").trim().slice(0, 2000), on = await eu().catch(() => null), d = (on ? "/painel/nova" : "/cadastro") + (u ? "?url=" + encodeURIComponent(u) : ""); return new NextResponse(null, { status: 303, headers: { location: d, "cache-control": "no-store" } }); }
