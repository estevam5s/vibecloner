import "server-only"; import { createReadStream } from "node:fs"; import fs from "node:fs/promises"; import { Readable } from "node:stream"; import path from "node:path"; import { ler, muda, rpc } from "./db";
/** Pacotes e imagens ficam numa pasta do servidor (PASTA_LOCAL). O que foi capturado antes de 02/01/2027 ainda está no Storage, e é lido de lá até vencer. */
const B = "vibecloner", raiz = () => process.env.BANCO_URL!.replace(/\/rest\/v1\/?$/, "/storage/v1"), cab = () => ({ authorization: `Bearer ${process.env.BANCO_JWT}`, apikey: process.env.BANCO_ANON ?? "" }), local = () => process.env.PASTA_LOCAL;
export async function guarda(nome: string, dados: Uint8Array, tipo: string) {
  if (local()) { const f = path.join(local()!, nome); await fs.mkdir(path.dirname(f), { recursive: true }); return fs.writeFile(f, dados); }
  for (let i = 0; ; i++) { const r = await fetch(`${raiz()}/object/${B}/${nome}`, { method: "POST", headers: { ...cab(), "content-type": tipo, "x-upsert": "true", "cache-control": "3600" }, body: Buffer.from(dados), signal: AbortSignal.timeout(60000) }).catch((e) => e as Error); if (r instanceof Response && r.ok) return; if (i === 2) throw new Error("storage " + (r instanceof Response ? r.status + " " + (await r.text()).slice(0, 120) : r.message)); await new Promise((k) => setTimeout(k, 700 * (i + 1))); }
}
export async function pega(nome: string): Promise<{ corpo: BodyInit; tam?: string } | null> {
  if (local()) { const f = path.join(local()!, nome), i = await fs.stat(f).catch(() => null); if (i) return { corpo: Readable.toWeb(createReadStream(f)) as unknown as BodyInit, tam: String(i.size) }; if (!process.env.BANCO_JWT) return null; }
  const r = await fetch(`${raiz()}/object/authenticated/${B}/${nome}`, { headers: cab(), cache: "no-store", signal: AbortSignal.timeout(20000) }); return r.ok && r.body ? { corpo: r.body, tam: r.headers.get("content-length") ?? undefined } : null;
}
/** Endereço que vale dois minutos, para o arquivo sair direto da VPS. */
export async function assina(nome: string, baixar: string) {
  if (local()) return null; const r = await fetch(`${raiz()}/object/sign/${B}/${nome}`, { method: "POST", headers: { ...cab(), "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 120 }), cache: "no-store", signal: AbortSignal.timeout(9000) }); if (!r.ok) return null;
  return `${raiz()}${(await r.json()).signedURL}&download=${encodeURIComponent(baixar)}`;
}
export async function apaga(nomes: string[]) {
  if (!nomes.length) return; if (local()) { const fora: string[] = []; for (const n of nomes) { const f = path.join(local()!, n); if (await fs.stat(f).catch(() => null)) await fs.rm(f, { force: true }); else fora.push(n); } await fs.rmdir(path.join(local()!, path.dirname(nomes[0]))).catch(() => {}); if (!fora.length || !process.env.BANCO_JWT) return; nomes = fora; }
  const r = await fetch(`${raiz()}/object/${B}`, { method: "DELETE", headers: { ...cab(), "content-type": "application/json" }, body: JSON.stringify({ prefixes: nomes }), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("storage " + r.status);
}
type C = { id: string; usuario_id: string; arquivo: string | null; imagens?: string[] | null };
export const nomes = (c: C) => [...(c.arquivo ? [c.arquivo] : []), ...(c.imagens ?? []).map((n) => `${c.usuario_id}/${c.id}/${n}`)];
export async function apagaDe(f: Record<string, unknown>) { const l = await ler("capturas", f, "id,usuario_id,arquivo,resumo->telas"); for (const c of l) await apaga(nomes({ ...c, imagens: (c.telas ?? []).map((t: { nome: string }) => t.nome) })); }
/** O pacote dura sete dias. O resumo, o prompt e a primeira foto continuam. */
export async function limpa() { const l = await rpc<C[]>("vencidas"); for (const c of l) { await apaga(nomes({ ...c, imagens: (c.imagens ?? []).filter((n) => n !== "checkpoint-000.jpg") })); await muda("capturas", { id: c.id }, { arquivo: null, bytes: 0, imagens: 1 }); } return l.length; }
