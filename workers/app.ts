import { createRequestHandler } from "react-router";
import { withSecurityHeaders } from "./security-headers";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request) {
    const response = await requestHandler(request);
    return withSecurityHeaders(response, { dev: import.meta.env.DEV });
  },
} satisfies ExportedHandler<Env>;
