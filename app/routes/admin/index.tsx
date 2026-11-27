import { Link } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import type { Route } from "./+types/index";

export function loader({ context }: Route.LoaderArgs) {
  const member = context.get(teamMemberContext);
  return { firstName: member?.name.split(" ")[0] ?? "" };
}

const SECTIONS = [
  {
    to: "/admin/gatherings",
    title: "Common Ground gatherings",
    body: "Set up gatherings and follow applications, places and the waitlist.",
  },
  {
    to: "/admin/audit",
    title: "Audit log",
    body: "Who signed in, who was refused, and every change to personal data.",
  },
  {
    to: "/admin/design",
    title: "Design system",
    body: "The colours, type and components every FTH screen is built from.",
  },
];

export default function AdminHome({ loaderData }: Route.ComponentProps) {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Welcome, {loaderData.firstName}</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        This is the FTH team area. The guest pipeline will appear here as we build it.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.to}>
            <Link to={s.to} className="block h-full rounded-lg focus-visible:outline-offset-4">
              <Card className="h-full transition-colors hover:border-brand">
                <CardHeader>
                  <CardTitle>{s.title}</CardTitle>
                  <CardDescription>{s.body}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
