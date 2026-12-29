import type { NextRequest } from "next/server"; import { Recusa, uma } from "@/lib/captura"; import { erro, porChave, UU } from "@/lib/chaveapi"; import { entrega } from "@/lib/entrega";
export const dynamic = "force-dynamic";
export async function GET(q: NextRequest, { params }: { params: Promise<{ id: string; arq: string }> }) { try { const u = await porChave(q), { id, arq } = await params, c = UU.test(id) ? await uma(id, u.id) : null; if (!c) throw new Recusa("Captura não encontrada.", 404); return await entrega(c, arq); } catch (x) { return erro(x); } }
