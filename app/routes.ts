import { index, prefix, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  route("healthz", "routes/healthz.ts"),
  route("robots.txt", "routes/seo/robots.ts"),
  route("sitemap.xml", "routes/seo/sitemap.ts"),
  route("media/*", "routes/media.ts"),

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
    route("search", "routes/admin/search.tsx"),
    route("reviews", "routes/admin/reviews.tsx"),
    route("website", "routes/admin/website/index.tsx"),
    route("website/preview", "routes/admin/website/preview.ts"),
    route("website/settings/:area", "routes/admin/website/settings.tsx"),
    route("website/:group", "routes/admin/website/group.tsx"),
    route("design", "routes/admin/design.tsx"),
    route("gatherings", "routes/admin/gatherings/index.tsx"),
    route("gatherings/new", "routes/admin/gatherings/new.tsx"),
    route("gatherings/:id", "routes/admin/gatherings/detail.tsx"),
    route("gatherings/:id/edit", "routes/admin/gatherings/edit.tsx"),
    route("applications/:id", "routes/admin/application.tsx"),
    route("production", "routes/admin/production/week.tsx"),
    route("production/weeks", "routes/admin/production/weeks.tsx"),
    route("production/equipment", "routes/admin/production/equipment.tsx"),
    route("episodes", "routes/admin/episodes/index.tsx"),
    route("episodes/new", "routes/admin/episodes/new.tsx"),
    route("episodes/:id/edit", "routes/admin/episodes/edit.tsx"),
    route("guests", "routes/admin/guests/index.tsx"),
    route("guests/new", "routes/admin/guests/new.tsx"),
    route("guests/bulk", "routes/admin/guests/bulk.tsx"),
    route("guests/:id", "routes/admin/guests/guest.tsx", [
      index("routes/admin/guests/pipeline.tsx"),
      route("recording", "routes/admin/guests/recording.tsx"),
      route("after", "routes/admin/guests/after.tsx"),
      route("profile", "routes/admin/guests/profile.tsx"),
    ]),
    route("queue", "routes/admin/queue.tsx"),
    route("messages", "routes/admin/messages/index.tsx"),
    route("messages/:key", "routes/admin/messages/edit.tsx"),
  ]),

  // Public site. English at "/", French at "/fr/..." (ADR 0015).
  route(":lang?", "routes/site-layout.tsx", [
    index("routes/home.tsx"),
    route("episodes", "routes/episodes/index.tsx"),
    route("episodes/:slug", "routes/episodes/episode.tsx"),
    route("guests", "routes/guests/index.tsx"),
    route("guests/:slug", "routes/guests/guest.tsx"),
    route("about", "routes/about.tsx"),
    route("common-ground", "routes/common-ground/index.tsx"),
    route("common-ground/apply", "routes/common-ground/apply.tsx"),
    route("a/:token", "routes/applicant.tsx"),
    route("r/:token", "routes/guest-page.tsx"),
    route("privacy", "routes/privacy.tsx"),
  ]),
] satisfies RouteConfig;
