import "server-only";
const url = () => process.env.BANCO_URL!; const chave = () => process.env.BANCO_JWT!; const anon = () => process.env.BANCO_ANON;
export class ErroBanco extends Error { constructor(public codigo: string, m: string) { super(m); } }
async function chama(caminho: string, init: RequestInit & { prefer?: string } = {}) {
  if (!process.env.BANCO_URL) throw new ErroBanco("sem-banco", "Banco não configurado");
  const r = await fetch(url() + caminho, { ...init, cache: "no-store", signal: AbortSignal.timeout(9000), headers: { "content-type": "application/json", authorization: `Bearer ${chave()}`, apikey: anon() || chave(), ...(init.prefer ? { prefer: init.prefer } : {}) } });
  const t = await r.text(); const j = t ? JSON.parse(t) : null;
  if (!r.ok) throw new ErroBanco(j?.code ?? String(r.status), j?.message ?? "Falha no banco");
  return j;
}
export const rpc = <T,>(nome: string, args: Record<string, unknown> = {}): Promise<T> => chama(`/rpc/vc_${nome}`, { method: "POST", body: JSON.stringify(args) });
const q = (f: Record<string, unknown>) => Object.entries(f).map(([k, v]) => `${k}=${v === null ? "is.null" : "eq." + encodeURIComponent(String(v))}`).join("&");
export const ler = <T = any,>(t: string, f: Record<string, unknown>, campos = "*"): Promise<T[]> => chama(`/vc_${t}?select=${campos}&${q(f)}`);
export const por = <T = any,>(t: string, linha: unknown, ignora = false): Promise<T[]> => chama(`/vc_${t}`, { method: "POST", body: JSON.stringify(linha), prefer: `return=representation${ignora ? ",resolution=ignore-duplicates" : ""}` });
export const muda = <T = any,>(t: string, f: Record<string, unknown>, d: unknown): Promise<T[]> => chama(`/vc_${t}?${q(f)}`, { method: "PATCH", body: JSON.stringify(d), prefer: "return=representation" });
export const tira = <T = any,>(t: string, f: Record<string, unknown>): Promise<T[]> => { if (!Object.keys(f).length) throw new Error("filtro vazio"); return chama(`/vc_${t}?${q(f)}`, { method: "DELETE", prefer: "return=representation" }); };
