import { describe, expect, it } from "vitest";
import { clearCookie, readCookie, SESSION_COOKIE, setCookie } from "./cookies";
import { base64url, base64urlDecode, randomToken, sha256 } from "./crypto";
import { finishGoogleSignIn, GoogleSignInError, readIdToken, startGoogleSignIn } from "./google";
import { safeReturnTo } from "./return-to";

const CLIENT_ID = "client-123.apps.googleusercontent.com";
const config = { clientId: CLIENT_ID, clientSecret: "secret", redirectUri: "https://x/cb" };

function idToken(claims: Record<string, unknown>) {
  const enc = (o: object) => base64url(new TextEncoder().encode(JSON.stringify(o)));
  return `${enc({ alg: "RS256" })}.${enc(claims)}.sig`;
}

const goodClaims = {
  iss: "https://accounts.google.com",
  aud: CLIENT_ID,
  exp: Date.now() / 1000 + 300,
  email: "Akumbom@Example.com",
  email_verified: true,
  name: "Akumbom",
};

describe("crypto", () => {
  it("makes long, unique, URL-safe tokens", () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(a);
  });

  it("hashes consistently", async () => {
    expect(await sha256("x")).toBe(await sha256("x"));
    expect(await sha256("x")).not.toBe(await sha256("y"));
  });

  it("round-trips base64url", () => {
    expect(base64urlDecode(base64url(new TextEncoder().encode("héllo")))).toBe("héllo");
  });
});

describe("cookies", () => {
  it("reads a cookie by name", () => {
    const req = new Request("https://x", {
      headers: { Cookie: `a=1; ${SESSION_COOKIE}=tok; b=2` },
    });
    expect(readCookie(req, SESSION_COOKIE)).toBe("tok");
    expect(readCookie(req, "missing")).toBeNull();
  });

  it("sets secure, http-only, lax cookies", () => {
    const c = setCookie(SESSION_COOKIE, "v", 60);
    for (const part of ["Secure", "HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=60"]) {
      expect(c).toContain(part);
    }
    expect(clearCookie(SESSION_COOKIE)).toContain("Max-Age=0");
  });
});

describe("Google sign-in", () => {
  it("starts with state and a PKCE challenge, asking only for name and email", async () => {
    const start = await startGoogleSignIn(config);
    const url = new URL(start.url);
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("state")).toBe(start.state);
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).not.toBe(start.codeVerifier);
    expect(url.searchParams.get("scope")).toBe("openid email profile");
  });

  it("accepts a valid ID token and lowercases the email", () => {
    expect(readIdToken(idToken(goodClaims), CLIENT_ID)).toEqual({
      email: "akumbom@example.com",
      name: "Akumbom",
    });
  });

  it.each([
    ["wrong issuer", { iss: "https://evil.example" }],
    ["wrong audience", { aud: "someone-else" }],
    ["expired", { exp: Date.now() / 1000 - 10 }],
    ["unverified email", { email_verified: false }],
  ])("rejects a token with %s", (_, override) => {
    expect(() => readIdToken(idToken({ ...goodClaims, ...override }), CLIENT_ID)).toThrow(
      GoogleSignInError,
    );
  });

  it("fails cleanly when Google rejects the code", async () => {
    const fakeFetch = (async () => new Response("bad", { status: 400 })) as typeof fetch;
    await expect(finishGoogleSignIn(config, "code", "verifier", fakeFetch)).rejects.toThrow(
      GoogleSignInError,
    );
  });

  it("returns the identity after a good exchange", async () => {
    const fakeFetch = (async () =>
      Response.json({ id_token: idToken(goodClaims) })) as typeof fetch;
    await expect(finishGoogleSignIn(config, "code", "verifier", fakeFetch)).resolves.toEqual({
      email: "akumbom@example.com",
      name: "Akumbom",
    });
  });
});

describe("safeReturnTo", () => {
  it("only allows paths inside the admin area", () => {
    expect(safeReturnTo("/admin/design")).toBe("/admin/design");
    expect(safeReturnTo("/admin")).toBe("/admin");
    expect(safeReturnTo("https://evil.example/admin")).toBe("/admin");
    expect(safeReturnTo("//evil.example/admin")).toBe("/admin");
    expect(safeReturnTo("/administrator")).toBe("/admin");
    expect(safeReturnTo("/admin/../fr")).toBe("/admin");
    expect(safeReturnTo(null)).toBe("/admin");
  });
});
