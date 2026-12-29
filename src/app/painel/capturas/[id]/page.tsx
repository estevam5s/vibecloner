import { notFound } from "next/navigation"; import { Detalhe } from "@/components/painel/detalhe"; import { uma } from "@/lib/captura"; import { UU } from "@/lib/chaveapi"; import { dentro } from "@/lib/guarda";
export const metadata = { title: "Captura" };
export default async function P({ params }: { params: Promise<{ id: string }> }) { const { id } = await params, e = await dentro(), c = UU.test(id) ? await uma(id, e.id) : null; if (!c) notFound(); const { usuario_id: _, ...x } = c; return <Detalhe key={c.estado} c={x} />; }
