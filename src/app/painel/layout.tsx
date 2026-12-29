import type { ReactNode } from "react"; import { Casca } from "@/components/painel/casca"; import { ler, rpc } from "@/lib/db"; import { dentro } from "@/lib/guarda"; import type { Painel } from "@/lib/tipos";
import "./bento.css"; import "./painel.css";
export const dynamic = "force-dynamic"; export const metadata = { title: { default: "Painel", template: "%s | Painel VibeCloner" }, robots: { index: false } };
const TEMA = `try{document.documentElement.dataset.theme=localStorage.getItem("theme")||"dark"}catch(e){document.documentElement.dataset.theme="dark"}`;
export default async function L({ children }: { children: ReactNode }) { const e = await dentro(), [p, m] = await Promise.all([rpc<Painel>("painel", { eu: e.id }), e.admin ? ler("mensagens", { lida: false }, "id") : []]); return <><script dangerouslySetInnerHTML={{ __html: TEMA }} /><Casca eu={e} usadas={p.usadas} total={p.total} andando={!!p.andando} mensagens={m.length}>{children}</Casca></>; }
