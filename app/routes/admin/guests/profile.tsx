import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { GuestProfileForm } from "~/components/admin/guest-profile-form";
import { Notice } from "~/components/admin/panel";
import { guestAction, loadGuestAdmin } from "~/podcast/guest-admin.server";
import type { Route } from "./+types/profile";

export const meta = () => [{ title: "Guest profile | Team" }];

export async function loader({ params, request }: Route.LoaderArgs) {
  const all = await loadGuestAdmin(params.id, new URL(request.url).origin);
  return { photo: all.photo, maxMb: all.maxMb, values: all.values, links: all.links };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  return guestAction(request, params.id, member);
}

export default function Profile({ loaderData, actionData }: Route.ComponentProps) {
  const r = actionData;
  const errors = (r && "errors" in r && r.errors) || {};
  const values = (r && "values" in r && r.values) || loaderData.values;
  const links = (r && "links" in r && r.links) || loaderData.links;
  const photoError = (r && "photoError" in r && r.photoError) || undefined;
  return (
    <>
      <Notice result={r} />
      <GuestProfileForm
        p={{ ...loaderData, values, links }}
        errors={errors}
        photoError={photoError}
      />
    </>
  );
}
