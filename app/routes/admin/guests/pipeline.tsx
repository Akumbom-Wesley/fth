import { redirect } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { GuestPipeline } from "~/components/admin/guest-pipeline";
import { Notice } from "~/components/admin/panel";
import { guestAction, loadGuestAdmin } from "~/podcast/guest-admin.server";
import type { Route } from "./+types/pipeline";

export const meta = () => [{ title: "Guest pipeline | Team" }];

export async function loader({ params, request }: Route.LoaderArgs) {
  const all = await loadGuestAdmin(params.id, new URL(request.url).origin);
  return { pipeline: all.pipeline };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  return guestAction(request, params.id, member);
}

export default function Pipeline({ loaderData, actionData }: Route.ComponentProps) {
  const errors = (actionData && "pipelineErrors" in actionData && actionData.pipelineErrors) || {};
  return (
    <>
      <Notice result={actionData} />
      <GuestPipeline p={loaderData.pipeline} errors={errors} />
    </>
  );
}
