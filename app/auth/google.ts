import { base64url, base64urlDecode, randomToken } from "./crypto";

/**
 * Google sign-in (OpenID Connect, authorization code flow with PKCE).
 * We only ask for name and email. Written by hand instead of using a library
 * (ADR 0014): the flow is short, and this keeps it easy to audit.
 */
const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export type GoogleConfig = { clientId: string; clientSecret: string; redirectUri: string };

export type OAuthStart = { url: string; state: string; codeVerifier: string };

export async function startGoogleSignIn(config: GoogleConfig): Promise<OAuthStart> {
  const state = randomToken(32);
  const codeVerifier = randomToken(48);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
  const codeChallenge = base64url(new Uint8Array(digest));

  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  return { url: url.toString(), state, codeVerifier };
}

export type GoogleIdentity = { email: string; name: string | null };

export class GoogleSignInError extends Error {}

/** Exchanges the code for tokens and returns the verified Google identity. */
export async function finishGoogleSignIn(
  config: GoogleConfig,
  code: string,
  codeVerifier: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleIdentity> {
  const response = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: codeVerifier,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
    }),
  });
  if (!response.ok) throw new GoogleSignInError(`Token exchange failed (${response.status})`);

  const body = (await response.json()) as { id_token?: string };
  if (!body.id_token) throw new GoogleSignInError("No ID token in response");
  return readIdToken(body.id_token, config.clientId);
}

/**
 * Reads the ID token's claims. The token came straight from Google's token
 * endpoint over TLS, which OpenID Connect accepts in place of checking the
 * signature (Core 1.0, section 3.1.3.7). We still check issuer, audience,
 * expiry and that Google verified the email.
 */
export function readIdToken(idToken: string, clientId: string, nowSeconds = Date.now() / 1000) {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new GoogleSignInError("Malformed ID token");

  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(base64urlDecode(parts[1]));
  } catch {
    throw new GoogleSignInError("Unreadable ID token");
  }

  if (!ISSUERS.includes(String(claims.iss))) throw new GoogleSignInError("Wrong issuer");
  const aud = claims.aud;
  if (aud !== clientId && !(Array.isArray(aud) && aud.includes(clientId))) {
    throw new GoogleSignInError("Wrong audience");
  }
  if (typeof claims.exp !== "number" || claims.exp < nowSeconds) {
    throw new GoogleSignInError("Expired ID token");
  }
  if (claims.email_verified !== true || typeof claims.email !== "string") {
    throw new GoogleSignInError("Email not verified by Google");
  }

  return {
    email: claims.email.trim().toLowerCase(),
    name: typeof claims.name === "string" ? claims.name : null,
  } satisfies GoogleIdentity;
}
