import { Bloqueios } from "@/components/painel/admin"; import { ler } from "@/lib/db"; import { chefe } from "@/lib/guarda";
export const metadata = { title: "Domínios bloqueados" };
export default async function P() { await chefe(); return <Bloqueios l={(await ler("bloqueios", {})).sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))} />; }
