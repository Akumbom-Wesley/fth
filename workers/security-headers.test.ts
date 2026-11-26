import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, withSecurityHeaders } from "./security-headers";

describe("withSecurityHeaders", () => {
  it("adds every security header in production", () => {
    const res = withSecurityHeaders(new Response("ok"));
    for (const name of Object.keys(SECURITY_HEADERS)) {
      expect(res.headers.get(name)).toBe(SECURITY_HEADERS[name]);
    }
  });

  it("forbids framing and plugins", () => {
    const csp = withSecurityHeaders(new Response("ok")).headers.get("Content-Security-Policy");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("skips CSP and HSTS in dev", () => {
    const res = withSecurityHeaders(new Response("ok"), { dev: true });
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
    expect(res.headers.get("Strict-Transport-Security")).toBeNull();
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("keeps the original status and body", async () => {
    const res = withSecurityHeaders(new Response("missing", { status: 404 }));
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("missing");
  });

  it("does not override a header the route set itself", () => {
    const res = withSecurityHeaders(
      new Response("ok", { headers: { "Referrer-Policy": "no-referrer" } }),
    );
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
  });
});
