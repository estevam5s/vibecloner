export async function chama<T = Record<string, unknown>>(acao: string, d: object = {}): Promise<T> {
  let r: Response; try { r = await fetch("/api/" + acao, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) }); } catch { throw new Error("Sem conexão. Confira a internet."); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && location.pathname.startsWith("/painel")) location.href = "/entrar";
  if (!r.ok) throw new Error(j.erro ?? "Algo deu errado. Tente de novo."); return j as T;
}
