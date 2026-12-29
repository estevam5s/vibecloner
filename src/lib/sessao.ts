import "server-only";
import { createHash, randomBytes, scrypt as sc, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { por, rpc, tira } from "./db";
import type { Eu } from "./tipos";
const scrypt = promisify(sc) as (s: string, sal: Buffer, n: number) => Promise<Buffer>;
export const NOME = process.env.NODE_ENV === "production" && !process.env.SEM_HTTPS ? "__Host-vc" : "vc";
const DIAS = 30;
export const resumo = (t: string) => createHash("sha256").update(t).digest("hex");
export async function guardaSenha(s: string) { const sal = randomBytes(16); return `${sal.toString("hex")}:${(await scrypt(s.normalize("NFKC"), sal, 64)).toString("hex")}`; }
export async function confereSenha(s: string, g: string) { const [a, b] = (g.includes(":") ? g : "00:" + "00".repeat(64)).split(":"); const h = await scrypt(s.normalize("NFKC"), Buffer.from(a, "hex"), 64); return timingSafeEqual(h, Buffer.from(b, "hex")) && g.includes(":"); }
export async function abre(id: string) {
  const t = randomBytes(32).toString("base64url"); const ate = new Date(Date.now() + DIAS * 864e5); const h = await headers();
  await por("sessoes", { hash: resumo(t), usuario_id: id, expira_em: ate.toISOString(), aparelho: (h.get("user-agent") ?? "").slice(0, 160) });
  (await cookies()).set(NOME, t, { httpOnly: true, secure: NOME.startsWith("__"), sameSite: "lax", path: "/", expires: ate });
}
export async function hashAtual() { const t = (await cookies()).get(NOME)?.value; return t ? resumo(t) : null; }
export async function fecha() { const h = await hashAtual(); if (h) await tira("sessoes", { hash: h }); (await cookies()).delete(NOME); }
export const eu = cache(async (): Promise<Eu | null> => { const h = await hashAtual(); return h ? await rpc<Eu | null>("sessao", { p_hash: h }) : null; });
export async function ip() { const h = await headers(); return resumo((process.env.SAL ?? "") + (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local")).slice(0, 24); }
export const limite = (chave: string, max: number, seg: number) => rpc<boolean>("limite", { p_chave: chave, p_max: max, p_seg: seg });
