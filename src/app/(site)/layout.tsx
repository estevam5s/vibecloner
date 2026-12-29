import ChatSistema from "@/components/chat-sistema";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/pecas";
import { Efeitos, Topo } from "@/components/site";
import { LEGAL } from "@/lib/legal";
import { NOME } from "@/lib/site";
import "../site.css";
const Lista = ({ t, l }: { t: string; l: [string, string][] }) => <div><h3>{t}</h3><ul>{l.map(([h, n]) => <li key={h}><Link href={h}>{n}</Link></li>)}</ul></div>;
export default function Casca({ children }: { children: ReactNode }) {
  return <div className="st"><noscript><style>{"[data-rv]{opacity:1!important;transform:none!important}"}</style></noscript><a href="#conteudo" className="sr">Ir para o conteúdo</a><Efeitos /><ChatSistema /><Topo /><main id="conteudo">{children}</main>
    <footer className="rp"><div className="cx"><div className="ct"><div><Link href="/" className="marca"><Logo />{NOME}</Link><p style={{ marginTop: 14, maxWidth: "34ch" }}>Cole a URL, receba o site medido e um prompt para reconstruir.</p><small>Por Estevam Souza.</small></div>
      <Lista t="Produto" l={[["/como-funciona", "Como funciona"], ["/pacote", "O pacote"], ["/exemplo", "Exemplo real"], ["/extensao", "Extensão do Chrome"], ["/api-docs", "API"]]} /><Lista t="Saber mais" l={[["/sobre", "Sobre"], ["/perguntas", "Perguntas"], ["/contato", "Contato"], ["/entrar", "Entrar"], ["/cadastro", "Criar conta"]]} /><Lista t="Documentos" l={LEGAL.map((x) => ["/legal/" + x.id, x.titulo])} /></div></div><div className="fila" aria-hidden /></footer></div>;
}
