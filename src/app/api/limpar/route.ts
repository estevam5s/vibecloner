import { timingSafeEqual } from "node:crypto"; import { limpa } from "@/lib/arquivos"; import { erro, J } from "@/lib/chaveapi"; import { Recusa } from "@/lib/captura"; import { resumo } from "@/lib/sessao";
export const dynamic = "force-dynamic", maxDuration = 120;
/** Limpeza a pedido. A de rotina está em instrumentation.ts. */
export async function GET(q: Request) { try { const s = process.env.CRON_SECRET; if (!s || !timingSafeEqual(Buffer.from(resumo("Bearer " + s)), Buffer.from(resumo(q.headers.get("authorization") ?? "")))) throw new Recusa("Não autorizado.", 401); return J({ apagados: await limpa() }); } catch (x) { return erro(x); } }
