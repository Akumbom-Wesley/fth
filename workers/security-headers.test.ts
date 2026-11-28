import { describe, expect, it } from "vitest";
import {
  buildCsp,
  isPrivatePath,
  STATIC_SECURITY_HEADERS,
  withPrivateHeaders,
  withSecurityHeaders,
} from "./security-headers";

describe("private pages", () => {
  it("knows which paths are private", () => {
    expect(isPrivatePath("/admin")).toBe(true);
    expect(isPrivatePath("/admin/audit")).toBe(true);
    expect(isPrivatePath("/auth/sign-in")).toBe(true);
    expect(isPrivatePath("/administrator")).toBe(false);
    expect(isPrivatePath("/")).toBe(false);
    expect(isPrivatePath("/fr")).toBe(false);
  });

  it("treats applicants' private links as private, and nothing else under /a", () => {
    expect(isPrivatePath("/a/abc123")).toBe(true);
    expect(isPrivatePath("/fr/a/abc123")).toBe(true);
    expect(isPrivatePath("/r/abc123")).toBe(true);
    expect(isPrivatePath("/fr/r/abc123")).toBe(true);
    expect(isPrivatePath("/reviews")).toBe(false);
    expect(isPrivatePath("/about")).toBe(false);
    expect(isPrivatePath("/fr/about")).toBe(false);
  });

  it("private links send no referrer", () => {
    const res = withPrivateHeaders(new Request("https://x/fr/a/abc"), new Response("ok"));
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    const admin = withPrivateHeaders(new Request("https://x/admin"), new Response("ok"));
    expect(admin.headers.get("Referrer-Policy")).toBeNull();
  });

  it("marks private pages no-store and noindex", () => {
    const res = withPrivateHeaders(new Request("https://x/admin"), new Response("ok"));
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("leaves public pages alone", () => {
    const res = withPrivateHeaders(new Request("https://x/"), new Response("ok"));
    expect(res.headers.get("X-Robots-Tag")).toBeNull();
  });
});

describe("withSecurityHeaders", () => {
  it("adds every static security header", () => {
    const res = withSecurityHeaders(new Response("ok"), { nonce: "abc" });
    for (const name of Object.keys(STATIC_SECURITY_HEADERS)) {
      expect(res.headers.get(name)).toBe(STATIC_SECURITY_HEADERS[name]);
    }
  });

  it("allows inline scripts only with the request nonce", () => {
    const csp = withSecurityHeaders(new Response("ok"), { nonce: "abc123" }).headers.get(
      "Content-Security-Policy",
    );
    expect(csp).toContain("script-src 'self' 'nonce-abc123'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });

  it("blocks all inline scripts when there is no nonce", () => {
    expect(buildCsp()).toContain("script-src 'self';");
  });

  it("forbids framing and plugins", () => {
    const csp = buildCsp("x");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("skips CSP and HSTS in dev", () => {
    const res = withSecurityHeaders(new Response("ok"), { dev: true, nonce: "x" });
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
