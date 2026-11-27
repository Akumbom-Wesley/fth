import { createRequestHandler, RouterContextProvider } from "react-router";
import { createNonce, nonceContext } from "../app/lib/nonce";
import { withSecurityHeaders } from "./security-headers";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request) {
    const nonce = createNonce();
    const context = new RouterContextProvider();
    context.set(nonceContext, nonce);

    const response = await requestHandler(request, context);
    return withSecurityHeaders(response, { dev: import.meta.env.DEV, nonce });
  },
} satisfies ExportedHandler<Env>;
