import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy-session";

const PROTECTED_PREFIXES = [
  "/admin",
  "/feed",
  "/garage",
  "/messages",
  "/notifications",
  "/settings",
  "/post/new",
  "/onboarding",
];

function buildCsp(supabaseUrl: string, isDev: boolean) {
  const supabaseOrigin = new URL(supabaseUrl).origin;
  const supabaseWsOrigin = supabaseOrigin.replace(/^http/, "ws");

  // Next.js inlines flight/hydration data in <script> tags on every request,
  // so a nonce-free CSP needs 'unsafe-inline' on script-src too (nonces would
  // work but force dynamic rendering on every route, which we don't want for
  // the public marketing/explore/community pages).
  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data: ${supabaseOrigin} https:`,
    `font-src 'self' data:`,
    `connect-src 'self' ${supabaseOrigin} ${supabaseWsOrigin}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if ((pathname === "/login" || pathname === "/signup") && user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const response = supabaseResponse;
  const isDev = process.env.NODE_ENV === "development";

  response.headers.set(
    "Content-Security-Policy",
    buildCsp(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", isDev)
  );
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self), payment=()"
  );
  response.headers.set("X-DNS-Prefetch-Control", "off");
  if (!isDev) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
