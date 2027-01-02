/** Relógio próprio: apaga os pacotes vencidos a cada seis horas. */
export async function register() { if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.BANCO_URL || process.env.SEM_ROTINAS) return; const { limpa } = await import("./lib/arquivos"); const k = () => limpa().catch((e) => console.error("limpeza", String(e).slice(0, 200))); setTimeout(k, 60000); setInterval(k, 6 * 36e5); }
