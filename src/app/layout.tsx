import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { NOME, SITE } from "@/lib/site";
import "./marca.css";
import Abertura from "@/components/abertura";
export const metadata: Metadata = { metadataBase: new URL(SITE), title: { default: `${NOME}: cole a URL e receba o site medido, com prompt`, template: `%s | ${NOME}` }, description: "Cole o endereço de uma página e receba cópia estática, imagens, fontes, cores, tipografia, animações, gravação da rolagem e um prompt pronto para o Claude Code. Gratuito.", applicationName: NOME, authors: [{ name: "Estevam Souza" }], openGraph: { siteName: NOME, locale: "pt_BR", type: "website" }, twitter: { card: "summary_large_image" } };
export const viewport: Viewport = { themeColor: "#1548E0", width: "device-width", initialScale: 1 };
export default function Raiz({ children }: { children: ReactNode }) { return <html lang="pt-BR" suppressHydrationWarning><body><Abertura />{children}<script async src="https://sistemas.estevamsouza.com.br/m.js" data-s={new URL(SITE).host} /></body></html>; }
