import { randomBytes, randomInt } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { ErroBanco, ler, muda, por, rpc, tira } from "@/lib/db";
import { apaga, apagaDe, limpa, nomes } from "@/lib/arquivos";
import { inicia, pedido, Recusa, uma } from "@/lib/captura";
import { abre, confereSenha, eu as quem, fecha, guardaSenha, hashAtual, ip, limite, resumo } from "@/lib/sessao";
import { TERMOS, type Eu } from "@/lib/tipos";
export const dynamic = "force-dynamic", maxDuration = 300;
type D = Record<string, unknown>;
class Aviso extends Error { constructor(m: string, public st = 400) { super(m); } }
const R = (x: unknown, status = 200) => NextResponse.json(x ?? {}, { status, headers: { "cache-control": "no-store" } });
const UU = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const id = (v: unknown) => { if (typeof v !== "string" || !UU.test(v)) throw new Aviso("Item não encontrado.", 404); return v; };
const txt = (v: unknown, nome: string, max: number, min = 1) => { const s = typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : ""; if (s.length < min) throw new Aviso(min > 1 ? `${nome}: escreva pelo menos ${min} caracteres.` : `Preencha: ${nome.toLowerCase()}.`); if (s.length > max) throw new Aviso(`${nome}: o limite é ${max} caracteres.`); return s; };
const num = (v: unknown, a: number, b: number, nome: string) => { const n = Number(v); if (!Number.isInteger(n) || n < a || n > b) throw new Aviso(`${nome}: use um número de ${a} a ${b}.`); return n; };
const pode = async (chave: string, max: number, seg: number, m = "Muitas tentativas. Espere um pouco e tente de novo.") => { if (!(await limite(chave, max, seg))) throw new Aviso(m, 429); };
const email = (v: unknown) => { const s = String(v ?? "").trim().toLowerCase(); if (!/^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/.test(s) || s.length > 160) throw new Aviso("Confira o e-mail."); return s; };
const senhaNova = (v: unknown) => { const s = String(v ?? ""); if (s.length < 10) throw new Aviso("A senha precisa de pelo menos 10 caracteres."); if (s.length > 200) throw new Aviso("Senha longa demais."); if (/^(.)\1+$/.test(s) || /^(1234567890|senha12345|password)/i.test(s)) throw new Aviso("Essa senha é fácil de adivinhar. Escolha outra."); return s; };
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const sorteia = (n: number) => Array.from({ length: n }, () => LETRAS[randomInt(LETRAS.length)]).join("");
const novoCodigo = () => [sorteia(5), sorteia(5), sorteia(5), sorteia(5)].join("-");
const limpaCodigo = (v: unknown) => String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(.{5})(?=.)/g, "$1-");
const anota = (e: Eu, acao: string, alvo?: string) => por("registro", { quem: e.nome, acao, alvo: alvo ?? null });
const host = (v: unknown) => { const s = String(v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/:?#]/)[0]; if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) || s.length > 190) throw new Aviso("Escreva só o domínio, como exemplo.com.br."); return s; };

const abertas: Record<string, (d: D) => Promise<unknown>> = {
  async cadastro(d) {
    if (d.empresa_site) return { ok: true };
    await pode("cad:" + (await ip()), 6, 3600);
    const nome = txt(d.nome, "Nome", 60, 2), e = email(d.email), s = senhaNova(d.senha);
    if (d.aceite !== true) throw new Aviso("É preciso aceitar os termos e a política de privacidade.");
    if (d.idade !== true) throw new Aviso("Confirme que você tem 18 anos ou mais.");
    const codigo = novoCodigo();
    try { const [u] = await por("usuarios", { nome, email: e, senha: await guardaSenha(s), codigo: await guardaSenha(codigo), aceite_versao: TERMOS }); await abre(u.id); return { ok: true, codigo }; }
    catch (x) { if (x instanceof ErroBanco && x.codigo === "23505") throw new Aviso("Não foi possível criar a conta com esses dados. Se você já tem uma, entre.", 409); throw x; }
  },
  async entrar(d) {
    const e = String(d.email ?? "").trim().toLowerCase().slice(0, 160), i = await ip(); await pode("ent:" + i, 20, 900); await pode("ent:" + e, 8, 900);
    const [u] = await ler("usuarios", { email: e }, "id,senha,bloqueado");
    if (!(await confereSenha(String(d.senha ?? "").slice(0, 200), u?.senha ?? "")) || !u) throw new Aviso("E-mail ou senha não conferem.", 401);
    if (u.bloqueado) throw new Aviso("Esta conta está suspensa. Escreva pela página de contato.", 403);
    await abre(u.id); return { ok: true };
  },
  async recuperar(d) {
    const e = String(d.email ?? "").trim().toLowerCase().slice(0, 160); await pode("rec:" + (await ip()), 8, 3600); await pode("rec:" + e, 5, 3600);
    const s = senhaNova(d.senha), [u] = await ler("usuarios", { email: e }, "id,codigo,bloqueado");
    if (!(await confereSenha(limpaCodigo(d.codigo), u?.codigo ?? "")) || !u || u.bloqueado) throw new Aviso("E-mail ou código não conferem.", 401);
    const codigo = novoCodigo(); await muda("usuarios", { id: u.id }, { senha: await guardaSenha(s), codigo: await guardaSenha(codigo) }); await tira("sessoes", { usuario_id: u.id }); await abre(u.id); return { ok: true, codigo };
  },
  async sair() { await fecha(); return { ok: true }; },
  async contato(d) {
    if (d.empresa_site) return { ok: true };
    await pode("msg:" + (await ip()), 4, 3600);
    await por("mensagens", { nome: txt(d.nome, "Nome", 60, 2), email: email(d.email), assunto: txt(d.assunto, "Assunto", 80, 3), texto: txt(d.texto, "Mensagem", 3000, 10) }); return { ok: true };
  },
};
const fechadas: Record<string, (d: D, e: Eu) => Promise<unknown>> = {
  async capturar(d, e) { await pode("cap:" + e.id, 30, 3600); return { id: await inicia(e, d, "painel") }; },
  lista: (_, e) => rpc("lista", { eu: e.id }),
  async captura(d, e) { const c = await uma(id(d.id), e.id); if (!c) throw new Aviso("Captura não encontrada.", 404); return d.curta ? { estado: c.estado, etapa: c.etapa, pct: c.pct, erro: c.erro } : c; },
  async cancelar(d, e) { const [c] = await muda("capturas", { id: id(d.id), usuario_id: e.id, estado: "andando" }, { estado: "cancelada", etapa: "Cancelada", fim_em: new Date().toISOString() }); if (!c) throw new Aviso("Esta captura já terminou.", 409); return { ok: true }; },
  async ajustar(d, e) {
    const m: Record<string, unknown> = {}; if (typeof d.favorita === "boolean") m.favorita = d.favorita; if (typeof d.nota === "string") { if (d.nota.length > 2000) throw new Aviso("Nota: o limite é 2.000 caracteres."); m.nota = d.nota.trim(); } if (d.pedido) m.pedido = pedido(d.pedido);
    if ("pasta" in d) { if (d.pasta) { const [p] = await ler("pastas", { id: id(d.pasta), usuario_id: e.id }, "id"); if (!p) throw new Aviso("Pasta não encontrada.", 404); m.pasta_id = p.id; } else m.pasta_id = null; }
    if (!Object.keys(m).length) throw new Aviso("Nada para mudar."); if (!(await muda("capturas", { id: id(d.id), usuario_id: e.id }, m)).length) throw new Aviso("Captura não encontrada.", 404); return { ok: true };
  },
  async apagar(d, e) { const c = await uma(id(d.id), e.id); if (!c) throw new Aviso("Captura não encontrada.", 404); await tira("capturas", { id: c.id, usuario_id: e.id }); await apaga(nomes({ ...c, imagens: (c.resumo?.telas ?? []).map((t: { nome: string }) => t.nome) })).catch(() => {}); return { ok: true }; },
  async pasta(d, e) { if ((await ler("pastas", { usuario_id: e.id }, "id")).length >= 40) throw new Aviso("O limite é de 40 pastas."); try { const [p] = await por("pastas", { usuario_id: e.id, nome: txt(d.nome, "Nome da pasta", 40) }); return { id: p.id }; } catch (x) { if (x instanceof ErroBanco && x.codigo === "23505") throw new Aviso("Já existe uma pasta com esse nome.", 409); throw x; } },
  async apagar_pasta(d, e) { if (!(await tira("pastas", { id: id(d.id), usuario_id: e.id })).length) throw new Aviso("Pasta não encontrada.", 404); return { ok: true }; },
  async chave(d, e) { await pode("cha:" + e.id, 10, 86400); if ((await ler("chaves", { usuario_id: e.id }, "id")).length >= 5) throw new Aviso("O limite é de cinco chaves. Apague uma antes."); const k = "vc_" + randomBytes(24).toString("base64url"); await por("chaves", { usuario_id: e.id, nome: txt(d.nome, "Nome da chave", 40, 2), hash: resumo(k), fim: k.slice(-4) }); return { chave: k }; },
  async apagar_chave(d, e) { if (!(await tira("chaves", { id: id(d.id), usuario_id: e.id })).length) throw new Aviso("Chave não encontrada.", 404); return { ok: true }; },
  async conta(d, e) { await muda("usuarios", { id: e.id }, { nome: txt(d.nome, "Nome", 60, 2), pedido: pedido({ alvo: d.alvo, modo: d.modo, marca: d.marca, notas: d.notas }) }); return { ok: true }; },
  async senha(d, e) { await pode("sen:" + e.id, 6, 3600); const [u] = await ler("usuarios", { id: e.id }, "senha"); if (!(await confereSenha(String(d.atual ?? "").slice(0, 200), u.senha))) throw new Aviso("A senha atual não confere.", 403); await muda("usuarios", { id: e.id }, { senha: await guardaSenha(senhaNova(d.nova)) }); const h = await hashAtual(); for (const s of await ler("sessoes", { usuario_id: e.id }, "hash")) if (s.hash !== h) await tira("sessoes", { hash: s.hash }); return { ok: true }; },
  async codigo(d, e) { await pode("cod:" + e.id, 6, 3600); const [u] = await ler("usuarios", { id: e.id }, "senha"); if (!(await confereSenha(String(d.senha ?? "").slice(0, 200), u.senha))) throw new Aviso("A senha não confere.", 403); const codigo = novoCodigo(); await muda("usuarios", { id: e.id }, { codigo: await guardaSenha(codigo) }); return { codigo }; },
  async sessoes(_, e) { const h = await hashAtual(); return (await ler("sessoes", { usuario_id: e.id })).map((s) => ({ id: s.hash.slice(0, 16), aparelho: s.aparelho, criado_em: s.criado_em, esta: s.hash === h })); },
  async encerrar(d, e) { for (const s of await ler("sessoes", { usuario_id: e.id }, "hash")) if (s.hash.slice(0, 16) === d.id) await tira("sessoes", { hash: s.hash }); return { ok: true }; },
  meus_dados: (_, e) => rpc("exporta", { eu: e.id }),
  async apagar_conta(d, e) { await pode("apg:" + e.id, 5, 3600); const [u] = await ler("usuarios", { id: e.id }, "senha"); if (!(await confereSenha(String(d.senha ?? "").slice(0, 200), u.senha))) throw new Aviso("A senha não confere.", 403); await apagaDe({ usuario_id: e.id }).catch((x) => console.error("arquivos da conta", x.message)); await tira("usuarios", { id: e.id }); await fecha(); return { ok: true }; },
};
const admin: Record<string, (d: D, e: Eu) => Promise<unknown>> = {
  adm: () => rpc("admin"),
  adm_pessoas: (d) => rpc("pessoas", { p_busca: d.busca ? String(d.busca).replace(/[%_\\]/g, "").slice(0, 60) : null }),
  async adm_suspender(d, e) { const u = id(d.id); if (u === e.id) throw new Aviso("Você não pode suspender a si."); const [x] = await muda("usuarios", { id: u }, { bloqueado: d.on === true }); if (!x) throw new Aviso("Pessoa não encontrada.", 404); if (d.on === true) await tira("sessoes", { usuario_id: u }); await anota(e, d.on === true ? "suspendeu a conta" : "liberou a conta", x.nome); return { ok: true }; },
  async adm_limite(d, e) { const [x] = await muda("usuarios", { id: id(d.id) }, { limite_dia: num(d.limite, 0, 100, "Limite por dia") }); if (!x) throw new Aviso("Pessoa não encontrada.", 404); await anota(e, `mudou o limite diário para ${x.limite_dia}`, x.nome); return { ok: true }; },
  adm_capturas: (d) => rpc("todas", { p_estado: ["andando", "pronta", "falhou", "cancelada"].includes(String(d.estado)) ? d.estado : null, p_busca: d.busca ? String(d.busca).replace(/[%_\\]/g, "").slice(0, 60) : null }),
  async adm_apagar_captura(d, e) { const [c] = await ler("capturas", { id: id(d.id) }); if (!c) throw new Aviso("Captura não encontrada.", 404); await tira("capturas", { id: c.id }); await apaga(nomes({ ...c, imagens: (c.resumo?.telas ?? []).map((t: { nome: string }) => t.nome) })).catch(() => {}); await anota(e, "apagou a captura de", c.host); return { ok: true }; },
  async adm_limpar(_, e) { const n = await limpa(); await anota(e, `limpou ${n} pacotes vencidos`); return { n }; },
  adm_bloqueios: () => ler("bloqueios", {}).then((l) => l.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))),
  async adm_bloquear(d, e) { const h = host(d.dominio); await por("bloqueios", { dominio: h, motivo: String(d.motivo ?? "").trim().slice(0, 200) }, true); await anota(e, "bloqueou o domínio", h); return { ok: true }; },
  async adm_desbloquear(d, e) { const h = host(d.dominio); await tira("bloqueios", { dominio: h }); await anota(e, "liberou o domínio", h); return { ok: true }; },
  adm_mensagens: () => ler("mensagens", {}).then((l) => l.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))),
  async adm_lida(d) { await muda("mensagens", { id: id(d.id) }, { lida: d.on === true }); return { ok: true }; },
  async adm_apagar_mensagem(d, e) { const [m] = await tira("mensagens", { id: id(d.id) }); if (m) await anota(e, "apagou uma mensagem", m.assunto); return { ok: true }; },
  adm_avisos: () => ler("avisos", {}).then((l) => l.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))),
  async adm_aviso(d, e) { const m = { titulo: txt(d.titulo, "Título", 80, 3), texto: txt(d.texto, "Texto", 600, 3) }; await por("avisos", m); await anota(e, "publicou o aviso", m.titulo); return { ok: true }; },
  async adm_aviso_ativo(d, e) { const [a] = await muda("avisos", { id: id(d.id) }, { ativo: d.on === true }); if (a) await anota(e, d.on === true ? "ligou o aviso" : "desligou o aviso", a.titulo); return { ok: true }; },
  async adm_apagar_aviso(d, e) { const [a] = await tira("avisos", { id: id(d.id) }); if (a) await anota(e, "apagou o aviso", a.titulo); return { ok: true }; },
};
const tem = (o: object, k: string) => Object.hasOwn(o, k);
export async function POST(req: NextRequest, { params }: { params: Promise<{ acao: string }> }) {
  try {
    const { acao } = await params, origem = req.headers.get("origin");
    if (!origem || new URL(origem).host !== req.headers.get("host")) throw new Aviso("Origem não permitida.", 403);
    if (Number(req.headers.get("content-length") ?? 0) > 60_000) throw new Aviso("Conteúdo grande demais.", 413);
    const d = (await req.json().catch(() => ({}))) as D; if (!d || typeof d !== "object" || Array.isArray(d)) throw new Aviso("Pedido inválido.");
    if (tem(abertas, acao)) return R(await abertas[acao](d));
    if (!tem(fechadas, acao) && !tem(admin, acao)) throw new Aviso("Não encontrado.", 404);
    const e = await quem(); if (!e) throw new Aviso("Entre na sua conta.", 401);
    if (tem(admin, acao)) { if (!e.admin) throw new Aviso("Área da administração.", 403); return R(await admin[acao](d, e)); }
    return R(await fechadas[acao](d, e));
  } catch (x) {
    if (x instanceof Aviso || x instanceof Recusa) return R({ erro: x.message }, x.st);
    console.error("api", x instanceof Error ? x.message : x);
    return R({ erro: "Não foi possível falar com o banco agora. Tente de novo em instantes." }, 503);
  }
}
