import type { Page } from "playwright-core";
/** Cópia viva: as respostas do site, como vieram, e um servidor pequeno que as devolve neste computador. Os scripts rodam, e nada sai para a internet. */
export type Resposta = { url: string; ct: string; arquivo: string };
export const indice = (principal: string, l: Resposta[]) => ({ principal, feitoPor: "VibeCloner", respostas: l });
export const SERVIDOR = `// Cópia viva. Uso: node servir.mjs [porta]. Precisa só do Node 18 ou mais novo. Atende apenas este computador.
import http from "node:http"; import fs from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url";
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.dirname(AQUI), P = Number(process.argv[2] || 4173), EU = "http://localhost:" + P;
const d = JSON.parse(await fs.readFile(path.join(AQUI, "respostas.json"), "utf8")), casa = new URL(d.principal), exata = new Map(), solta = new Map();
const limpa = (u) => { const x = new URL(u); x.hash = ""; if (x.host.replace(/^www\\./, "") === casa.host.replace(/^www\\./, "")) { x.protocol = casa.protocol; x.host = casa.host; } return x; };
const semBarra = (c) => (c.length > 1 ? c.replace(/\\/+$/, "") : c);
for (const r of d.respostas) { const u = limpa(r.url), c = u.host + semBarra(u.pathname); exata.set(c + u.search, r); if (!solta.has(c)) solta.set(c, r); }
const hosts = [...new Set(d.respostas.map((r) => new URL(r.url).host))].sort((a, b) => b.length - a.length);
const troca = (t) => { for (const h of hosts) { const meu = h.replace(/^www\\./, "") === casa.host.replace(/^www\\./, ""), novo = EU + (meu ? "" : "/_o/" + h), esc = novo.replaceAll("/", "\\\\/"); for (const p of ["https://", "http://"]) t = t.split(p + h).join(novo); for (const p of ["https:\\\\/\\\\/", "http:\\\\/\\\\/"]) t = t.split(p + h).join(esc); t = t.split('"//' + h).join('"' + novo).split("'//" + h).join("'" + novo).split("(//" + h).join("(" + novo); } return t; };
const CSP = "default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'self' data: blob:; form-action 'none'; object-src 'none'; base-uri 'self'";
http.createServer(async (q, r) => {
  const fim = (st, ct, b) => { r.writeHead(st, { "content-type": ct, "cache-control": "no-store", "content-security-policy": CSP, "x-content-type-options": "nosniff" }); r.end(b); };
  try {
    if (!/^(localhost|127\\.0\\.0\\.1)(:\\d+)?$/.test(q.headers.host || "")) return fim(403, "text/plain", "só neste computador");
    if (q.method !== "GET" && q.method !== "HEAD") return fim(405, "application/json", '{"erro":"a cópia não envia nada"}');
    const u = new URL(q.url, EU); let h = casa.host, c = u.pathname; const m = /^\\/_o\\/([^/]+)(\\/.*)?$/.exec(c); if (m) { h = m[1]; c = m[2] || "/"; }
    const k = h + semBarra(c), a = exata.get(k + u.search) || solta.get(k); if (!a) return fim(404, /text\\/html/.test(q.headers.accept || "") ? "text/html; charset=utf-8" : "text/plain; charset=utf-8", "Esta rota não foi copiada.");
    const f = path.resolve(RAIZ, a.arquivo); if (!f.startsWith(RAIZ + path.sep)) return fim(403, "text/plain", "não"); let b = await fs.readFile(f);
    if (/html|javascript|css|json|xml|x-component|text\\/plain/.test(a.ct)) { let t = troca(b.toString("utf8")); if (/html/.test(a.ct)) t = t.replace(/\\s(integrity|nonce)="[^"]*"/g, "").replace(/<meta[^>]+http-equiv=["']?content-security-policy[^>]*>/gi, ""); b = Buffer.from(t); }
    fim(200, /^text\\/(html|css|javascript)|javascript|json/.test(a.ct) && !/charset/i.test(a.ct) ? a.ct + "; charset=utf-8" : a.ct, b);
  } catch (e) { fim(500, "text/plain", "erro"); console.error(e.message); }
}).listen(P, "127.0.0.1", () => console.log("Cópia viva em " + EU + casa.pathname + casa.search + "\\nPara parar: Ctrl + C"));
`;
/** Lê o que muda quando o mouse passa: um exemplo de cada tipo de botão, link e cartão. */
export async function estados(p: Page, prazo: number) {
  const t0 = Date.now(), L = `(() => { const vistos = new Set(), r = []; for (const e of document.querySelectorAll("button,a[href],[role=button],[class*=card],[class*=btn]")) { const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (b.width < 20 || b.height < 14 || b.width > innerWidth * .9 || s.visibility !== "visible" || s.opacity === "0") continue; const k = e.tagName + "|" + [...e.classList].slice(0, 6).join(".") + "|" + s.backgroundColor + s.fontSize; if (vistos.has(k)) continue; vistos.add(k); e.setAttribute("data-vc-h", r.length); r.push({ tipo: e.tagName.toLowerCase(), classe: String(e.className && e.className.baseVal === undefined ? e.className : "").slice(0, 160), texto: (e.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 60) }); if (r.length >= 16) break; } return r; })()`;
  const ver = (i: number) => p.evaluate((i) => { const e = document.querySelector(`[data-vc-h="${i}"]`); if (!e) return null; const pega = (x: Element) => { const s = getComputedStyle(x); return Object.fromEntries(["color", "backgroundColor", "backgroundImage", "borderColor", "boxShadow", "transform", "opacity", "textDecorationLine", "filter", "borderRadius", "letterSpacing", "scale", "translate", "transitionProperty", "transitionDuration", "transitionTimingFunction"].map((k) => [k, (s as unknown as Record<string, string>)[k]])); }; return { ele: pega(e), filho: e.firstElementChild ? pega(e.firstElementChild) : null }; }, i);
  const l = (await p.evaluate(L)) as { tipo: string; classe: string; texto: string }[], r: unknown[] = [];
  for (let i = 0; i < l.length && Date.now() - t0 < prazo; i++) try {
    const q = p.locator(`[data-vc-h="${i}"]`); await q.scrollIntoViewIfNeeded({ timeout: 800 }); await p.mouse.move(0, 0); const a = await ver(i), b = await q.boundingBox(); if (!a || !b) continue; await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 }); await new Promise((k) => setTimeout(k, 420)); const d = await ver(i); if (!d) continue;
    const muda = (x: Record<string, string> | null, y: Record<string, string> | null) => Object.fromEntries(Object.keys(x ?? {}).filter((k) => x![k] !== y?.[k]).map((k) => [k, { antes: x![k], com_mouse: y?.[k] }])); const m = muda(a.ele, d.ele), f = muda(a.filho, d.filho);
    if (Object.keys(m).length || Object.keys(f).length) r.push({ ...l[i], muda: m, filho: f, transicao: `${a.ele.transitionProperty} ${a.ele.transitionDuration} ${a.ele.transitionTimingFunction}` });
  } catch {} await p.evaluate(() => document.querySelectorAll("[data-vc-h]").forEach((e) => e.removeAttribute("data-vc-h"))).catch(() => {}); await p.mouse.move(0, 0).catch(() => {}); return r;
}
/** Acha o botão de menu no celular. Só botões que não enviam formulário. */
export const MENU = `(() => { const e = [...document.querySelectorAll("button,[role=button],label,a[href='#'],div[class*=burger],summary")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 14 && b.width < 120 && b.height > 14 && b.top < 160 && b.top >= 0 && getComputedStyle(e).visibility === "visible" && e.type !== "submit"; }).find((e) => /menu|hamb|burger|nav.?(toggle|open|btn)|toggle.?nav|abrir/i.test([e.getAttribute("aria-label"), e.id, e.getAttribute("class"), e.getAttribute("aria-controls"), e.title].join(" "))) ; if (!e) return false; e.click(); return true; })()`;
