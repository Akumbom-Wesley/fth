import { data } from "react-router";
import { readMedia } from "~/lib/media.server";
import type { Route } from "./+types/media";

/** Serves uploaded images (database or R2). Keys never change: cache a year. */
export async function loader({ params }: Route.LoaderArgs) {
  const key = params["*"] ?? "";
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*\.(jpg|png|webp)$/.test(key)) throw data(null, { status: 404 });
  const file = await readMedia(key);
  if (!file) throw data(null, { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ...(file.etag ? { ETag: file.etag } : {}),
    },
  });
}
