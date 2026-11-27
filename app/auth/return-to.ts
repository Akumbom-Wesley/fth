/**
 * Where to send someone after sign-in. Only paths inside /admin are allowed,
 * so a crafted link can never bounce a team member to another site.
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) return "/admin";
  if (!/^\/admin(\/[A-Za-z0-9_\-/]*)?(\?[^#]*)?$/.test(value)) return "/admin";
  if (value.includes("..") || value.includes("//")) return "/admin";
  return value;
}
