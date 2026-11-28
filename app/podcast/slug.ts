/**
 * Episode addresses: /episodes/5-the-making-of-a-founder. The number comes
 * first, so an old link still finds the episode if the title changes.
 */
export function episodeSlug(number: number, title: string): string {
  const words = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return words ? `${number}-${words}` : String(number);
}

export function numberFromSlug(slug: string): number | null {
  const m = /^(\d{1,4})(?:-|$)/.exec(slug);
  return m ? Number(m[1]) : null;
}

export const episodeLabel = (number: number) => `EP${String(number).padStart(2, "0")}`;
