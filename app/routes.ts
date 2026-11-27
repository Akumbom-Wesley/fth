import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  route("healthz", "routes/healthz.ts"),

  // Public site. English at "/", French at "/fr/..." (ADR 0015).
  route(":lang?", "routes/site-layout.tsx", [index("routes/home.tsx")]),
] satisfies RouteConfig;
