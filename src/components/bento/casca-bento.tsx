"use client";

import * as React from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, X, type LucideIcon } from "lucide-react";

export type Item = { href: string; nome: string; icone: LucideIcon; conta?: number; busca?: string };
export type Grupo = { nome: string; itens: Item[] };
type Uso = { rotulo: string; valor: string; pct: number };

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CascaBento({ chave, raiz, grupos, rodape = [], marca, simbolo, nome, papel, uso, sair, tema = "data-theme", className = "", children }: {
  chave: string; raiz: string; grupos: Grupo[]; rodape?: Item[]; marca: React.ReactNode; simbolo: React.ReactNode; nome: string; papel: string; uso?: Uso; sair: () => void; tema?: "data-theme" | "class"; className?: string; children: React.ReactNode;
}) {
  const rota = usePathname() || "", router = useRouter();
  const [aberta, setAberta] = React.useState(false);
  const [recolhida, setRecolhida] = React.useState(false);
  const [claro, setClaro] = React.useState(false);
  const [paleta, setPaleta] = React.useState(false);
  const [busca, setBusca] = React.useState("");
  const [marcado, setMarcado] = React.useState(0);
  const todos = React.useMemo(() => [...grupos.flatMap((g) => g.itens), ...rodape], [grupos, rodape]);
  // vale o endereço mais longo que combina, para /painel/a não acender /painel
  const atual = todos.filter((i) => rota === i.href || (i.href !== raiz && rota.startsWith(`${i.href}/`))).sort((a, b) => b.href.length - a.href.length)[0];
  const achados = todos.filter((i) => semAcento(`${i.nome} ${i.busca ?? ""}`).includes(semAcento(busca.trim())));

  React.useEffect(() => {
    try { setRecolhida(localStorage.getItem(`${chave}-menu`) === "1"); } catch { /* sem armazenamento */ }
    const h = document.documentElement;
    setClaro(tema === "class" ? !h.classList.contains("dark") : h.dataset.theme !== "dark");
  }, [chave, tema]);
  React.useEffect(() => {
    setAberta(false); setPaleta(false); setBusca("");
    // menu comprido: a tela aberta sempre aparece
    const item = document.querySelector<HTMLElement>('.b-item[aria-current="page"]'), rolo = item?.closest("nav");
    if (item && rolo) rolo.scrollTop = item.offsetTop - rolo.clientHeight / 2;
  }, [rota]);
  React.useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaleta((p) => !p); }
      if (e.key === "Escape") { setPaleta(false); setAberta(false); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const recolher = () => setRecolhida((r) => { try { localStorage.setItem(`${chave}-menu`, r ? "0" : "1"); } catch { /* idem */ } return !r; });
  const trocar = () => {
    const h = document.documentElement, novo = claro ? "dark" : "light";
    if (tema === "class") h.classList.toggle("dark", novo === "dark"); else h.dataset.theme = novo;
    try { localStorage.setItem("theme", novo); } catch { /* idem */ }
    setClaro(!claro);
  };
  const linha = (i: Item) => (
    <Link key={i.href} href={i.href} className="b-item" title={i.nome} aria-current={atual?.href === i.href ? "page" : undefined}>
      <i.icone strokeWidth={1.75} /><span>{i.nome}</span>{!!i.conta && <em>{i.conta > 99 ? "99+" : i.conta}</em>}
    </Link>
  );

  return (
    <div className={`b-raiz b-casca ${recolhida ? "b-recolhida" : ""} ${aberta ? "b-aberta" : ""} ${claro ? "b-claro" : ""} ${className}`}>
      <a href="#conteudo" className="so">Ir para o conteúdo</a>
      {aberta && <button type="button" className="b-veu" aria-label="Fechar menu" onClick={() => setAberta(false)} />}
      <aside className="b-lado"><div className="b-lado-caixa">
        <div className="b-lado-topo">
          <Link href={raiz} className="b-some" aria-label="Visão geral">{marca}</Link>
          <button type="button" className="b-bt b-so-desktop" onClick={recolher} aria-label={recolhida ? "Expandir menu" : "Recolher menu"}>{recolhida ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
          <button type="button" className="b-bt b-so-mobile" onClick={() => setAberta(false)} aria-label="Fechar menu"><X size={18} /></button>
        </div>
        <nav aria-label="Menu do painel">{grupos.map((g) => <div key={g.nome}><p>{g.nome}</p>{g.itens.map(linha)}</div>)}</nav>
        <div className="b-lado-pe">
          {uso && <div className="b-uso b-some"><p><span>{uso.rotulo}</span><span className="b-pp">{uso.valor}</span></p><div className="b-trilho"><span style={{ width: `${Math.min(100, uso.pct)}%` }} /></div></div>}
          {rodape.map(linha)}
          <button type="button" className="b-item" onClick={sair} title="Sair"><LogOut strokeWidth={1.75} /><span>Sair</span></button>
          {recolhida && <div className="b-so-desktop" style={{ display: "grid", placeItems: "center", paddingTop: 12 }}>{simbolo}</div>}
        </div>
      </div></aside>
      <div className="b-corpo">
        <header className="b-barra">
          <button type="button" className="b-bt b-so-mobile" onClick={() => setAberta(true)} aria-label="Abrir menu"><Menu size={20} /></button>
          <strong className="b-corta">{atual?.nome ?? "Painel"}</strong>
          <button type="button" className="b-busca" onClick={() => setPaleta(true)} aria-label="Buscar no painel"><Search size={16} /><span>Buscar</span><kbd>Ctrl K</kbd></button>
          <button type="button" className="b-bt" onClick={trocar} aria-label={claro ? "Usar tema escuro" : "Usar tema claro"}>{claro ? <Moon size={18} /> : <Sun size={18} />}</button>
          <div className="b-conta"><div style={{ textAlign: "right" }}><p className="b-corta" style={{ margin: 0 }}>{nome}</p><p className="b-suave b-p" style={{ margin: 0 }}>{papel}</p></div><i>{nome.slice(0, 2)}</i></div>
        </header>
        <main id="conteudo" key={rota} className="b-conteudo">{children}</main>
      </div>
      {paleta && (
        <div className="b-paleta" role="dialog" aria-modal="true" aria-label="Buscar no painel" onClick={(e) => e.target === e.currentTarget && setPaleta(false)}><div>
          <input autoFocus placeholder="Ir para..." aria-label="Buscar tela" value={busca} onChange={(e) => { setBusca(e.target.value); setMarcado(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setMarcado((m) => Math.min(achados.length - 1, m + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setMarcado((m) => Math.max(0, m - 1)); }
              if (e.key === "Enter" && achados[marcado]) { e.preventDefault(); setPaleta(false); router.push(achados[marcado].href); }
            }} />
          <ul>{achados.map((i, k) => <li key={i.href}><Link href={i.href} className="b-item" style={k === marcado ? { background: "var(--b-alto)" } : undefined}><i.icone strokeWidth={1.75} /><span>{i.nome}</span></Link></li>)}{!achados.length && <li className="b-vazio">Nenhuma tela com esse nome.</li>}</ul>
        </div></div>
      )}
    </div>
  );
}
