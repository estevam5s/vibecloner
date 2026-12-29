import type { Pedido, Resumo } from "./plano";
export const TERMOS = "2026-12-28", DIAS_PACOTE = 7;
export type Eu = { id: string; nome: string; email: string; pedido: Partial<Pedido>; admin: boolean; limite_dia: number; criado_em: string };
export type Estado = "andando" | "pronta" | "falhou" | "cancelada";
export type Item = { id: string; url: string; host: string; pasta_id: string | null; estado: Estado; etapa: string; pct: number; erro: string | null; titulo: string; bytes: number; imagens: number; segundos: number | null; favorita: boolean; pacote: boolean; criado_em: string; fim_em: string | null; expira_em: string | null; origem: string; base: string | null; estilo: string | null; fidelidade: number | null; cores: string[] | null; fontes: string[] | null; largura: string };
export type Captura = { id: string; url: string; host: string; pasta_id: string | null; opcoes: { largura: number; video: boolean; responsivo: boolean; paginas: number; rotas?: string[] }; pedido: Partial<Pedido>; estado: Estado; etapa: string; pct: number; erro: string | null; titulo: string; resumo: Resumo | null; arquivo: string | null; bytes: number; segundos: number | null; favorita: boolean; nota: string; criado_em: string; fim_em: string | null; expira_em: string | null };
export type Pasta = { id: string; nome: string };
export type Dia = { d: string; n: number; c: number };
export type Painel = { hoje: string; usadas: number; total: number; falhas: number; bytes: number; andando: string | null; fidelidade: number | null; segundos: number | null; dias: Dia[]; bases: { nome: string; valor: number }[]; avisos: { id: string; titulo: string; texto: string }[] };
export type Registro = { id: number; quem: string; acao: string; alvo: string | null; criado_em: string };
export type Admin = { hoje: string; pessoas: number; ativos: number; capturas: number; prontas: number; falhas: number; andando: number; bytes: number; pacotes: number; segundos: number | null; fidelidade: number | null; mensagens: number; dias: Dia[]; novos: { d: string; n: number }[]; erros: { erro: string; n: number }[]; hosts: { host: string; n: number; c: number }[]; registro: Registro[] };
/** Preenche os dias vazios até hoje. */
export function janela<T extends { d: string }>(l: T[], hoje: string, n: number, zero: Omit<T, "d">): T[] { const m = new Map(l.map((x) => [x.d, x])), b = Date.parse(hoje + "T12:00:00Z"); return Array.from({ length: n }, (_, i) => { const d = new Date(b - (n - 1 - i) * 864e5).toISOString().slice(0, 10); return m.get(d) ?? ({ d, ...zero } as T); }); }
export const peso = (b: number) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(b ? 1 : 0, Math.round(b / 1024)) + " KB");
