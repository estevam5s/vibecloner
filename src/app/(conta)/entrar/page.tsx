import { redirect } from "next/navigation"; import { Porta } from "@/components/porta"; import { eu } from "@/lib/sessao"; import { meta } from "@/lib/site";
export const metadata = meta("Entrar", "Entre no VibeCloner e abra as suas capturas.", "/entrar"); export const dynamic = "force-dynamic";
export default async function P() { if (await eu().catch(() => null)) redirect("/painel"); return <Porta modo="entrar" />; }
