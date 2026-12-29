import { LEGAL } from "@/lib/legal"; import { SITE } from "@/lib/site";
export default function sitemap() { return ["", "/como-funciona", "/pacote", "/exemplo", "/extensao", "/api-docs", "/sobre", "/perguntas", "/contato", "/legal", ...LEGAL.map((l) => "/legal/" + l.id)].map((u) => ({ url: SITE + u, lastModified: "2026-12-28" })); }
