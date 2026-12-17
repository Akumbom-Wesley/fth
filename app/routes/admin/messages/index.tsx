import { Link } from "react-router";
import { Page, PageHeader } from "~/components/admin/panel";
import { getDb } from "~/db";
import { listTemplates } from "~/messages/queue.server";
import type { Route } from "./+types/index";

export const meta = () => [{ title: "Messages | Team" }];

export async function loader() {
  const templates = await listTemplates(getDb());
  return {
    templates: templates.map((t) => ({
      key: t.key,
      label: t.label,
      preview: t.bodyEn,
      version: t.version,
    })),
  };
}

export default function Messages({ loaderData }: Route.ComponentProps) {
  return (
    <Page width="wide">
      <PageHeader
        title="Messages"
        description="The WhatsApp messages the send queue uses, in English and French. Each person gets the version in the language they applied in."
      />
      <ul className="grid gap-3">
        {loaderData.templates.map((t) => (
          <li key={t.key}>
            <Link
              to={`/admin/messages/${t.key}`}
              className="block rounded-lg border border-line bg-surface px-5 py-4 transition-colors hover:border-brand sm:px-6"
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 truncate font-semibold">{t.label}</p>
                <span className="shrink-0 text-xs text-ink-muted">Version {t.version}</span>
              </div>
              <p className="mt-1 line-clamp-2 wrap-break-word text-sm text-ink-muted">
                {t.preview}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
