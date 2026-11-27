import { redirect } from "react-router";
import { destroySession } from "~/auth/session.server";
import type { Route } from "./+types/sign-out";

export function loader() {
  throw redirect("/admin");
}

export async function action({ request }: Route.ActionArgs) {
  const cookie = await destroySession(request);
  throw redirect("/auth/sign-in?m=signed_out", { headers: { "Set-Cookie": cookie } });
}
