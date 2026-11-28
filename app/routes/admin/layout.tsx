import { Form, NavLink, Outlet } from "react-router";
import { requireTeamMember, teamMemberContext } from "~/auth/session.server";
import { Logo } from "~/components/brand/logo";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/layout";

/**
 * Runs before every /admin loader and action. Anyone who isn't a signed-in,
 * active team member is sent to sign-in before any admin data is read.
 */
export const middleware: Route.MiddlewareFunction[] = [
  async ({ request, context }, next) => {
    context.set(teamMemberContext, await requireTeamMember(request));
    return next();
  },
];

export const meta: Route.MetaFunction = () => [
  { title: "Team | Further Than Here" },
  { name: "robots", content: "noindex, nofollow" },
];

export function loader({ context }: Route.LoaderArgs) {
  const member = context.get(teamMemberContext);
  return { member: member ? { name: member.name, email: member.email } : null };
}

const NAV = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/episodes", label: "Episodes", end: false },
  { to: "/admin/guests", label: "Guests", end: false },
  { to: "/admin/gatherings", label: "Gatherings", end: false },
  { to: "/admin/queue", label: "Send queue", end: false },
  { to: "/admin/messages", label: "Messages", end: false },
  { to: "/admin/audit", label: "Audit log", end: false },
  { to: "/admin/design", label: "Design system", end: false },
];

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const { member } = loaderData;
  return (
    <div className="flex min-h-dvh flex-col bg-surface-alt">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Logo height={28} />
            <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand">
              Team
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-muted sm:inline">{member?.name}</span>
            <Form method="post" action="/auth/sign-out">
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </Form>
          </div>
        </div>
        <nav
          aria-label="Team area"
          className="mx-auto w-full max-w-page overflow-x-auto px-3 sm:px-6"
        >
          <ul className="flex gap-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-2 text-sm font-semibold transition-colors",
                      isActive
                        ? "border-brand text-ink"
                        : "border-transparent text-ink-muted hover:text-ink",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="mx-auto w-full max-w-page flex-1 px-5 py-10 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}
