import { Recusa, uma } from "@/lib/captura"; import { erro, UU } from "@/lib/chaveapi"; import { entrega } from "@/lib/entrega"; import { eu } from "@/lib/sessao";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ id: string; nome: string }> }) { try { const e = await eu(); if (!e) throw new Recusa("Entre na sua conta.", 401); const { id, nome } = await params, c = UU.test(id) ? await uma(id, e.id) : null; if (!c) throw new Recusa("Captura não encontrada.", 404); return await entrega(c, nome); } catch (x) { return erro(x); } }
