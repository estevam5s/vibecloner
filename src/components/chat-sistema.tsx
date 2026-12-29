"use client";

// Chat de atendimento. O botão, o painel e as cores vêm do serviço central (portal-sistemas, pasta chat/),
// e as mensagens caem no canal deste sistema no Chatwoot. Abrir de qualquer lugar, com texto pronto:
// window.dispatchEvent(new CustomEvent("chat:abrir", { detail: "texto" }))
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Telas sem o botão: painel e login.
const FORA: string[] = [];
const SCRIPT = "https://sistemas.estevamsouza.com.br/chat/vibecloner.js";

type Central = { mostrar: () => void; esconder: () => void };
const central = () => (window as unknown as { chatSistema?: Central }).chatSistema;

export default function ChatSistema() {
  const p = usePathname() ?? "/", aqui = !FORA.some((f) => p.startsWith(f));
  useEffect(() => {
    if (!aqui) return;
    const pronto = () => central()?.mostrar();
    if (central()) pronto();
    else {
      window.addEventListener("chat:pronto", pronto, { once: true });
      if (!document.querySelector(`script[src="${SCRIPT}"]`)) document.body.append(Object.assign(document.createElement("script"), { src: SCRIPT, async: true }));
    }
    return () => { window.removeEventListener("chat:pronto", pronto); central()?.esconder(); };
  }, [aqui]);
  return null;
}
