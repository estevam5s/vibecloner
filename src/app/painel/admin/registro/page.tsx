import { Registro } from "@/components/painel/admin"; import { rpc } from "@/lib/db"; import { chefe } from "@/lib/guarda"; import type { Admin } from "@/lib/tipos";
export const metadata = { title: "Registro" };
export default async function P() { await chefe(); return <Registro l={(await rpc<Admin>("admin")).registro} />; }
