import { redirect } from "next/navigation"; import { Porta } from "@/components/porta"; import { eu } from "@/lib/sessao"; import { meta } from "@/lib/site";
export const metadata = meta("Criar conta", "Conta gratuita para capturar páginas e guardar os pacotes.", "/cadastro"); export const dynamic = "force-dynamic";
export default async function P() { if (await eu().catch(() => null)) redirect("/painel"); return <Porta modo="cadastro" />; }
