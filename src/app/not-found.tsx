import Link from "next/link"; import { Logo } from "@/components/pecas"; import "./site.css";
export const metadata = { title: "Página não encontrada" };
export default function N() { return <main className="st nf"><Link href="/" className="marca"><Logo />VibeCloner</Link><h1>404: nada para copiar aqui</h1><p className="xl">Este endereço não existe no VibeCloner.</p><p style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}><Link className="bt" href="/">Voltar ao início</Link><Link className="bt vz" href="/exemplo">Ver um exemplo</Link></p></main>; }
