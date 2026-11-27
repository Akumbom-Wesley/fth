/**
 * Cookie helpers. The "__Host-" prefix makes browsers refuse the cookie unless
 * it is Secure, has Path=/ and no Domain, so no subdomain can set or read it.
 */
export const SESSION_COOKIE = "__Host-fth_session";
export const OAUTH_COOKIE = "__Host-fth_oauth";

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}

export function setCookie(name: string, value: string, maxAgeSeconds: number): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
  ].join("; ");
}

export function clearCookie(name: string): string {
  return setCookie(name, "", 0);
}
