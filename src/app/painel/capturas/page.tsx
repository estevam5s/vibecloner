import { Lista } from "@/components/painel/telas"; import { ler, rpc } from "@/lib/db"; import { dentro } from "@/lib/guarda"; import type { Item } from "@/lib/tipos";
export const metadata = { title: "Capturas" };
export default async function P() { const e = await dentro(), [l, p] = await Promise.all([rpc<Item[]>("lista", { eu: e.id }), ler("pastas", { usuario_id: e.id }, "id,nome")]); return <Lista l={l} pastas={p.sort((a, b) => a.nome.localeCompare(b.nome))} />; }
