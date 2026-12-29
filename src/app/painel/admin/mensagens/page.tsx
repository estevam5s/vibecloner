import { Mensagens } from "@/components/painel/admin"; import { ler } from "@/lib/db"; import { chefe } from "@/lib/guarda";
export const metadata = { title: "Mensagens" };
export default async function P() { await chefe(); return <Mensagens l={(await ler("mensagens", {})).sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))} />; }
