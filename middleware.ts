import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Main domains ng system mo (hindi white-label)
const MAIN_DOMAINS = [
  "swifftnet.site",
  "www.swifftnet.site",
  "localhost",
  "127.0.0.1",
];

// Mga routes na ALLOWED lang sa custom domain ng ISP owner
const ALLOWED_PREFIXES = [
  "/portal",
  "/reminder",
  "/receipt",
  "/invoices",
  "/invoice",
  "/si",
  "/soa",
  "/pay",
  "/apply",
  "/login",
  "/dashboard",
  "/api",
  "/_next",
  "/favicon.ico",
];

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  const { pathname } = req.nextUrl;

  // Kung main domain mo o Vercel preview URL, tuloy lang normally
  const isMainDomain =
    MAIN_DOMAINS.includes(host) || host.endsWith(".vercel.app");
  if (isMainDomain) {
    return NextResponse.next();
  }

  // Kung custom domain ng ISP owner:
  // 1. Ang root "/" ay diretsong i-rewrite sa "/portal" (o client portal)
  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/portal";
    return NextResponse.rewrite(url);
  }

  // 2. Payagan lang ang routes na connected sa ISP owner
  const isAllowed = ALLOWED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  if (isAllowed) {
    return NextResponse.next();
  }

  // 3. I-block / i-redirect ang ibang pages (tulad ng /vpn, /privacy, etc.) pabalik sa /portal
  const url = req.nextUrl.clone();
  url.pathname = "/portal";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};