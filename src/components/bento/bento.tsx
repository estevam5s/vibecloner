"use client";

import * as React from "react";

import Link from "next/link";

/* Peças do painel em blocos. Todo número vem de fora: nada aqui é de exemplo. */

type Forma = { casas?: number; moeda?: boolean; antes?: string; depois?: string };
export function escreve(v: number, f: Forma = {}) {
  const n = new Intl.NumberFormat("pt-BR", { ...(f.moeda ? { style: "currency", currency: "BRL" } : {}), minimumFractionDigits: f.casas ?? 0, maximumFractionDigits: f.casas ?? 0 }).format(v);
  return `${f.antes ?? ""}${n}${f.depois ?? ""}`;
}
const cx = (...p: (string | false | undefined)[]) => p.filter(Boolean).join(" ");

export function useCalmo() {
  const [r, setR] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const u = () => setR(mq.matches);
    u(); mq.addEventListener("change", u);
    return () => mq.removeEventListener("change", u);
  }, []);
  return r;
}
function useMontado() {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, []);
  return on;
}
/** Conta do zero até o valor. O servidor já entrega o número final, para quem está sem JavaScript. */
export function Conta({ valor, ...f }: { valor: number } & Forma) {
  const calmo = useCalmo();
  const [v, setV] = React.useState(valor);
  React.useEffect(() => {
    if (calmo) { setV(valor); return; }
    let raf = 0; const t0 = performance.now();
    const passo = (t: number) => { const p = Math.min(1, (t - t0) / 1100); setV(p === 1 ? valor : valor * (1 - Math.pow(1 - p, 4))); if (p < 1) raf = requestAnimationFrame(passo); };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor, calmo]);
  return <>{escreve(v, f)}</>;
}

export function Grade({ children, className }: { children: React.ReactNode; className?: string }) { return <div className={cx("b-grade", className)}>{children}</div>; }

export function Quadro({ titulo, acao, className, solido, children, id }: { titulo?: React.ReactNode; acao?: React.ReactNode; className?: string; solido?: boolean; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={cx("b-quadro", solido && "b-solido", className)}>
      {(titulo || acao) && <header>{titulo && <h2>{titulo}</h2>}{acao}</header>}
      {children}
    </section>
  );
}
export function Selo({ children, tom = "a" }: { children: React.ReactNode; tom?: "a" | "b" | "bom" | "mau" | "neutro" }) {
  return <span className="b-selo" style={{ "--c": tom === "neutro" ? "var(--b-suave)" : `var(--b-${tom})` } as React.CSSProperties}>{children}</span>;
}
export function Pilulas({ valor, opcoes, mudar, rotulo }: { valor: number; opcoes: string[]; mudar: (i: number) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="b-pilulas">
      {opcoes.map((o, i) => <button key={o} type="button" role="radio" aria-checked={i === valor} onClick={() => mudar(i)}>{o}</button>)}
    </div>
  );
}

export type Dia = { rotulo: string; valor: number };

export function Heroi({ saudacao, nome, texto, rotulo, valor, apoio, dias, legenda, className = "b-l2", unidade = "", ...f }: { saudacao: string; nome: string; texto: string; rotulo: string; valor: number; apoio?: string; dias: Dia[]; legenda: string; className?: string; unidade?: string } & Forma) {
  const montado = useMontado();
  const [em, setEm] = React.useState<number | null>(null);
  const teto = Math.max(...dias.map((d) => d.valor), 1);
  return (
    <Quadro className={className}>
      <div className="b-heroi">
        <div style={{ minWidth: 0 }}><h1>{saudacao} <span>{nome}</span></h1><p className="b-suave" style={{ marginTop: 6, fontSize: 14 }}>{texto}</p></div>
        <div style={{ textAlign: "right" }}>
          <p className="b-suave b-p">{rotulo}</p>
          <p className="b-num b-grande"><Conta valor={valor} {...f} /></p>
          {apoio && <p className="b-pp b-suave" style={{ marginTop: 6 }}>{apoio}</p>}
        </div>
      </div>
      <div className="b-tiras" onPointerLeave={() => setEm(null)}>
        {dias.map((d, i) => (
          <button key={i} type="button" className={d.valor ? undefined : "b-zero"} aria-label={`${d.rotulo}: ${escreve(d.valor, f)} ${unidade}`} onPointerEnter={() => setEm(i)} onFocus={() => setEm(i)} onBlur={() => setEm(null)}
            style={{ height: montado ? `${d.valor ? 14 + (d.valor / teto) * 86 : 8}%` : "4%", opacity: em === null ? (d.valor ? 0.4 + (d.valor / teto) * 0.6 : 1) : em === i ? 1 : 0.3, transitionDelay: montado ? `${i * 14}ms, 0ms` : undefined }} />
        ))}
      </div>
      <div className="b-pe"><span>{dias[0]?.rotulo}</span><span aria-live="polite">{em !== null ? `${dias[em].rotulo}: ${escreve(dias[em].valor, f)} ${unidade}` : legenda}</span><span>hoje</span></div>
    </Quadro>
  );
}

export type Carta = { id: string; nome: string; marca?: string; linha: string; apoio?: string; valor?: string; cor?: string; cor2?: string; tinta?: string };
const CORES: [string, string, string][] = [["#f2b48a", "#e0744a", "#3a1a0d"], ["#c9b4f3", "#8d74d6", "#1f1440"], ["#a9dcc9", "#4c9f86", "#0d2b22"], ["#f1d98a", "#d9a43a", "#35260a"]];
export function Pilha({ titulo, cartas, vazio, className }: { titulo: string; cartas: Carta[]; vazio?: React.ReactNode; className?: string }) {
  const lista = cartas.slice(0, 4);
  const [ordem, setOrdem] = React.useState(() => lista.map((c) => c.id));
  const montado = useMontado();
  const ESPIA = 44, fundo = ordem.length - 1;
  const frente = lista.find((c) => c.id === ordem[fundo]);
  if (!frente) return <Quadro titulo={titulo} className={className}><div className="b-vazio">{vazio}</div></Quadro>;
  return (
    <Quadro titulo={<>{titulo} <sup className="b-pp">{cartas.length}</sup></>} className={className}>
      <div className="b-pilha"><div style={{ position: "relative" }}>
        {ordem.map((id, pos) => {
          const i = lista.findIndex((x) => x.id === id), c = lista[i], atras = fundo - pos;
          const [cor, cor2, tinta] = [c.cor ?? CORES[i % 4][0], c.cor2 ?? CORES[i % 4][1], c.tinta ?? CORES[i % 4][2]];
          return (
            <button key={id} type="button" className="b-carta" aria-pressed={!atras} aria-label={`${c.nome}${atras ? ", trazer para a frente" : ""}`} onClick={() => atras && setOrdem((o) => [...o.filter((x) => x !== id), id])}
              style={{ top: pos * ESPIA, zIndex: pos + 1, color: tinta, opacity: montado ? 1 : 0, transform: `translateX(-50%) scale(${1 - atras * 0.055}) translateY(${montado ? 0 : 20}px)` }}>
              <span><span className="b-carta-face" style={{ background: `linear-gradient(180deg, rgb(255 255 255 / .28), transparent 34%), linear-gradient(135deg, ${cor}, ${cor2})` }}><i /></span>
                <span className="b-carta-nome"><span className="b-corta">{c.nome}</span><span className="b-pp" style={{ fontWeight: 600 }}>{c.marca}</span></span></span>
            </button>
          );
        })}
        <div aria-hidden style={{ visibility: "hidden", marginInline: "auto", width: "calc(100% - 32px)", maxWidth: 320, marginTop: fundo * ESPIA }}><div style={{ paddingTop: "30%" }} /></div>
      </div>
        <div className="b-vidro" aria-live="polite"><div style={{ minWidth: 0 }}><p className="b-num b-corta" style={{ fontSize: 14, letterSpacing: 0 }}>{frente.linha}</p>{frente.apoio && <p className="b-suave b-corta" style={{ marginTop: 4, fontSize: 11 }}>{frente.apoio}</p>}</div>{frente.valor && <p className="b-num" style={{ flex: "none", fontSize: 15 }}>{frente.valor}</p>}</div>
      </div>
    </Quadro>
  );
}

export function Medidor({ titulo, valor, maximo, unidade, apoio, selo, className, children, ...f }: { titulo: string; valor: number; maximo: number; unidade?: string; apoio?: string; selo?: React.ReactNode; className?: string; children?: React.ReactNode } & Forma) {
  const montado = useMontado();
  const t = montado ? Math.max(0, Math.min(1, valor / (maximo || 1))) : 0, arco = Math.PI * 62;
  return (
    <Quadro titulo={titulo} acao={selo} className={className}>
      <div className="b-medidor">
        <svg width="172" height="99" viewBox="0 0 150 86" role="img" aria-label={`${escreve(valor, f)} de ${escreve(maximo, f)}`}>
          <path d="M 13 78 A 62 62 0 0 1 137 78" fill="none" strokeWidth="10" strokeLinecap="round" stroke="var(--b-alto)" />
          <path d="M 13 78 A 62 62 0 0 1 137 78" fill="none" strokeWidth="10" strokeLinecap="round" stroke="var(--b-a)" strokeDasharray={`${arco} 400`} strokeDashoffset={arco * (1 - t)} opacity={t ? 1 : 0} />
          <g style={{ transform: `rotate(${-90 + t * 180}deg)` }}><line x1="75" y1="78" x2="75" y2="30" strokeWidth="2.5" strokeLinecap="round" stroke="var(--b-tinta)" /></g>
          <circle cx="75" cy="78" r="5" fill="var(--b-tinta)" />
        </svg>
        <p className="b-num" style={{ marginTop: 10, fontSize: 26, lineHeight: 1 }}><Conta valor={valor} {...f} /> {unidade && <span className="b-suave" style={{ fontSize: 14 }}>{unidade}</span>}</p>
        {apoio && <p className="b-pp b-suave" style={{ marginTop: 6 }}>{apoio}</p>}
      </div>
      {children}
    </Quadro>
  );
}

const curva = (p: (readonly [number, number])[]) => p.map(([x, y], i) => { if (!i) return `M ${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = p[i - 1], m = (a + x) / 2; return `C ${m.toFixed(1)} ${b.toFixed(1)}, ${m.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" ");
export type Faixa = { nome: string; rotulos: string[]; a: number[]; b?: number[] };
export function Linhas({ titulo, faixas, nomes, inicial = 0, nota, className = "b-l2 b-a2", ...f }: { titulo: string; faixas: Faixa[]; nomes: [string, string?]; inicial?: number; nota?: string; className?: string } & Forma) {
  const uid = React.useId().replace(/\W/g, "");
  const [qual, setQual] = React.useState(inicial);
  const [em, setEm] = React.useState<number | null>(null);
  const { a, b, rotulos } = faixas[qual];
  const L = 640, A = 220, teto = Math.max(...a, ...(b ?? []), 1), n = Math.max(1, a.length - 1);
  const y = (v: number) => A - 8 - (v / teto) * (A - 28);
  const pa = a.map((v, i) => [(i / n) * L, y(v)] as const), pb = b?.map((v, i) => [(i / n) * L, y(v)] as const);
  const i = Math.min(em ?? a.length - 1, a.length - 1), la = curva(pa), passo = Math.max(1, Math.ceil(a.length / 7));
  return (
    <Quadro titulo={titulo} className={className} acao={faixas.length > 1 && <Pilulas rotulo="Período" valor={qual} opcoes={faixas.map((x) => x.nome)} mudar={(k) => { setQual(k); setEm(null); }} />}>
      <div className="b-legenda">
        <div><p className="b-suave b-p"><span className="b-bola" style={{ background: "var(--b-a)", marginRight: 8, width: 16, height: 3, verticalAlign: "middle", borderRadius: 9 }} />{nomes[0]}</p><p className="b-num b-valor" style={{ marginTop: 4 }}>{escreve(a[i] ?? 0, f)}</p></div>
        {b && <div><p className="b-suave b-p"><span style={{ display: "inline-block", width: 16, marginRight: 8, verticalAlign: "middle", borderTop: "2px dashed var(--b-suave)" }} />{nomes[1]}</p><p className="b-num b-valor b-suave" style={{ marginTop: 4 }}>{escreve(b[i] ?? 0, f)}</p></div>}
        <span style={{ marginLeft: "auto" }}><Selo>{em === null ? nota ?? rotulos[i] : rotulos[i]}</Selo></span>
      </div>
      <div className="b-grafico" role="img" aria-label={`${titulo}: ${a.map((v, k) => `${rotulos[k]} ${escreve(v, f)}`).join(", ")}`} onPointerLeave={() => setEm(null)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setEm(Math.max(0, Math.min(a.length - 1, Math.round(((e.clientX - r.left) / r.width) * n)))); }}>
        <svg viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" aria-hidden>
          <defs><linearGradient id={uid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--b-a)" stopOpacity=".28" /><stop offset="1" stopColor="var(--b-a)" stopOpacity="0" /></linearGradient></defs>
          {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={0} x2={L} y1={A * k} y2={A * k} vectorEffect="non-scaling-stroke" strokeDasharray="1 5" stroke="var(--b-linha)" />)}
          <path d={`${la} L ${L} ${A} L 0 ${A} Z`} fill={`url(#${uid})`} />
          {pb && <path d={curva(pb)} fill="none" strokeWidth={1.5} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" stroke="var(--b-suave)" />}
          <path key={qual} className="b-traco" pathLength={1} d={la} fill="none" strokeWidth={2.5} strokeLinecap="round" stroke="var(--b-a)" vectorEffect="non-scaling-stroke" />
        </svg>
        {em !== null && <span aria-hidden style={{ position: "absolute", inset: "0 auto 0", left: `${(pa[i][0] / L) * 100}%`, width: 1, background: "var(--b-linha)" }} />}
        <span aria-hidden className="b-ponto" style={{ left: `${(pa[i]?.[0] ?? 0) / L * 100}%`, top: `${(pa[i]?.[1] ?? A) / A * 100}%`, background: "var(--b-a)" }} />
      </div>
      <div className="b-pe" aria-hidden>{rotulos.filter((_, k) => k % passo === 0).map((r, k) => <span key={k}>{r}</span>)}</div>
    </Quadro>
  );
}

const TONS = ["var(--b-a)", "var(--b-b)", "color-mix(in oklab, var(--b-a) 45%, var(--b-tinta))", "color-mix(in oklab, var(--b-b) 45%, var(--b-suave))", "color-mix(in oklab, var(--b-suave) 60%, var(--b-alto))"];
export function Divisao({ titulo, partes, rotulo, vazio = "Ainda sem dados.", className, ...f }: { titulo: string; partes: { nome: string; valor: number }[]; rotulo?: string; vazio?: string; className?: string } & Forma) {
  const montado = useMontado();
  const [em, setEm] = React.useState<number | null>(null);
  const usadas = partes.filter((p) => p.valor > 0).slice(0, 5), total = usadas.reduce((s, p) => s + p.valor, 0);
  return (
    <Quadro titulo={titulo} className={className}>
      <p className="b-num b-valor"><Conta valor={total} {...f} /></p>{rotulo && <p className="b-pp b-suave" style={{ marginTop: 4 }}>{rotulo}</p>}
      {!total ? <p className="b-vazio">{vazio}</p> : <>
        <div className="b-divide" aria-hidden onPointerLeave={() => setEm(null)}>{usadas.map((p, i) => <span key={p.nome} onPointerEnter={() => setEm(i)} style={{ flexBasis: `${montado ? (p.valor / total) * 100 : 100 / usadas.length}%`, background: TONS[i], opacity: em === null || em === i ? 1 : 0.3 }} />)}</div>
        <ul className="b-chaves">{usadas.map((p, i) => <li key={p.nome} onPointerEnter={() => setEm(i)} onPointerLeave={() => setEm(null)}><span className="b-corta" title={p.nome}><span className="b-bola" style={{ background: TONS[i], marginRight: 8 }} />{p.nome}</span><span className="b-pp b-suave">{escreve((p.valor / total) * 100, { depois: "%" })}</span></li>)}</ul>
      </>}
    </Quadro>
  );
}

export function Destaque({ titulo, selo, valor, unidade, apoio, trilho, linhas = [], pe, barras, acao, className = "b-a2", ...f }: { titulo: string; selo?: string; valor: number; unidade?: string; apoio: string; trilho?: { rotulo: string; valor: string; pct: number }; linhas?: [string, string][]; pe?: { rotulo: string; valor: string; apoio?: string }; barras?: { valores: number[]; rotulo: string }; acao?: { href: string; texto: string }; className?: string } & Forma) {
  const montado = useMontado();
  const teto = Math.max(...(barras?.valores ?? []), 1);
  return (
    <section className={cx("b-quadro b-solido", className)}>
      <header><h2 style={{ color: "inherit", opacity: 0.78, fontWeight: 600 }}>{titulo}</h2>{selo && <span className="b-selo"><span className="b-bola" style={{ width: 6, height: 6, background: "currentColor" }} />{selo}</span>}</header>
      <p className="b-num" style={{ fontSize: 52, lineHeight: 1 }}><Conta valor={valor} {...f} />{unidade && <span style={{ fontSize: 22 }}>{unidade}</span>}</p>
      <p className="b-p" style={{ marginTop: 6, fontWeight: 500, opacity: 0.75 }}>{apoio}</p>
      {trilho && <div className="b-caixinha"><p className="b-p" style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}><span style={{ opacity: 0.72 }}>{trilho.rotulo}</span><span className="b-pp">{trilho.valor}</span></p><div className="b-trilho" style={{ marginTop: 8 }}><span style={{ width: `${montado ? Math.min(100, trilho.pct) : 0}%` }} /></div></div>}
      {linhas.length > 0 && <dl className="b-dl">{linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      <div style={{ marginTop: "auto", paddingTop: 22 }}>
        {pe && <><p className="b-p" style={{ fontWeight: 600, opacity: 0.72 }}>{pe.rotulo}</p><p className="b-num" style={{ marginTop: 4, fontSize: 20 }}>{pe.valor}</p>{pe.apoio && <p className="b-pp" style={{ opacity: 0.72 }}>{pe.apoio}</p>}</>}
        {barras && <><div className="b-fluxo" aria-hidden style={{ minHeight: 48, height: 48 }}>{barras.valores.map((v, i) => <span key={i} style={{ height: `${Math.max(6, (v / teto) * 100)}%`, background: "currentColor", opacity: 0.16 + (i / barras.valores.length) * 0.5, animationDelay: `${i * 40}ms` }} />)}</div><p className="b-pp" style={{ marginTop: 6, fontSize: 10, opacity: 0.65 }}>{barras.rotulo}</p></>}
        {acao && <Link href={acao.href} className="b-acao">{acao.texto}</Link>}
      </div>
    </section>
  );
}

export function Intervalo({ titulo, selo, valor, apoio, de, ate, posicao, rodape, className }: { titulo: string; selo?: React.ReactNode; valor: string; apoio: string; de: { rotulo: string; pct: number }; ate: { rotulo: string; pct: number }; posicao: number; rodape?: React.ReactNode; className?: string }) {
  return (
    <Quadro titulo={titulo} acao={selo} className={className}>
      <p className="b-num b-valor">{valor}</p><p className="b-pp b-suave" style={{ marginTop: 4 }}>{apoio}</p>
      <div className="b-faixa" role="img" aria-label={`${valor}, entre ${de.rotulo} e ${ate.rotulo}`}><i /><b style={{ left: `${de.pct}%`, width: `${Math.max(2, ate.pct - de.pct)}%` }} /><u style={{ left: `${Math.max(1, Math.min(99, posicao))}%` }} /></div>
      <div className="b-pe" style={{ marginTop: 12 }}><span>{de.rotulo}</span><span>{ate.rotulo}</span></div>
      {rodape && <p className="b-p b-suave" style={{ marginTop: "auto", paddingTop: 14 }}>{rodape}</p>}
    </Quadro>
  );
}

export function Fluxo({ titulo, valor, apoio, barras, numeros, selo, className = "b-l2", ...f }: { titulo: string; valor: number; apoio: string; barras: Dia[]; numeros?: [string, string][]; selo?: React.ReactNode; className?: string } & Forma) {
  const [em, setEm] = React.useState<number | null>(null);
  const teto = Math.max(...barras.map((b) => b.valor), 1), pico = barras.reduce((m, b, i) => (b.valor > barras[m].valor ? i : m), 0);
  return (
    <Quadro titulo={titulo} acao={selo} className={className}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}><div><p className="b-num b-valor"><Conta valor={valor} {...f} /></p><p className="b-pp b-suave" style={{ marginTop: 4 }}>{apoio}</p></div><p className="b-pp b-suave" aria-live="polite">{em === null ? "" : `${barras[em].rotulo}: ${escreve(barras[em].valor, f)}`}</p></div>
      <div className="b-fluxo" onPointerLeave={() => setEm(null)}>{barras.map((b, i) => <span key={i} title={`${b.rotulo}: ${escreve(b.valor, f)}`} onPointerEnter={() => setEm(i)} style={{ height: `${Math.max(5, (b.valor / teto) * 100)}%`, background: b.valor && (em === i || (em === null && i === pico)) ? "var(--b-a)" : "var(--b-suave)", opacity: b.valor ? (em === i || i === pico ? 1 : 0.5) : 0.18, animationDelay: `${i * 12}ms` }} />)}</div>
      <div className="b-pe" aria-hidden><span>{barras[0]?.rotulo}</span><span>{barras[Math.floor(barras.length / 2)]?.rotulo}</span><span>{barras[barras.length - 1]?.rotulo}</span></div>
      {numeros && <dl className="b-tres">{numeros.map(([k, v]) => <div key={k} style={{ minWidth: 0 }}><dt className="b-corta">{k}</dt><dd className="b-corta">{v}</dd></div>)}</dl>}
    </Quadro>
  );
}

export type Fato = { id: string; icone?: React.ReactNode; titulo: string; detalhe: string; direita?: string; estado?: { texto: string; tom: "a" | "b" | "bom" | "mau" | "neutro" }; href?: string };
export function Atividade({ titulo, itens, vazio = "Nada por aqui ainda.", ver, className = "b-l2" }: { titulo: string; itens: Fato[]; vazio?: React.ReactNode; ver?: { href: string; texto: string }; className?: string }) {
  return (
    <Quadro titulo={titulo} className={className} acao={ver && <Link href={ver.href} className="b-p" style={{ color: "var(--b-a)", textDecoration: "none" }}>{ver.texto}</Link>}>
      {!itens.length && <div className="b-vazio">{vazio}</div>}
      <ul className="b-lista">
        {itens.map((a, i) => {
          const dentro = <>{a.icone && <span className="b-icone">{a.icone}</span>}<span className="b-meio"><span className="b-corta" style={{ display: "block" }}>{a.titulo}</span><span className="b-corta b-suave" style={{ display: "block", fontSize: 11, fontWeight: 400 }}>{a.detalhe}</span></span>
            <span style={{ textAlign: "right", flex: "none" }}>{a.direita && <span className="b-num" style={{ display: "block", fontSize: 13, letterSpacing: 0 }}>{a.direita}</span>}{a.estado && <span className="b-pp" style={{ fontWeight: 600, fontSize: 10, color: a.estado.tom === "neutro" ? "var(--b-suave)" : `var(--b-${a.estado.tom})` }}>{a.estado.texto}</span>}</span></>;
          return <li key={a.id} style={{ animationDelay: `${200 + i * 60}ms` }}>{a.href ? <Link href={a.href}>{dentro}</Link> : <span className="b-linha">{dentro}</span>}</li>;
        })}
      </ul>
    </Quadro>
  );
}

/** Cartão pequeno: rótulo, número e apoio, com trilho opcional. */
export function Placar({ rotulo, valor, texto, apoio, uso, className, ...f }: { rotulo: string; valor?: number; texto?: string; apoio?: string; uso?: number; className?: string } & Forma) {
  const montado = useMontado();
  return (
    <Quadro titulo={rotulo} className={className}>
      <p className="b-num" style={{ fontSize: 28, lineHeight: 1 }}>{texto ?? <Conta valor={valor ?? 0} {...f} />}</p>
      {uso !== undefined && <div className="b-trilho" style={{ marginTop: 14, color: "var(--b-a)" }}><span style={{ width: `${montado ? Math.min(100, uso) : 0}%` }} /></div>}
      {apoio && <p className="b-p b-suave" style={{ marginTop: 10 }}>{apoio}</p>}
    </Quadro>
  );
}
