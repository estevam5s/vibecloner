import Link from "next/link"; import { Cabeca } from "@/components/pecas"; import { LEGAL } from "@/lib/legal"; import { meta } from "@/lib/site";
export const metadata = meta("Documentos", "Termos, privacidade, cookies e os outros documentos do VibeCloner, em linguagem simples.", "/legal");
export default function P() { return <><Cabeca titulo="Documentos, sem juridiquês" /><section className="pt"><div className="cx gl">{LEGAL.map((l) => <Link key={l.id} href={"/legal/" + l.id}><h3>{l.titulo}</h3><p>{l.resumo}</p></Link>)}</div></section></>; }
