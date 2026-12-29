"use client";
import { useRouter } from "next/navigation"; import { useRef, useState, type FormEvent, type ReactNode } from "react"; import { chama } from "@/lib/chama";
export const Topo = ({ t, x, children }: { t: string; x?: ReactNode; children?: ReactNode }) => <div className="b-topo2"><div><h1>{t}</h1>{x && <p>{x}</p>}</div>{children && <div className="b-bts">{children}</div>}</div>;
export const quando = (s: string) => new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
export const dia = (d: string, ano = false) => { const [a, m, x] = d.slice(0, 10).split("-"); return ano ? `${x}/${m}/${a}` : `${x}/${m}`; };
export const tempo = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min ${s % 60 ? (s % 60) + " s" : ""}`.trim() : `${s} s`);
/** Envia o formulário, mostra o resultado e relê a tela. Não apaga o que foi digitado quando dá erro. */
export function Form({ acao, monta, feito, botao, className = "", limpa, aoFim, children }: { acao: string; monta?: (d: Record<string, FormDataEntryValue>) => object; feito?: string; botao: string; className?: string; limpa?: boolean; aoFim?: (r: Record<string, unknown>) => void; children: ReactNode }) {
  const [e, set] = useState<{ t: string; m?: boolean } | null>(null), [indo, setIndo] = useState(false), r = useRouter();
  const vai = async (x: FormEvent<HTMLFormElement>) => { x.preventDefault(); const f = x.currentTarget; setIndo(true); set(null); try { const d = Object.fromEntries(new FormData(f)); const v = await chama(acao, monta ? monta(d) : d); if (limpa) f.reset(); if (feito) set({ t: feito }); aoFim?.(v); r.refresh(); } catch (y) { set({ t: (y as Error).message, m: true }); } setIndo(false); };
  return <form onSubmit={vai} className="b-form"><div className={"b-form " + className}>{children}</div>{e && <p role={e.m ? "alert" : "status"} className={"b-rec" + (e.m ? " er" : "")}>{e.t}</p>}<div><button className="b-botao" disabled={indo}>{indo ? "Um instante..." : botao}</button></div></form>;
}
/** Botão que chama uma ação. Com pergunta, abre uma janela de confirmação antes. */
export function Acao({ acao, d, children, pergunta, explica, className = "b-botao vz", vai, rotulo }: { acao: string; d?: object; children: ReactNode; pergunta?: string; explica?: string; className?: string; vai?: string; rotulo?: string }) {
  const j = useRef<HTMLDialogElement>(null), r = useRouter(), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const faz = async () => { setIndo(true); setErro(""); try { await chama(acao, d); j.current?.close(); if (vai) r.push(vai); r.refresh(); } catch (e) { setErro((e as Error).message); j.current?.showModal?.(); } setIndo(false); };
  return <><button type="button" className={className} disabled={indo} aria-label={rotulo} onClick={() => (pergunta ? j.current?.showModal() : faz())}>{children}</button><dialog ref={j} aria-label={pergunta ?? "Aviso"}><h2>{pergunta ?? "Não deu certo"}</h2><p>{erro || explica}</p><div className="b-bts">{pergunta && <button type="button" className="b-botao mau" onClick={faz} disabled={indo}>Confirmar</button>}<button type="button" className="b-botao vz" onClick={() => j.current?.close()}>{pergunta ? "Cancelar" : "Fechar"}</button></div></dialog></>;
}
