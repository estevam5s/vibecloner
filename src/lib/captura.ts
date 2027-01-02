import "server-only"; import { after } from "next/server"; import { apaga, guarda, limpa } from "./arquivos"; import { ler, muda, rpc } from "./db"; import { ALVOS, PADRAO, type Alvo, type Pedido } from "./plano"; import { DIAS_PACOTE } from "./tipos"; import { capturar, Falha, type Opcoes } from "@/motor/capturar";
export class Recusa extends Error { constructor(m: string, public st = 400) { super(m); } }
export const ESPACO = 6 * 1073741824, VAGAS = 2;
export function endereco(v: unknown) {
  let s = String(v ?? "").trim(); if (!s) throw new Recusa("Escreva o endereço da página."); if (s.length > 2000) throw new Recusa("Endereço longo demais."); if (!/^[a-z][a-z0-9+.-]*:/i.test(s) || /^[\w.-]+:\d+/.test(s)) s = "https://" + s;
  let u: URL; try { u = new URL(s); } catch { throw new Recusa("Esse endereço não parece válido. Exemplo: https://seusite.com.br"); }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) throw new Recusa("Use um endereço que comece com http ou https."); if (u.username || u.password) throw new Recusa("Tire o usuário e a senha do endereço."); if (u.port && !["80", "443", "8080", "8443"].includes(u.port)) throw new Recusa("Essa porta não é aceita."); u.hash = ""; return u;
}
export function pedido(d: unknown, base: Partial<Pedido> = {}): Pedido { const p = { ...PADRAO, ...base, ...(d && typeof d === "object" ? (d as Partial<Pedido>) : {}) }; return { alvo: (Object.hasOwn(ALVOS, String(p.alvo)) ? p.alvo : "next") as Alvo, modo: p.modo === "adaptar" ? "adaptar" : "fiel", notas: String(p.notas ?? "").slice(0, 2000), marca: String(p.marca ?? "").slice(0, 80) }; }
export const MAX_ROTAS = 400;
/** Rotas escolhidas à mão: uma por linha ou lista. */
const rotas = (v: unknown) => { const l = [...new Set((Array.isArray(v) ? v : String(v ?? "").split(/[\n,]+/)).map((x) => String(x).trim()).filter((x) => x && x.length < 500))].slice(0, MAX_ROTAS - 1); return l.length ? { rotas: l, paginas: l.length + 1 } : {}; };
export const opcoes = (d: Record<string, unknown>): Opcoes => ({ largura: ([1920, 1440, 390].includes(Number(d.largura)) ? Number(d.largura) : 1440) as Opcoes["largura"], video: d.video !== false, responsivo: d.responsivo !== false, paginas: d.paginas === "todas" ? MAX_ROTAS : Math.max(1, Math.min(MAX_ROTAS, Math.round(Number(d.paginas) || 1))), ...(rotas(d.rotas)) });
const NAO: Record<string, [string, number]> = { conta: ["Conta indisponível.", 403], bloqueado: ["O dono deste site pediu para ele não ser capturado.", 403], andando: ["Você já tem uma captura em andamento. Espere ela terminar.", 409], cheio: ["As duas vagas de captura estão ocupadas agora. Tente em um minuto.", 503], espaco: ["O espaço para pacotes está cheio. Tente amanhã, quando os mais antigos vencem.", 503] };
/** Reserva a vaga, responde na hora e segue capturando depois da resposta. */
export async function inicia(eu: { id: string; pedido?: Partial<Pedido> }, d: Record<string, unknown>, origem: "painel" | "api") {
  const u = endereco(d.url), o = opcoes(d), p = pedido(d.pedido, eu.pedido); if (d.direito !== true) throw new Recusa("Confirme que a página é sua, que você tem autorização ou que é para estudo.");
  const r = await rpc<{ id?: string; erro?: string; limite?: number }>("inicia", { eu: eu.id, p_url: u.href, p_host: u.hostname.replace(/^www\./, ""), p_opcoes: o, p_pedido: p, p_origem: origem, p_teto: ESPACO, p_vagas: VAGAS });
  if (!r.id) { if (r.erro === "dia") throw new Recusa(`Você chegou ao limite de ${r.limite} capturas por dia.`, 429); const [m, st] = NAO[r.erro ?? "conta"] ?? NAO.conta; throw new Recusa(m, st); }
  const id = r.id; after(() => roda(id, eu.id, u.href, o, p)); return id;
}
async function roda(id: string, eu: string, url: string, o: Opcoes, p: Pedido) {
  const t = Date.now(), feitos: string[] = [];
  try {
    const s = await capturar(url, { ...o, pedido: p }, async (etapa, pct) => { const l = await muda("capturas", { id, estado: "andando" }, { etapa, pct, mudado_em: new Date().toISOString() }).catch(() => [1]); if (!l.length) throw new Falha("cancelada"); }, Number(process.env.SEGUNDOS || 840));
    await muda("capturas", { id, estado: "andando" }, { etapa: "Guardando o pacote", pct: 97, mudado_em: new Date().toISOString() }); const pasta = `${eu}/${id}/`; const poe = async (n: string, b: Uint8Array, c: string) => { feitos.push(pasta + n); await guarda(pasta + n, b, c); };
    await poe(s.nome, s.zip, "application/zip"); for (let i = 0; i < s.imagens.length; i += 4) await Promise.all(s.imagens.slice(i, i + 4).map((x) => poe(x.nome, x.dados, "image/jpeg")));
    const agora = Date.now(), l = await muda("capturas", { id, estado: "andando" }, { estado: "pronta", etapa: "Pronta", pct: 100, titulo: s.resumo.titulo, resumo: s.resumo, arquivo: pasta + s.nome, imagens: s.imagens.length, bytes: s.zip.length + s.imagens.reduce((a, b) => a + b.dados.length, 0), segundos: Math.round((agora - t) / 1000), fim_em: new Date(agora).toISOString(), expira_em: new Date(agora + DIAS_PACOTE * 864e5).toISOString() });
    if (!l.length) await apaga(feitos);
  } catch (e) {
    const m = e instanceof Falha ? e.message : "Algo falhou do nosso lado. Tente de novo; se repetir, escreva pela página de contato."; if (!(e instanceof Falha)) console.error("captura", id, e instanceof Error ? e.stack?.slice(0, 600) : e);
    await muda("capturas", { id, estado: "andando" }, { estado: "falhou", erro: m, segundos: Math.round((Date.now() - t) / 1000), fim_em: new Date().toISOString() }).catch(() => {}); await apaga(feitos).catch(() => {});
  }
  await limpa().catch(() => {});
}
export const uma = async (id: string, eu: string) => (await ler("capturas", { id, usuario_id: eu }))[0] ?? null;
