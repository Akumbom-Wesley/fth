import { createContext } from "react-router";

/**
 * Per-request CSP nonce. The Worker creates it, puts it in the router context,
 * and sends it in the Content-Security-Policy header. The page adds it to the
 * inline scripts React Router needs, so no other inline script can run.
 */
export const nonceContext = createContext<string>("");

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}
