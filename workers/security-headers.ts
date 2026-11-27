/**
 * Security headers applied to every response (ADR 0012: security first).
 *
 * Scripts: only our own files, plus inline scripts carrying this request's
 * nonce. Styles still allow inline because of style attributes; that is a much
 * lower risk than inline scripts.
 */
export function buildCsp(nonce?: string): string {
  const scriptSrc = nonce ? `script-src 'self' 'nonce-${nonce}'` : "script-src 'self'";
  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://i.ytimg.com",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export const STATIC_SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/** Team and sign-in pages are never cached or indexed. */
const PRIVATE_PREFIXES = ["/admin", "/auth"];

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function withPrivateHeaders(request: Request, response: Response): Response {
  if (!isPrivatePath(new URL(request.url).pathname)) return response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function withSecurityHeaders(
  response: Response,
  { dev = false, nonce }: { dev?: boolean; nonce?: string } = {},
): Response {
  const headers = new Headers(response.headers);
  const all: Record<string, string> = {
    "Content-Security-Policy": buildCsp(nonce),
    ...STATIC_SECURITY_HEADERS,
  };
  for (const [name, value] of Object.entries(all)) {
    // Vite's dev server injects its own inline scripts; skip CSP and HSTS locally.
    if (dev && (name === "Content-Security-Policy" || name === "Strict-Transport-Security")) {
      continue;
    }
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
