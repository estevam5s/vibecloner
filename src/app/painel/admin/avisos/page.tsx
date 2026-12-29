import { Avisos } from "@/components/painel/admin"; import { ler } from "@/lib/db"; import { chefe } from "@/lib/guarda";
export const metadata = { title: "Avisos" };
export default async function P() { await chefe(); return <Avisos l={(await ler("avisos", {})).sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))} />; }
