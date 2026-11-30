import { localeOf } from "~/common-ground/public.server";
import { CtaBand, labelClass, PageHero, SectionHeading, Steps } from "~/components/site/blocks";
import { imageUrl } from "~/content/settings";
import { useContact, useSiteSettings } from "~/content/use-settings";
import { getDb } from "~/db";
import { useT } from "~/i18n";
import { pageMeta, siteBits } from "~/lib/meta";
import { revealDelay } from "~/lib/use-reveal";
import { publishedEpisodes } from "~/podcast/episodes.server";
import { toPublicEpisode } from "~/podcast/public.server";
import type { Route } from "./+types/about";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "about.metaTitle", "about.metaDescription", {
    ...siteBits(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  const [latest] = await publishedEpisodes(getDb(), 1);
  return { photo: latest ? toPublicEpisode(latest, localeOf(params.lang)) : null };
}

export default function About({ loaderData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const settings = useSiteSettings();
  const t = useT();
  const { photo } = loaderData;
  const suggestUrl = `${CONTACT.whatsappUrl}?text=${encodeURIComponent(t("about.suggestMessage"))}`;

  return (
    <>
      <PageHero
        label={t("about.eyebrow")}
        title={t("about.title")}
        intro={t("about.intro")}
        aside={
          photo ? (
            <figure>
              <img
                src={settings.aboutImage ? imageUrl(settings.aboutImage) : photo.thumbHd}
                alt={`${photo.guestName}, Further Than Here ${photo.label}`}
                width={1280}
                height={720}
                className="shimmer-dark aspect-[4/3] w-full rounded-sm object-cover"
              />
              <figcaption className="mt-3 text-xs uppercase tracking-[0.14em] text-white/50">
                {photo.label} · {photo.guestName}
              </figcaption>
            </figure>
          ) : undefined
        }
      />

      {/* Why we started, and the mission */}
      <section className="mx-auto grid w-full max-w-page gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading id="story" label={t("about.storyLabel")} title={t("about.storyTitle")} />
          <p className="reveal mt-6 leading-relaxed text-ink-muted" style={revealDelay(100)}>
            {t("about.storyBody")}
          </p>
        </div>
        <figure className="reveal self-center" style={revealDelay(150)}>
          <p className={`${labelClass} text-brand`}>{t("about.missionTitle")}</p>
          <blockquote className="mt-5 border-l-2 border-brand pl-6 text-2xl font-light leading-snug tracking-[-0.02em] text-ink sm:pl-8 sm:text-3xl">
            {t("about.missionBody")}
          </blockquote>
        </figure>
      </section>

      {/* How we do it */}
      <section
        aria-labelledby="how"
        className="mx-auto w-full max-w-page px-5 pb-20 sm:px-8 sm:pb-24"
      >
        <SectionHeading
          id="how"
          label={t("about.howLabel")}
          title={t("about.howTitle")}
          className="mb-10 sm:mb-12"
        />
        <Steps columns={3} steps={[t("about.how1"), t("about.how2"), t("about.how3")]} />
      </section>

      <CtaBand
        label={t("about.guestLabel")}
        title={t("about.guestTitle")}
        body={t("about.guestBody")}
        action={t("about.suggest")}
        href={suggestUrl}
      />
    </>
  );
}
