import { createRequestHandler, RouterContextProvider } from "react-router";
import { runHourlyCheck } from "../app/common-ground/hourly.server";
import { createNonce, nonceContext } from "../app/lib/nonce";
import { withPrivateHeaders, withSecurityHeaders } from "./security-headers";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request) {
    const nonce = createNonce();
    const context = new RouterContextProvider();
    context.set(nonceContext, nonce);

    let response = await requestHandler(request, context);
    response = withPrivateHeaders(request, response);
    return withSecurityHeaders(response, { dev: import.meta.env.DEV, nonce });
  },

  // Every hour (wrangler.jsonc "triggers"): confirmations, offers, deadlines.
  async scheduled(_controller, _env, ctx) {
    ctx.waitUntil(runHourlyCheck());
  },
} satisfies ExportedHandler<Env>;
