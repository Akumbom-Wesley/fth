import { Link } from "react-router";
import { getDb } from "~/db";
import { localizePath, useLocale, useT } from "~/i18n";
import { pageMeta, siteOrigin } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { publicGuests } from "~/podcast/guests.server";
import type { Route } from "./+types/index";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "guests.metaTitle", "guests.metaDescription", {
    origin: siteOrigin(matches),
  });

export async function loader() {
  return { guests: await publicGuests(getDb()) };
}

const label = "text-xs font-semibold uppercase tracking-[0.18em]";

export default function Guests({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const locale = useLocale();
  const { guests } = loaderData;

  return (
    <>
      <section className="bg-stage text-white">
        <div className="mx-auto w-full max-w-page px-5 py-12 sm:px-8 sm:py-16">
          <p className={`${label} animate-rise text-brand-glow`}>Further Than Here</p>
          <h1
            className="mt-3 animate-rise text-4xl font-extralight tracking-[-0.04em] sm:text-6xl"
            style={{ animationDelay: "120ms" }}
          >
            {t("guests.title")}
            <span className="ml-3 align-top text-xl font-semibold text-white/50 sm:text-2xl">
              {guests.length}
            </span>
          </h1>
          <p
            className="mt-3 max-w-xl animate-rise text-white/70"
            style={{ animationDelay: "240ms" }}
          >
            {t("guests.intro")}
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-page px-5 py-10 sm:px-8 sm:py-14">
        {guests.length === 0 ? (
          <p className="rounded-sm bg-surface-alt px-6 py-16 text-center">{t("guests.none")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {guests.map((g, i) => (
              <li key={g.slug} className="reveal" style={revealDelay((i % 4) * 90)}>
                <Link to={localizePath(`/guests/${g.slug}`, locale)} className="group block">
                  <div className="overflow-hidden rounded-sm bg-surface-alt">
                    {g.photo ? (
                      <img
                        src={g.photo}
                        alt=""
                        width={480}
                        height={600}
                        loading="lazy"
                        className={`shimmer aspect-[4/5] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${g.hasPhoto ? "" : "object-right"}`}
                      />
                    ) : (
                      <div className="flex aspect-[4/5] items-center justify-center text-4xl font-extralight text-ink-muted">
                        {g.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <p className="mt-3 font-semibold leading-snug group-hover:text-brand">{g.name}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    {[g.role, g.organisation].filter(Boolean).join(", ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
