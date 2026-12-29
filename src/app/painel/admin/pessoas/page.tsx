import { Pessoas, type Pessoa } from "@/components/painel/admin"; import { rpc } from "@/lib/db"; import { chefe } from "@/lib/guarda";
export const metadata = { title: "Pessoas" };
export default async function P({ searchParams }: { searchParams: Promise<{ busca?: string }> }) { const { busca } = await searchParams, e = await chefe(), b = typeof busca === "string" ? busca.replace(/[%_\\]/g, "").slice(0, 60) : ""; return <Pessoas key={b} eu={e.id} busca={b} l={await rpc<Pessoa[]>("pessoas", { p_busca: b || null })} />; }
