import { data } from "react-router";
import { mediaBucket } from "~/lib/media.server";
import type { Route } from "./+types/media";

/** Serves uploaded images from R2. Keys never change, so cache for a year. */
export async function loader({ params }: Route.LoaderArgs) {
  const key = params["*"] ?? "";
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*\.(jpg|png|webp)$/.test(key)) throw data(null, { status: 404 });
  const object = await mediaBucket()?.get(key);
  if (!object) throw data(null, { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: object.httpEtag,
    },
  });
}
