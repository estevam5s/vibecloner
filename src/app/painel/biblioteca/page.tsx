import { Biblioteca } from "@/components/painel/telas"; import { rpc } from "@/lib/db"; import { dentro } from "@/lib/guarda";
export const metadata = { title: "Biblioteca" };
export default async function P() { const e = await dentro(); return <Biblioteca l={await rpc("biblioteca", { eu: e.id })} />; }
