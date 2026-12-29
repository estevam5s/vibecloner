import { hashAtual } from "@/lib/sessao"; import { Conta } from "@/components/painel/telas"; import { ler } from "@/lib/db"; import { dentro } from "@/lib/guarda";
export const metadata = { title: "Conta" };
export default async function P() { const e = await dentro(), h = await hashAtual(), s = await ler("sessoes", { usuario_id: e.id }); return <Conta eu={e} sessoes={s.map((x) => ({ id: x.hash.slice(0, 16), aparelho: x.aparelho ?? "", criado_em: x.criado_em, esta: x.hash === h })).sort((a, b) => Number(b.esta) - Number(a.esta))} />; }
