"use client";
import { useState } from "react"; import { chama } from "@/lib/chama";
export function Contato() {
  const [e, set] = useState<"" | "indo" | "foi">(""), [erro, setErro] = useState("");
  if (e === "foi") return <p className="rc" role="status">Mensagem recebida. A resposta vai para o e-mail que você informou.</p>;
  return <form className="cpo" onSubmit={async (x) => { x.preventDefault(); set("indo"); setErro(""); try { await chama("contato", Object.fromEntries(new FormData(x.currentTarget))); set("foi"); } catch (y) { setErro((y as Error).message); set(""); } }}>
    <label>Nome<input name="nome" required minLength={2} maxLength={60} autoComplete="name" /></label><label>E-mail<input name="email" type="email" required maxLength={160} autoComplete="email" /></label><label>Assunto<input name="assunto" required minLength={3} maxLength={80} /></label><label>Mensagem<textarea name="texto" required minLength={10} maxLength={3000} /></label><label className="pote" aria-hidden>Não preencha<input name="empresa_site" tabIndex={-1} autoComplete="off" /></label>
    {erro && <p className="rc er" role="alert">{erro}</p>}<div><button className="bt" disabled={e === "indo"}>{e === "indo" ? "Enviando..." : "Enviar mensagem"}</button></div><p style={{ fontSize: 16 }}>Usamos estes dados só para responder. Detalhes na <a href="/legal/privacidade">política de privacidade</a>.</p></form>;
}
