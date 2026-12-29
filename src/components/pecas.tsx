import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
/** V e C em um traço só: a janela copiada e o recorte dela. */
export function Logo({ tam = 34 }: { tam?: number }) { return <svg width={tam} height={tam} viewBox="0 0 40 40" aria-hidden><rect width="40" height="40" rx="11" fill="#0B1630" /><path d="M7 13l6 14 6-14" fill="none" stroke="#C4EE2C" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M33 15.600a7.200 7.200 0 1 0 0 8.800" fill="none" stroke="#fff" strokeWidth="4.600" strokeLinecap="round" /></svg>; }
export function Estrela({ t = 40, ...p }: { t?: number; style?: React.CSSProperties }) { return <svg className="estr" width={t} height={t} viewBox="0 0 40 40" aria-hidden {...p}><path d="M20 0c1.6 12.4 7.6 18.4 20 20-12.4 1.6-18.4 7.6-20 20C18.4 27.6 12.4 21.6 0 20 12.4 18.4 18.4 12.4 20 0Z" fill="currentColor" /></svg>; }
export const Seta = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="b7">{children}<i><ArrowRight size={22} /></i></Link>;
export function Cabeca({ titulo, texto, img, mig, lg }: { titulo: ReactNode; texto?: ReactNode; img?: string; mig?: [string, string]; lg?: boolean }) {
  return <section className={"ci" + (lg ? " lg" : "")}><Estrela style={{ left: "58%", top: "16%" }} /><div className="cx">{mig && <p className="mg"><Link href={mig[0]}>{mig[1]}</Link></p>}<h1>{titulo}</h1>{texto && <p className="xl">{texto}</p>}</div>{img && <div className="co" style={{ backgroundImage: `url(/img/${img}.webp)` }} aria-hidden />}</section>;
}
export function Chamada({ titulo = "Cole um endereço e veja o que sai.", texto = "Gratuito, sem anúncio e sem cartão.", href = "/comecar", selo = "Capturar" }: { titulo?: string; texto?: string; href?: string; selo?: string }) {
  return <section className="cf" style={{ backgroundImage: "url(/img/faixa.webp)" }}><div className="cx"><div data-rv><h2>{titulo}</h2><p>{texto}</p></div><Link prefetch={false} href={href} className="selo" aria-label={selo}><svg className="gi" viewBox="0 0 172 172" aria-hidden><defs><path id="volta" d="M86 86m-70 0a70 70 0 1 1 140 0a70 70 0 1 1-140 0" /></defs><text><textPath href="#volta" textLength="432">{`${selo} agora · ${selo} agora · ${selo} agora · `}</textPath></text></svg><ArrowRight size={46} strokeWidth={1.6} /></Link></div></section>;
}
/** Campo de endereço que leva à captura. Sem conta, passa antes pelo cadastro. */
export const Campo = ({ id = "url" }: { id?: string }) => <form action="/comecar"><label className="so" htmlFor={id}>Endereço da página</label><input id={id} name="url" placeholder="seusite.com.br" autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="url" maxLength={2000} required /><button className="bt">Capturar</button></form>;
