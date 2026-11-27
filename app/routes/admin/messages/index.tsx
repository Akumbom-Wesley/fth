import { Link } from "react-router";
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
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Messages</h1>
      <p className="mt-2 max-w-prose text-ink-muted">
        The WhatsApp messages the send queue uses, in English and French. Each person gets the
        version in the language they applied in.
      </p>
      <ul className="mt-8 grid gap-3">
        {loaderData.templates.map((t) => (
          <li key={t.key}>
            <Link
              to={`/admin/messages/${t.key}`}
              className="block rounded-lg border border-line bg-surface p-5 transition-colors hover:border-brand"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">{t.label}</p>
                <span className="text-xs text-ink-muted">Version {t.version}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{t.preview}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
