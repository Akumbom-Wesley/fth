import { index, prefix, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  route("healthz", "routes/healthz.ts"),

  // Team sign-in (English only; team area).
  ...prefix("auth", [
    route("sign-in", "routes/auth/sign-in.tsx"),
    route("google", "routes/auth/google.ts"),
    route("google/callback", "routes/auth/google-callback.ts"),
    route("sign-out", "routes/auth/sign-out.ts"),
  ]),

  // Team area. Every route inside is protected by the layout's middleware.
  route("admin", "routes/admin/layout.tsx", [
    index("routes/admin/index.tsx"),
    route("audit", "routes/admin/audit.tsx"),
    route("design", "routes/admin/design.tsx"),
    route("gatherings", "routes/admin/gatherings/index.tsx"),
    route("gatherings/new", "routes/admin/gatherings/new.tsx"),
    route("gatherings/:id", "routes/admin/gatherings/detail.tsx"),
    route("gatherings/:id/edit", "routes/admin/gatherings/edit.tsx"),
    route("applications/:id", "routes/admin/application.tsx"),
    route("queue", "routes/admin/queue.tsx"),
    route("messages", "routes/admin/messages/index.tsx"),
    route("messages/:key", "routes/admin/messages/edit.tsx"),
  ]),

  // Public site. English at "/", French at "/fr/..." (ADR 0015).
  route(":lang?", "routes/site-layout.tsx", [
    index("routes/home.tsx"),
    route("common-ground", "routes/common-ground/index.tsx"),
    route("common-ground/apply", "routes/common-ground/apply.tsx"),
    route("a/:token", "routes/applicant.tsx"),
    route("privacy", "routes/privacy.tsx"),
  ]),
] satisfies RouteConfig;
