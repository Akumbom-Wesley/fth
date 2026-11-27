import { Form, redirect } from "react-router";
import { safeReturnTo } from "~/auth/return-to";
import { getSignedInMember } from "~/auth/session.server";
import { Logo } from "~/components/brand/logo";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import type { Route } from "./+types/sign-in";

export const meta: Route.MetaFunction = () => [
  { title: "Team sign-in | Further Than Here" },
  { name: "robots", content: "noindex, nofollow" },
];

const MESSAGES: Record<string, { tone: "error" | "info"; text: string }> = {
  not_on_team: {
    tone: "error",
    text: "That Google account isn't on the FTH team list. Sign in with the account you gave the team, or ask Akumbom to add you.",
  },
  failed: { tone: "error", text: "Sign-in didn't work. Please try again." },
  expired: { tone: "error", text: "The sign-in took too long. Please try again." },
  cancelled: { tone: "info", text: "Sign-in was cancelled." },
  not_configured: {
    tone: "error",
    text: "Google sign-in isn't set up on this copy of the site yet.",
  },
  signed_out: { tone: "info", text: "You've signed out." },
};

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const returnTo = safeReturnTo(url.searchParams.get("returnTo"));
  if (await getSignedInMember(request)) throw redirect(returnTo);
  return { returnTo, message: MESSAGES[url.searchParams.get("m") ?? ""] ?? null };
}

export default function SignIn({ loaderData }: Route.ComponentProps) {
  const { returnTo, message } = loaderData;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-alt px-5 py-16">
      <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-8">
        <Logo height={28} />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Team sign-in</h1>
        <p className="mt-2 text-sm text-ink-muted">
          For the Further Than Here team only. Use the Google account you gave the team.
        </p>

        {message && (
          <Alert
            variant={message.tone === "error" ? "destructive" : "default"}
            className="mt-6"
            role={message.tone === "error" ? "alert" : "status"}
          >
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <Form method="post" action="/auth/google" reloadDocument className="mt-8">
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" className="w-full">
            Sign in with Google
          </Button>
        </Form>
      </div>
    </main>
  );
}
