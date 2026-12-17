import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Send,
  Star,
  UsersRound,
  Video,
  X,
} from "lucide-react";
import { type ComponentType, useEffect, useState } from "react";
import {
  Form,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { requireTeamMember, teamMemberContext } from "~/auth/session.server";
import { Logo } from "~/components/brand/logo";
import { getDb } from "~/db";
import { cn } from "~/lib/utils";
import { queueCounts } from "~/messages/queue.server";
import { reviewCounts } from "~/podcast/reviews.server";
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

export async function loader({ context }: Route.LoaderArgs) {
  const member = context.get(teamMemberContext);
  const [{ waiting }, { pending: reviewsPending }] = await Promise.all([
    queueCounts(getDb()),
    reviewCounts(getDb()),
  ]);
  return {
    member: member ? { name: member.name, email: member.email } : null,
    waiting,
    reviewsPending,
  };
}

type SubItem = { to: string; label: string; end?: boolean };

type Item = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
  /** Shown under the item while you are in that section. */
  children?: SubItem[];
};

/** The side menu, in groups. */
const MENU: { title?: string; items: Item[] }[] = [
  { items: [{ to: "/admin", label: "Overview", icon: LayoutDashboard, end: true }] },
  {
    title: "Podcast",
    items: [
      {
        to: "/admin/production",
        label: "Production",
        icon: ClipboardCheck,
        children: [
          { to: "/admin/production", label: "This week", end: true },
          { to: "/admin/production/weeks", label: "Past weeks" },
          { to: "/admin/production/equipment", label: "Equipment list" },
        ],
      },
      {
        to: "/admin/episodes",
        label: "Episodes",
        icon: Video,
        children: [
          { to: "/admin/episodes", label: "All episodes", end: true },
          { to: "/admin/episodes/new", label: "New episode" },
        ],
      },
      {
        to: "/admin/guests",
        label: "Guests",
        icon: UsersRound,
        children: [
          { to: "/admin/guests", label: "Board", end: true },
          { to: "/admin/guests/new", label: "Add a prospect" },
          { to: "/admin/guests/bulk", label: "Bulk requests" },
        ],
      },
      {
        to: "/admin/reviews",
        label: "Reviews",
        icon: Star,
        children: [
          { to: "/admin/reviews", label: "Waiting", end: true },
          { to: "/admin/reviews?tab=approved", label: "Approved" },
          { to: "/admin/reviews?tab=hidden", label: "Hidden" },
        ],
      },
    ],
  },
  {
    title: "Website",
    items: [
      {
        to: "/admin/website",
        label: "Website CMS",
        icon: Globe,
        children: [
          { to: "/admin/website", label: "Overview", end: true },
          { to: "/admin/website/settings/brand", label: "Brand and logo" },
          { to: "/admin/website/settings/menus", label: "Menus" },
          { to: "/admin/website/settings/home", label: "Home page layout" },
          { to: "/admin/website/settings/contact", label: "Contact and social" },
          { to: "/admin/website/settings/announcement", label: "Announcement bar" },
        ],
      },
    ],
  },
  {
    title: "Common Ground",
    items: [
      {
        to: "/admin/gatherings",
        label: "Gatherings",
        icon: CalendarDays,
        children: [
          { to: "/admin/gatherings", label: "All gatherings", end: true },
          { to: "/admin/gatherings/new", label: "New gathering" },
        ],
      },
    ],
  },
  {
    title: "WhatsApp",
    items: [
      { to: "/admin/queue", label: "Send queue", icon: Send },
      { to: "/admin/messages", label: "Messages", icon: MessageSquareText },
    ],
  },
  {
    title: "Admin",
    items: [
      { to: "/admin/audit", label: "Audit log", icon: ClipboardList },
      { to: "/admin/design", label: "Design system", icon: Palette },
    ],
  },
];

/**
 * Where "Back" goes when there is no earlier page in this tab (for example a
 * link opened from WhatsApp): one level up.
 */
function parentPath(pathname: string): string {
  const parts = pathname.replace(/\/+$/, "").split("/");
  parts.pop();
  const up = parts.join("/") || "/admin";
  if (up === "/admin/applications") return "/admin/gatherings";
  return up;
}

function BackButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Main menu pages are the top of their section: nothing to go back to.
  const top = MENU.flatMap((g) => g.items.map((i) => i.to));
  if (top.includes(pathname.replace(/\/+$/, "") || "/admin")) return null;
  return (
    <button
      type="button"
      onClick={() => {
        // Guest tabs are one place: Back leaves the guest, to the board.
        const parts = pathname.split("/");
        if (parts[2] === "guests" && parts[3] && parts[3] !== "new" && parts[3] !== "bulk") {
          navigate("/admin/guests");
          return;
        }
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) navigate(-1);
        else navigate(parentPath(pathname));
      }}
      className="mb-5 inline-flex min-h-9 items-center gap-1.5 rounded-md pr-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back
    </button>
  );
}

/**
 * Which submenu entry is the current page. Entries with "?tab=..." (Reviews)
 * compare the query too; the others ignore it.
 */
function subActive(siblings: SubItem[], sub: SubItem, pathname: string, search: string) {
  const [path, query = ""] = sub.to.split("?");
  const byQuery = siblings.some((s) => s.to.includes("?"));
  const here = pathname.replace(/\/+$/, "") || "/";
  const pathOk = sub.end ? here === path : here === path || here.startsWith(`${path}/`);
  if (!pathOk) return false;
  if (!byQuery) return true;
  return new URLSearchParams(search).toString() === new URLSearchParams(query).toString();
}

const inSection = (pathname: string, to: string) =>
  pathname === to || pathname.startsWith(`${to}/`);

function SideMenu({
  waiting,
  reviewsPending = 0,
  member,
  onNavigate,
}: {
  waiting: number;
  reviewsPending?: number;
  member: { name: string; email: string } | null;
  onNavigate?: () => void;
}) {
  const { pathname, search } = useLocation();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-line px-5">
        <Logo height={24} />
        <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand">
          Team
        </span>
      </div>
      <nav aria-label="Team area" className="flex-1 overflow-y-auto px-3 py-4">
        {MENU.map((group, gi) => (
          <div key={group.title ?? gi} className={gi > 0 ? "mt-5" : ""}>
            {group.title && (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {group.title}
              </p>
            )}
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-brand-tint text-brand"
                          : "text-ink-muted hover:bg-surface-alt hover:text-ink",
                      )
                    }
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {item.to === "/admin/reviews" && reviewsPending > 0 && (
                      <span className="rounded-full bg-amber-500 px-2 text-xs font-semibold text-white">
                        {reviewsPending}
                      </span>
                    )}
                    {item.to === "/admin/queue" && waiting > 0 && (
                      <span className="rounded-full bg-brand px-2 text-xs font-semibold text-white">
                        {waiting}
                      </span>
                    )}
                  </NavLink>
                  {item.children && inSection(pathname, item.to) && (
                    <ul className="mt-0.5 mb-1 ml-[1.15rem] grid gap-0.5 border-line border-l pl-3">
                      {item.children.map((sub) => (
                        <li key={sub.to}>
                          <Link
                            to={sub.to}
                            onClick={onNavigate}
                            aria-current={
                              subActive(item.children ?? [], sub, pathname, search)
                                ? "page"
                                : undefined
                            }
                            className={cn(
                              "flex min-h-8 items-center rounded-md px-2.5 text-[13px] transition-colors",
                              subActive(item.children ?? [], sub, pathname, search)
                                ? "font-semibold text-brand"
                                : "text-ink-muted hover:bg-surface-alt hover:text-ink",
                            )}
                          >
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <p className="truncate px-3 text-sm font-semibold">{member?.name}</p>
        <p className="truncate px-3 text-xs text-ink-muted">{member?.email}</p>
        <Form method="post" action="/auth/sign-out" className="mt-2">
          <button
            type="submit"
            className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-ink-muted hover:bg-surface-alt hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </Form>
      </div>
    </div>
  );
}

/** Bamenda time, kept up to date. */
function Clock() {
  const fmt = () =>
    new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Douala",
    }).format(new Date());
  const [now, setNow] = useState(fmt);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fmt is pure; start one timer
  useEffect(() => {
    const timer = window.setInterval(() => setNow(fmt()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <time
      suppressHydrationWarning
      className="hidden shrink-0 items-center gap-1.5 text-sm font-medium tabular-nums text-ink-muted lg:inline-flex"
    >
      <Clock3 className="size-4" aria-hidden="true" />
      {now}
    </time>
  );
}

/** Search guests, episodes, gatherings and applicants. Press "/" to jump here. */
function TeamSearch() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable]");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        document.getElementById("team-search")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Form
      method="get"
      action="/admin/search"
      role="search"
      className="relative min-w-0 flex-1 md:w-72 md:flex-none lg:w-80"
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        id="team-search"
        name="q"
        type="search"
        key={pathname === "/admin/search" ? params.get("q") : "search"}
        defaultValue={pathname === "/admin/search" ? (params.get("q") ?? "") : ""}
        placeholder="Search guests, episodes, people..."
        aria-label="Search the team area"
        className="h-9 w-full rounded-md border border-line bg-surface-alt pr-10 pl-9 text-sm outline-none placeholder:text-ink-muted focus:border-brand focus:bg-surface"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-ink-muted md:block">
        /
      </kbd>
    </Form>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const SUB_PAGE: Record<string, string> = {
  new: "New",
  bulk: "Bulk requests",
  edit: "Edit",
  recording: "Recording",
  after: "After the recording",
  profile: "Profile",
  weeks: "Past weeks",
  equipment: "Equipment list",
  brand: "Brand and logo",
  menus: "Menus",
  home: "Home page layout",
  contact: "Contact and social",
  announcement: "Announcement bar",
};

/** "Guests / Bulk requests": the menu section, then the page inside it. */
function crumbsFor(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/admin";
  const items = MENU.flatMap((g) => g.items);
  const section =
    items
      .filter((i) => path === i.to || (i.to !== "/admin" && path.startsWith(`${i.to}/`)))
      .sort((a, b) => b.to.length - a.to.length)[0] ??
    (path.startsWith("/admin/applications")
      ? items.find((i) => i.to === "/admin/gatherings")
      : undefined) ??
    items[0];
  if (path === section.to) return { section: section.label, sectionTo: section.to, page: null };
  const last = path.split("/").pop() ?? "";
  return { section: section.label, sectionTo: section.to, page: SUB_PAGE[last] ?? "Details" };
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const { member, waiting, reviewsPending } = loaderData;
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const crumbs = crumbsFor(pathname);

  // Desktop: the side menu can be folded away. Remembered on this device.
  const [pinned, setPinned] = useState(true);
  useEffect(() => {
    try {
      if (window.localStorage.getItem("fth-team-menu") === "closed") setPinned(false);
    } catch {
      // Storage blocked: keep the menu open.
    }
  }, []);
  const toggleMenu = () =>
    setPinned((was) => {
      try {
        window.localStorage.setItem("fth-team-menu", was ? "closed" : "open");
      } catch {
        // Storage blocked: the choice lasts until the page is reloaded.
      }
      return !was;
    });

  // Close the drawer after moving to another page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run on every page change
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-dvh bg-surface-alt">
      {/* Desktop: the menu is always there */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface",
          pinned && "lg:block",
        )}
      >
        <SideMenu waiting={waiting} reviewsPending={reviewsPending} member={member} />
      </aside>

      {/* The permanent top bar: where you are, what's waiting, the website, you */}
      <header
        className={cn(
          "sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8",
          pinned && "lg:ml-64",
        )}
      >
        <button
          type="button"
          onClick={toggleMenu}
          aria-label={pinned ? "Close the menu" : "Open the menu"}
          aria-expanded={pinned}
          title={pinned ? "Close the menu" : "Open the menu"}
          className="hidden size-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-alt hover:text-ink lg:flex"
        >
          {pinned ? (
            <PanelLeftClose className="size-5" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="size-5" aria-hidden="true" />
          )}
        </button>
        {!pinned && (
          <span className="hidden lg:block">
            <Logo height={22} />
          </span>
        )}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open the menu"
          aria-expanded={open}
          className="flex size-10 items-center justify-center rounded-md hover:bg-surface-alt lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <nav aria-label="You are here" className="hidden min-w-0 flex-1 md:block">
          <ol className="flex min-w-0 items-center gap-2 text-sm">
            <li className="truncate font-semibold">
              <NavLink to={crumbs.sectionTo} className="hover:text-brand">
                {crumbs.section}
              </NavLink>
            </li>
            {crumbs.page && (
              <>
                <li aria-hidden="true" className="text-ink-muted">
                  /
                </li>
                <li className="truncate text-ink-muted">{crumbs.page}</li>
              </>
            )}
          </ol>
        </nav>
        <TeamSearch />
        <Clock />
        {waiting > 0 && (
          <NavLink
            to="/admin/queue"
            aria-label={`${waiting} messages to send`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            <Mail className="size-3.5" aria-hidden="true" />
            {waiting}
            <span className="hidden sm:inline">to send</span>
          </NavLink>
        )}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-ink-muted hover:bg-surface-alt hover:text-ink xl:inline-flex"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          View website
        </a>
        <span
          title={member?.name}
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-tint text-xs font-semibold text-brand"
        >
          {initials(member?.name ?? "")}
        </span>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close the menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-stage/50"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close the menu"
              className="absolute top-3 right-3 z-10 flex size-10 items-center justify-center rounded-md hover:bg-surface-alt"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <SideMenu
              waiting={waiting}
              reviewsPending={reviewsPending}
              member={member}
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      )}

      <main id="main" className={cn(pinned && "lg:pl-64")}>
        <div className="mx-auto w-full max-w-[100rem] px-5 py-6 sm:px-8 sm:py-8">
          <BackButton />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
