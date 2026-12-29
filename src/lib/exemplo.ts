import bruto from "./exemplo.json"; import type { Resumo } from "./plano";
export const R = bruto as unknown as Resumo; const h = R.tipos.titulos.h1;
export const n = (x: number) => x.toLocaleString("pt-BR");
export const EX = { host: new URL(R.url).host, nos: R.n.nos, arquivos: R.arquivos.length, fidelidade: R.fidelidade ?? 0, h1: { tam: Math.round(parseFloat(h.fontSize)) + " px", peso: h.fontWeight, linha: Math.round(parseFloat(h.lineHeight)) + " px", familia: h.fontFamily.split(",")[0] } };
