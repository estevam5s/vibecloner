import type { Resumo, Tipo } from "./plano";
/** rgb(...) vira hexadecimal. Com transparência, fica como veio. */
export function hexa(c: string) { const m = /^rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?\)$/.exec(c); return m && (m[4] === undefined || m[4] === "1") ? "#" + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("") : c; }
/** Só cor única e visível: borda com quatro cores vem junta e não serve de amostra. */
export const sozinha = (c: string) => /^[a-z]+\([^()]*\)$/i.test(c) && !/^rgba\(.*, ?0\)$/.test(c);
export const familia = (f: string) => (f ?? "").split(",")[0].replace(/["']/g, "").trim();
export const visiveis = (r: Pick<Resumo, "cores">) => r.cores.filter((c) => sozinha(c.color));
const px = (s: string) => Math.round(parseFloat(s) * 100) / 100 || s; const lista = (r: Resumo): [string, Tipo][] => Object.entries({ ...r.tipos.titulos, corpo: r.tipos.corpo });
export function variaveis(r: Resumo, forma: "css" | "tailwind" | "json") {
  const c = visiveis(r).slice(0, 12).map((x, i) => [`cor-${i + 1}`, hexa(x.color)] as const), f = [...new Set(r.tipos.familias.map(familia).filter(Boolean))].slice(0, 4).map((x, i) => [i ? `fonte-${i + 1}` : "fonte-1", x] as const), t = lista(r);
  if (forma === "json") return JSON.stringify({ origem: r.url, cores: Object.fromEntries(c), fontes: Object.fromEntries(f), tipos: Object.fromEntries(t.map(([k, x]) => [k, { tamanho: x.fontSize, peso: x.fontWeight, linha: x.lineHeight, familia: familia(x.fontFamily) }])), quebras: r.pontos }, null, 2);
  if (forma === "tailwind") return `@theme {\n${[...c.map(([k, v]) => `  --color-${k}: ${v};`), ...f.map(([k, v]) => `  --font-${k}: "${v}";`), ...t.map(([k, x]) => `  --text-${k}: ${px(x.fontSize)}px;`)].join("\n")}\n}`;
  return `:root {\n${[...c.map(([k, v]) => `  --${k}: ${v};`), ...f.map(([k, v]) => `  --${k}: "${v}";`), ...t.map(([k, x]) => `  --texto-${k}: ${px(x.fontSize)}px;`)].join("\n")}\n}`;
}
