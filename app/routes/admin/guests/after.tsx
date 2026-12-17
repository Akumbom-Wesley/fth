import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { GuestAfterForm } from "~/components/admin/guest-after-form";
import { Notice } from "~/components/admin/panel";
import { guestAction, loadGuestAdmin } from "~/podcast/guest-admin.server";
import type { Route } from "./+types/after";

export const meta = () => [{ title: "After the recording | Team" }];

export async function loader({ params, request }: Route.LoaderArgs) {
  const all = await loadGuestAdmin(params.id, new URL(request.url).origin);
  return { after: all.after };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  return guestAction(request, params.id, member);
}

export default function After({ loaderData, actionData }: Route.ComponentProps) {
  const uploadErrors =
    (actionData && "uploadErrors" in actionData && actionData.uploadErrors) || [];
  const errors = (actionData && "afterErrors" in actionData && actionData.afterErrors) || {};
  return (
    <>
      <Notice result={actionData} />
      <GuestAfterForm p={loaderData.after} errors={errors} uploadErrors={uploadErrors} />
    </>
  );
}
