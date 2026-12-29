/** Descobre as rotas de um site, decide a ordem e religa a cópia. Nada aqui usa o navegador. */
const ARQUIVO = /\.(pdf|zip|rar|7z|tar|gz|jpe?g|png|gif|svg|webp|avif|ico|mp4|mp3|wav|ogg|webm|mov|docx?|xlsx?|pptx?|exe|dmg|iso|apk|deb|rpm|msi|pkg|vsix|whl|sh|css|m?js|woff2?|ttf|otf|eot|map|json|xml|rss|atom|txt|csv|ics)$/i;
const FORA = /^\/(api|_next|_nuxt|cdn-cgi|wp-json|wp-admin|wp-login\.php|feed|xmlrpc\.php)(\/|$)|\/(feed|logout|sair|signout)\/?$/i;
const casa = (h: string) => h.toLowerCase().replace(/^www\./, "");
/** Endereço limpo no mesmo domínio da captura, ou null se não for página dele. */
export function rota(v: string, base: string): string | null {
  try {
    const b = new URL(base), u = new URL(v, b); if (!/^https?:$/.test(u.protocol) || casa(u.hostname) !== casa(b.hostname) || u.port !== b.port) return null;
    u.protocol = b.protocol; u.host = b.host; u.username = u.password = ""; if (!/^#!?\//.test(u.hash)) u.hash = ""; if (ARQUIVO.test(u.pathname) || FORA.test(u.pathname) || u.href.length > 600) return null;
    u.pathname = u.pathname.replace(/\/{2,}/g, "/").replace(/\/index\.(html?|php)$/i, "/"); if (u.pathname !== "/") u.pathname = u.pathname.replace(/\/+$/, "");
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|share|replytocom)/i.test(k)) u.searchParams.delete(k); return u.href;
  } catch { return null; }
}
/** Compara com * e $ em tempo linear: uma expressão regular feita do arquivo de outro site poderia travar o servidor. */
const casaCom = (v: string) => { const fim = v.endsWith("$"), p = (fim ? v.slice(0, -1) : v).split("*"); return (c: string) => { if (!c.startsWith(p[0])) return false; let i = p[0].length; for (let k = 1; k < p.length; k++) { if (fim && k === p.length - 1) return c.length - p[k].length >= i && c.endsWith(p[k]); const j = c.indexOf(p[k], i); if (j < 0) return false; i = j + p[k].length; } return !fim || i === c.length; }; };
/** Regras do robots.txt para qualquer robô, com * e $. */
export function robots(txt: string) {
  const regras: { ok: boolean; r: (c: string) => boolean; n: number }[] = [], mapas: string[] = []; let vale = false, lendo = false;
  for (const l of txt.slice(0, 500000).split(/\r?\n/)) { const m = /^\s*([\w-]+)\s*:\s*([^#]*)/.exec(l); if (!m) continue; const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "sitemap") mapas.push(v); else if (k === "user-agent") { if (!lendo) vale = false; lendo = true; if (v === "*" || /vibecloner/i.test(v)) vale = true; } else { lendo = false; if (vale && v && (k === "allow" || k === "disallow") && v.length < 300) regras.push({ ok: k === "allow", n: v.length, r: casaCom(v) }); } }
  return { mapas, livre: (u: string) => { const x = new URL(u), c = x.pathname + x.search; let m: (typeof regras)[number] | null = null; for (const g of regras) if ((!m || g.n > m.n || (g.n === m.n && g.ok)) && g.r(c)) m = g; return m?.ok ?? true; } };
}
export const locais = (xml: string) => ({ indice: /<sitemapindex/i.test(xml), urls: [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].slice(0, 5000).map((m) => m[1].replaceAll("&amp;", "&")) });
/** Fila que visita primeiro o menu e um exemplo de cada tipo de página, e só depois as repetidas. */
export class Fila {
  private l: { u: string; g: string; p: number; i: number }[] = []; private vistos = new Set<string>(); private pegos = new Map<string, number>(); private variantes = new Map<string, number>(); private i = 0;
  private livre: (u: string) => boolean; constructor(livre: (u: string) => boolean = () => true) { this.livre = livre; }
  barradas = 0;
  marca(u: string) { this.vistos.add(u); }
  poe(u: string | null) {
    if (!u || this.vistos.has(u) || this.vistos.size >= 3000) return; this.vistos.add(u); if (!this.livre(u)) { this.barradas++; return; }
    const x = new URL(u); if (x.search) { const v = (this.variantes.get(x.pathname) ?? 0) + 1; this.variantes.set(x.pathname, v); if (v > (/^\?(p|page_id|id)=/.test(x.search) ? 20 : 2)) return; }
    const s = (x.pathname + (x.hash ? x.hash.replace(/^#!?/, "") : "")).split("/").filter(Boolean); this.l.push({ u, g: s.slice(0, -1).join("/"), p: s.length + (x.search ? 1 : 0), i: this.i++ });
  }
  tira(): string | null {
    if (!this.l.length) return null; const n = (x: { g: string; p: number }) => (x.p <= 1 ? 0 : this.pegos.get(x.g) ?? 0); let k = 0; for (let j = 1; j < this.l.length; j++) { const a = this.l[j], b = this.l[k], d = n(a) - n(b) || a.p - b.p || a.i - b.i; if (d < 0) k = j; }
    const [x] = this.l.splice(k, 1); this.pegos.set(x.g, (this.pegos.get(x.g) ?? 0) + 1); return x.u;
  }
  get resto() { return this.l.map((x) => x.u); }
  get achadas() { return this.vistos.size - this.barradas; }
}
/** Pasta da rota dentro de clone/. A página inicial da captura é sempre clone/index.html. */
export function pastaDe(u: string, usadas: Set<string>) {
  const x = new URL(u); let c = x.pathname + (x.hash ? "/" + x.hash.replace(/^#!?/, "") : ""); try { c = decodeURIComponent(c); } catch {}
  let s = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split("/").filter(Boolean).map((p) => p.replace(/[^\w.-]+/g, "-").replace(/^\.+/, "").slice(0, 60) || "_").slice(0, 8).join("/") || "inicio"; if (x.search) s += "--" + x.search.slice(1).replace(/[^\w.-]+/g, "-").slice(0, 40);
  let f = s, k = 2; while (usadas.has(f.toLowerCase())) f = `${s}-${k++}`; usadas.add(f.toLowerCase()); return f;
}
/** Troca os links para páginas copiadas por caminhos dentro do pacote. `de` é a pasta desta página, vazia na inicial. */
export function religa(html: string, de: string, base: string, mapa: Map<string, string>) {
  const volta = "../".repeat(de ? de.split("/").length : 0); let dentro = 0, fora = 0;
  const h = html.replace(/(<(?:a|area)\b[^>]*?\shref=")([^"]*)(")/gi, (t, a, v, c) => { if (/^(#|data:|mailto:|tel:)/i.test(v)) return t; const cru = v.replaceAll("&amp;", "&"), r = rota(cru, base), alvo = r === null ? undefined : mapa.get(r); if (alvo === undefined) { if (r) fora++; return t; } dentro++; let anc = ""; try { const x = new URL(cru, base).hash; if (!/^#!?\//.test(x)) anc = x.replaceAll('"', "%22"); } catch {} return a + volta + (alvo ? alvo + "/" : "") + "index.html" + anc + c; });
  return { html: h, dentro, fora };
}
