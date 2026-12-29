import { lookup } from "node:dns/promises"; import http from "node:http"; import net from "node:net";
/** Só endereço público. Tudo que o navegador pede passa por aqui, inclusive redirecionamento e WebSocket. */
export function publico(ip: string): boolean {
  if (net.isIPv4(ip)) { const [a, b, c] = ip.split(".").map(Number); return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113)); }
  if (!net.isIPv6(ip)) return false;
  // Só 2000::/3, fora 6to4, Teredo e documentação, que podem embutir um endereço interno.
  const p = ip.toLowerCase().split(":"), h = parseInt(p[0] || "0", 16), h2 = parseInt(p[1] || "0", 16);
  return h >= 0x2000 && h <= 0x3fff && h !== 0x2002 && !(h === 0x2001 && (h2 === 0 || h2 === 0xdb8));
}
export async function resolve(host: string): Promise<string> {
  const h = host.replace(/^\[|\]$/g, ""); if (net.isIP(h)) { if (!publico(h)) throw new Error("endereço interno"); return h; }
  if (!h.includes(".") || /\.(local|internal|localhost|lan|home|corp|arpa)$/i.test(h)) throw new Error("endereço interno");
  const l = await lookup(h, { all: true }); if (!l.length || l.some((x) => !publico(x.address))) throw new Error("endereço interno");
  return (l.find((x) => x.family === 4) ?? l[0]).address;
}
const PORTAS = new Set([80, 443, 8080, 8443]);
/** Proxy local do navegador: resolve o nome uma vez, confere e conecta no IP conferido. Sem isso, o DNS poderia mudar entre a checagem e o uso. */
export async function proxy(teto: number) {
  let bytes = 0; const soquetes = new Set<net.Socket>(), barrados = new Set<string>();
  const guarda = (s: net.Socket) => { soquetes.add(s); s.on("close", () => soquetes.delete(s)); s.on("error", () => s.destroy()); return s; };
  const conta = (n: number) => { bytes += n; return bytes <= teto; };
  const srv = http.createServer(async (q, r) => {
    try { const u = new URL(q.url!); const porta = Number(u.port || 80); if (u.protocol !== "http:" || !PORTAS.has(porta)) throw new Error("porta"); const ip = await resolve(u.hostname);
      const { "proxy-connection": _, "proxy-authorization": __, ...h } = q.headers; const s = http.request({ host: ip, port: porta, path: u.pathname + u.search, method: q.method, headers: { ...h, host: u.host }, timeout: 20000 }, (o) => { r.writeHead(o.statusCode ?? 502, o.headers); o.on("data", (b: Buffer) => { if (!conta(b.length)) { o.destroy(); r.destroy(); } }); o.pipe(r); o.on("error", () => r.destroy()); });
      s.on("error", () => { if (!r.headersSent) r.writeHead(502); r.end(); }); s.on("timeout", () => s.destroy()); q.pipe(s);
    } catch { try { barrados.add(new URL(q.url!).host); } catch {} r.writeHead(403); r.end(); }
  });
  srv.on("connection", guarda);
  srv.on("connect", async (q, c: net.Socket, resto: Buffer) => {
    guarda(c); const m = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(q.url ?? "");
    try { if (!m || !PORTAS.has(Number(m[2]))) throw new Error("porta"); const ip = await resolve(m[1]); const s = guarda(net.connect(Number(m[2]), ip, () => { c.write("HTTP/1.1 200 OK\r\n\r\n"); if (resto.length) s.write(resto); s.pipe(c); c.pipe(s); })); s.on("data", (b) => { if (!conta(b.length)) { s.destroy(); c.destroy(); } }); s.setTimeout(30000, () => s.destroy()); s.on("close", () => c.destroy()); c.on("close", () => s.destroy()); }
    catch { if (m) barrados.add(m[1]); c.end("HTTP/1.1 403 Forbidden\r\n\r\n"); }
  });
  await new Promise<void>((k) => srv.listen(0, "127.0.0.1", k));
  return { url: `http://127.0.0.1:${(srv.address() as net.AddressInfo).port}`, barrados, get bytes() { return bytes; }, fecha: () => { for (const s of soquetes) s.destroy(); srv.close(); } };
}
