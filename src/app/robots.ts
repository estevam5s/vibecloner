import { SITE } from "@/lib/site";
export default function robots() { return { rules: { userAgent: "*", allow: "/", disallow: ["/painel", "/api/", "/comecar"] }, sitemap: SITE + "/sitemap.xml" }; }
