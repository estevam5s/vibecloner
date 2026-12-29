import type { NextConfig } from "next";
const M = "https://sistemas.estevamsouza.com.br", B = "https://banco.estevamsouza.com.br", dev = process.env.NODE_ENV === "development";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} ${M}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self' blob:", `connect-src 'self' ${M} ${B}${dev ? " ws:" : ""}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join("; ");
const NAVEGADOR = ["./node_modules/@sparticuz/chromium/**", "./node_modules/playwright-core/**"];
export default {
  poweredByHeader: false,
  // O navegador da captura vai inteiro para as funções que o usam.
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  outputFileTracingIncludes: { "/api/\\[acao\\]": NAVEGADOR, "/api/v1/capturas": NAVEGADOR },
  async headers() { return [{ source: "/:p*", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] }, { source: "/(fonts|img|exemplo)/:p*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }]; },
  async redirects() { return [["/login", "/entrar"], ["/register", "/cadastro"], ["/dashboard", "/painel"], ["/docs", "/api-docs"]].map(([source, destination]) => ({ source, destination, permanent: true })); },
} satisfies NextConfig;
