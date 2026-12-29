import { Chaves } from "@/components/painel/telas"; import { ler } from "@/lib/db"; import { dentro } from "@/lib/guarda"; import { SITE } from "@/lib/site";
export const metadata = { title: "Chaves de API" };
export default async function P() { const e = await dentro(); return <Chaves site={SITE} l={await ler("chaves", { usuario_id: e.id }, "id,nome,fim,criado_em,usado_em")} />; }
