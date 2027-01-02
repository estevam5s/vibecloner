export const SITE = (process.env.NEXT_PUBLIC_SITE ?? "https://vibecloner.77-216-203-35.sslip.io").replace(/\/$/, "");
export const NOME = "VibeCloner";
export const MENU: [string, string][] = [["/como-funciona", "Como funciona"], ["/pacote", "O pacote"], ["/exemplo", "Exemplo"], ["/extensao", "Extensão"], ["/api-docs", "API"]];
export const meta = (titulo: string, description: string, caminho: string) => ({ title: titulo, description, alternates: { canonical: caminho }, openGraph: { title: `${titulo} | ${NOME}`, description, url: caminho, siteName: NOME, locale: "pt_BR", type: "website" as const } });
