import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { GuestPageForm } from "~/components/admin/guest-page-form";
import { Notice } from "~/components/admin/panel";
import { guestAction, loadGuestAdmin } from "~/podcast/guest-admin.server";
import type { Route } from "./+types/recording";

export const meta = () => [{ title: "Guest recording | Team" }];

export async function loader({ params, request }: Route.LoaderArgs) {
  const all = await loadGuestAdmin(params.id, new URL(request.url).origin);
  return { guestPage: all.guestPage };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  return guestAction(request, params.id, member);
}

export default function Recording({ loaderData, actionData }: Route.ComponentProps) {
  const errors = (actionData && "prepErrors" in actionData && actionData.prepErrors) || {};
  return (
    <>
      <Notice result={actionData} />
      <GuestPageForm p={loaderData.guestPage} errors={errors} />
    </>
  );
}
