import "server-only"; import { notFound, redirect } from "next/navigation"; import { eu } from "./sessao";
export async function dentro() { const e = await eu(); if (!e) redirect("/entrar"); return e; }
export async function chefe() { const e = await dentro(); if (!e.admin) notFound(); return e; }
