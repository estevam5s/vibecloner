"use client";
import { ArrowRight, ArrowUp, LogIn, Mail, Menu, Plus, Minus, X, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MENU, NOME } from "@/lib/site";
import { Logo } from "./pecas";
/** Pergunta uma vez se há sessão; só pergunta de novo depois de entrar ou sair. */
function useSessao() { const [on, set] = useState(false); useEffect(() => { let vivo = true; fetch("/api/sessao").then((r) => r.json()).then((j) => vivo && set(!!j.on)).catch(() => {}); return () => { vivo = false; }; }, []); return on; }
export function Topo() {
  const on = useSessao(), rota = usePathname(), [fx, setFx] = useState(false), [ab, setAb] = useState(false), cx = useRef<HTMLElement>(null), abre = useRef<HTMLButtonElement>(null);
  useEffect(() => { const h = () => { const el = cx.current; if (!el) return; const passa = scrollY > 220; if (passa && !el.classList.contains("fx")) el.style.setProperty("--alt", el.offsetHeight + "px"); setFx(passa); }; h(); addEventListener("scroll", h, { passive: true }); return () => removeEventListener("scroll", h); }, []);
  useEffect(() => setAb(false), [rota]);
  useEffect(() => { if (!ab) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setAb(false); abre.current?.focus(); } }; document.body.style.overflow = "hidden"; addEventListener("keydown", k); return () => { document.body.style.overflow = ""; removeEventListener("keydown", k); }; }, [ab]);
  const marca = <Link href="/" className="marca"><Logo />{NOME}</Link>, botao = <Link href={on ? "/painel" : "/cadastro"} className="sg"><span>{on ? "Meu painel" : "Criar conta"}</span><i><ArrowRight size={20} /></i></Link>;
  return <header ref={cx} className={"tp" + (fx ? " fx" : "")}>
    <div className="tp-ar"><div><span>Gratuito: <b>8 capturas por dia</b> em cada conta</span></div><div><Link href="/perguntas">Dúvidas</Link><Link href="/contato"><Mail size={18} />Fale com a equipe</Link></div></div>
    <div className="tp-in">{marca}<nav aria-label="Principal">{MENU.map(([h, t]) => <Link key={h} href={h} aria-current={rota.startsWith(h) ? "page" : undefined}>{t}</Link>)}</nav>
      <div className="tp-dir">{!on && <Link href="/entrar" className="lg"><LogIn size={20} />Entrar</Link>}{botao}<button ref={abre} className="tp-mn" onClick={() => setAb(true)} aria-label="Abrir menu" aria-expanded={ab}><Menu /></button></div></div>
    {ab && <div className="gv" role="dialog" aria-modal="true" aria-label="Menu"><div>{marca}<button autoFocus className="tp-mn" onClick={() => setAb(false)} aria-label="Fechar menu"><X /></button></div>{[...MENU, ["/sobre", "Sobre"], ["/perguntas", "Dúvidas"], ["/contato", "Contato"], ...(on ? [] : [["/entrar", "Entrar"]])].map(([h, t]) => <Link key={h} href={h} onClick={() => setAb(false)}>{t}</Link>)}{botao}</div>}
  </header>;
}
/** Revela blocos ao entrar na tela, mostra o avanço da leitura e o botão de voltar ao topo. */
export function Efeitos() {
  const rota = usePathname(), barra = useRef<HTMLDivElement>(null), [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute("data-rv", "1"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); const acha = () => document.querySelectorAll("[data-rv]:not([data-rv=\"1\"])").forEach((e) => io.observe(e)); acha(); const mo = new MutationObserver(acha); mo.observe(document.body, { childList: true, subtree: true }); return () => { io.disconnect(); mo.disconnect(); }; }, [rota]);
  useEffect(() => { let f = 0; const h = () => { cancelAnimationFrame(f); f = requestAnimationFrame(() => { const m = document.documentElement.scrollHeight - innerHeight; barra.current?.style.setProperty("--s", String(m > 0 ? scrollY / m : 0)); setOn(scrollY > 900); }); }; h(); addEventListener("scroll", h, { passive: true }); return () => { cancelAnimationFrame(f); removeEventListener("scroll", h); }; }, [rota]);
  return <><div ref={barra} className="barra" aria-hidden /><button className={"ir" + (on ? " on" : "")} tabIndex={on ? 0 : -1} aria-label="Voltar ao topo" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}><ArrowUp /></button></>;
}
export function Sanfona({ itens, so, inicial = 0 }: { itens: { t: string; c: ReactNode }[]; so?: boolean; inicial?: number }) {
  const [a, set] = useState(inicial), id = useId();
  return <div className={"sf" + (so ? " so-t" : "")}>{itens.map((x, i) => <section key={x.t}><h3><button aria-expanded={a === i} aria-controls={id + i} onClick={() => set(a === i ? -1 : i)}>{x.t}<i>{a === i ? <Minus /> : <Plus />}</i></button></h3><div id={id + i} className={"cp" + (a === i ? " on" : "")}><div><div className="dn">{x.c}</div></div></div></section>)}</div>;
}
export function Carrossel({ itens }: { itens: { ini: string; nome: string; sub: string; texto: string; pe: ReactNode }[] }) {
  const [a, set] = useState(1), ul = useRef<HTMLUListElement>(null), pronto = useRef(false);
  const vai = (i: number, suave = true) => { const u = ul.current, l = u?.children[i] as HTMLElement | undefined; if (u && l) u.scrollTo({ left: l.offsetLeft - u.offsetLeft - (u.clientWidth - l.offsetWidth) / 2, behavior: suave ? "smooth" : "instant" }); };
  useEffect(() => { vai(1, false); pronto.current = true; }, []);
  const rola = () => { const u = ul.current; if (!u || !pronto.current) return; const m = u.getBoundingClientRect(), c = m.left + m.width / 2; let b = 0, d = 1e9; [...u.children].forEach((l, i) => { const r = l.getBoundingClientRect(), k = Math.abs(r.left + r.width / 2 - c); if (k < d) { d = k; b = i; } }); set(b); };
  return <div className="cr"><ul ref={ul} onScroll={rola} tabIndex={0} aria-label="Usos, role para os lados">{itens.map((x, i) => <li key={x.nome} className={i === a ? "on" : ""}><div className="q"><i aria-hidden>{x.ini}</i><span><b>{x.nome}</b>{x.sub}</span></div><p>{x.texto}</p><footer>{x.pe}</footer></li>)}</ul>
    <div className="pg"><button onClick={() => vai(Math.max(0, a - 1))} disabled={a === 0} aria-label="Anterior"><ArrowLeft size={20} /></button><button onClick={() => vai(Math.min(itens.length - 1, a + 1))} disabled={a === itens.length - 1} aria-label="Próximo"><ArrowRight size={20} /></button></div></div>;
}
