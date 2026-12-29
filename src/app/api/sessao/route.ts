import { NextResponse } from "next/server"; import { eu, hashAtual } from "@/lib/sessao";
export const dynamic = "force-dynamic";
/** O site público pergunta só se há sessão, para trocar "Entrar" por "Painel". Não devolve dado da pessoa. */
export async function GET() { const on = (await hashAtual()) ? !!(await eu().catch(() => null)) : false; return NextResponse.json({ on }, { headers: { "Cache-Control": "no-store" } }); }
