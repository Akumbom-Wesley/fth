/** Audit log actions in plain words, shared by the audit log and the Overview. */
export const LABELS: Record<string, string> = {
  "auth.sign_in": "Signed in",
  "auth.sign_out": "Signed out",
  "auth.sign_in_refused": "Sign-in refused",
  "auth.sign_in_failed": "Sign-in failed",
  "team.member_added": "Team member added",
  "team.member_removed": "Team member removed",
  "gathering.created": "Gathering created",
  "gathering.updated": "Gathering updated",
  "applications.viewed": "Viewed applications",
  "access_link.reissued": "New private link",
  "application.created": "Application",
  "application.submitted": "Application received",
  "messages.queued": "Messages queued",
  "template.updated": "Message edited",
  "episode.created": "Episode created",
  "episode.updated": "Episode updated",
  "video.dismissed": "Video set aside",
  "guest.updated": "Guest profile updated",
  "guest.created": "Prospect added",
  "guest.review_requested": "Review requested",
  "review.approve": "Review approved",
  "website.draft_saved": "Website CMS: draft saved",
  "website.published": "Website CMS: published",
  "website.drafts_discarded": "Website CMS: drafts discarded",
  "website.version_restored": "Website CMS: version restored",
  "website.settings_saved": "Website CMS: settings saved as draft",
  "website.settings_published": "Website CMS: settings published",
  "website.settings_discarded": "Website CMS: settings draft discarded",
  "website.settings_restored": "Website CMS: settings version restored",
  "review.hide": "Review hidden",
  "review.feature": "Review featured",
  "review.unfeature": "Review no longer featured",
  "guest.stage_changed": "Guest moved",
  "guest.pipeline_updated": "Guest details updated",
  "guest.request_queued": "Guest request queued",
  "guest.bulk_requests": "Bulk guest requests queued",
  "guest.photo_updated": "Guest photo updated",
  "guest.photo_removed": "Guest photo removed",
  "application.viewed": "Viewed an application",
  "application.cancelled": "Cancelled an application",
  "application.confirmed": "Marked confirmed",
  "application.offered": "Offered a place",
  "gathering.confirmations_started": "Asked everyone to confirm",
  "gathering.hourly_check": "Hourly check",
};

/** Who did it, in words. */
export function actorLabel(actorType: string, memberName: string | null): string {
  if (memberName) return memberName;
  if (actorType === "system") return "Team command";
  if (actorType === "anonymous") return "Member of the public";
  return "Not signed in";
}
