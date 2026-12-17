import { data, redirect } from "react-router";
import { linkKey } from "~/auth/link-key.server";
import { normalizePhone } from "~/common-ground/phone.server";
import type { GuestAfterData } from "~/components/admin/guest-after-form";
import type { GuestPageData } from "~/components/admin/guest-page-form";
import type { PipelineData } from "~/components/admin/guest-pipeline";
import { getDb } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import { deleteMedia, maxUploadBytes, mediaUrl, savePhoto } from "~/lib/media.server";
import { currentLinkCode, privateLinkUrl } from "~/messages/queue.server";
import {
  addAssets,
  guestAssets,
  latestEpisodeOf,
  moveAsset,
  removeAsset,
  saveAfterSettings,
} from "./assets.server";
import { cleanUrl } from "./guest-profile";
import { guestForTeam, saveGuestProfile, setGuestPhoto } from "./guests.server";
import { isStage, STAGE_NAME } from "./pipeline";
import {
  guestPipeline,
  guestPrep,
  queueGuestRequests,
  savePrep,
  setStage,
  updateContact,
} from "./pipeline.server";
import { isAssetKind, parsePrepForm, type Visibility } from "./portal";
import { ensureGuestLink } from "./reviews.server";

/**
 * A guest in the team area (Sprint 7): data and saves for the guest tabs
 * (Pipeline, Recording, After the recording, Profile).
 */

const MAX_LINKS = 12;

const MESSAGE_STATUS: Record<string, string> = {
  queued: "waiting in the queue",
  opened: "opened in WhatsApp",
  sent: "sent",
  skipped: "skipped",
  not_on_whatsapp: "not on WhatsApp",
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

function describeEvent(event: string) {
  if (event === "created") return "Added to the pipeline";
  if (event === "request_queued") return "Request queued";
  if (event === "review_requested") return "Review requested";
  if (event === "page_sent") return "Guest page sent";
  if (event === "promo_sent") return "Promo pack sent";
  if (event === "recording_set") return "Recording date set";
  if (event === "guest_confirmed") return "Guest confirmed: I'll be there";
  if (event.startsWith("status:")) {
    const s = event.slice(7);
    return `Moved to ${isStage(s) ? STAGE_NAME[s] : s}`;
  }
  return event;
}

/** Everything the guest tabs show. Each tab uses its part. */
export async function loadGuestAdmin(id: string, origin: string) {
  const db = getDb();
  const [found, pipe, prep, code, assets, episode] = await Promise.all([
    guestForTeam(db, id),
    guestPipeline(db, id),
    guestPrep(db, id),
    currentLinkCode(db, { type: "guest", id: id }, linkKey()),
    guestAssets(db, id),
    latestEpisodeOf(db, id),
  ]);
  if (!found || !pipe || !prep) throw data(null, { status: 404 });
  const { guest: g, links } = found;
  const pipeline: PipelineData = {
    status: pipe.status,
    phone: pipe.phone,
    email: pipe.email,
    language: pipe.language,
    notes: pipe.notes,
    proposedDate: pipe.proposedDate,
    waiting: pipe.messages.some((m) => m.status === "queued" || m.status === "opened"),
    history: pipe.events.map((e) => ({
      at: when(e.at),
      text: `${describeEvent(e.event)}${e.by ? ` (${e.by})` : ""}`,
    })),
    messages: pipe.messages.map((m) => ({
      at: when(m.createdAt),
      label: m.label,
      status: MESSAGE_STATUS[m.status] ?? m.status,
    })),
  };
  const guestPage: GuestPageData = {
    recordingDate: prep.recordingDate ?? "",
    recordingTime: prep.recordingTime ?? "",
    venue: prep.venue,
    venueMapUrl: prep.venueMapUrl,
    bring: prep.bring,
    brief: prep.brief,
    questions: prep.questions,
    shareQuestions: prep.shareQuestions,
    confirmedAt: prep.confirmedAt ? when(prep.confirmedAt) : null,
    pageUrl: code ? privateLinkUrl(origin, pipe.language, code, "guest") : null,
    canSend: Boolean(pipe.phone && prep.recordingDate),
    waiting: pipeline.waiting,
  };
  const after: GuestAfterData = {
    assets: assets.map((a) => ({ id: a.id, kind: a.kind, url: a.url })),
    promoVisible: g.promoVisible,
    photosVisible: g.photosVisible,
    driveUrl: g.driveUrl,
    episodePublished: episode?.status === "published",
    maxMb: maxUploadBytes() / 1024 / 1024,
    canSend: Boolean(pipe.phone),
    waiting: pipeline.waiting,
  };
  return {
    pipeline,
    guestPage,
    after,
    id: g.id,
    slug: g.slug,
    photo: g.photoKey ? mediaUrl(g.photoKey) : null,
    maxMb: maxUploadBytes() / 1024 / 1024,
    values: {
      name: g.name,
      role: g.role,
      organisation: g.organisation,
      bioEn: g.bioEn,
      bioFr: g.bioFr,
    },
    links: links.map((l) => ({ label: l.label, url: l.url, description: l.description })),
  };
}

type Errors = Record<string, string>;

/** Every save on the guest tabs. The form says which, with "intent". */
export async function guestAction(request: Request, id: string, member: { id: string }) {
  const db = getDb();
  const found = await guestForTeam(db, id);
  if (!found) throw data(null, { status: 404 });
  const form = await request.formData();
  const intent = form.get("intent");
  const audit = (action: string) =>
    logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action,
      targetType: "guest",
      targetId: found.guest.id,
      ip: requestIp(request),
    });

  if (intent === "pipeline") {
    const text = (k: string, max: number) =>
      String(form.get(k) ?? "")
        .trim()
        .slice(0, max);
    const day = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(text(k, 10)) ? text(k, 10) : null);
    const pipelineErrors: Errors = {};
    const rawPhone = text("phone", 30);
    const phone = rawPhone ? normalizePhone("CM", rawPhone) : null;
    if (phone && !phone.ok) {
      pipelineErrors.phone =
        "That doesn't look like a WhatsApp number. Use +country code for other countries.";
    }
    const email = text("email", 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      pipelineErrors.email = "That email address doesn't look right.";
    }
    if (Object.keys(pipelineErrors).length > 0) return { pipelineErrors };
    await updateContact(db, found.guest.id, {
      name: found.guest.name,
      phone: phone?.ok ? phone.e164 : null,
      email,
      language: text("language", 2) === "fr" ? "fr" : "en",
      notes: text("notes", 2000),
      proposedDate: day("proposedDate"),
    });
    const stage = text("status", 20);
    if (isStage(stage)) await setStage(db, found.guest.id, stage, member.id);
    await audit("guest.pipeline_updated");
    return { notice: "Pipeline details saved." };
  }
  if (intent === "review") {
    await ensureGuestLink(db, found.guest.id, linkKey());
    const result = await queueGuestRequests(db, {
      guestIds: [found.guest.id],
      templateKey: "guest_review_request",
      createdBy: member.id,
      batchLabel: `Review request, ${found.guest.name}`,
      keepStage: true,
      event: "review_requested",
    });
    if (result.queued === 0) {
      return { notice: "Not queued: add their WhatsApp number, or a message is already waiting." };
    }
    await audit("guest.review_requested");
    throw redirect("/admin/queue");
  }
  if (intent === "makeLink") {
    await ensureGuestLink(db, found.guest.id, linkKey());
    await audit("guest.link_created");
    return { notice: 'Their private link is ready. Use "See it as the guest" to open it.' };
  }
  if (intent === "upload") {
    const kind = String(form.get("kind") ?? "");
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!isAssetKind(kind)) return { uploadErrors: ["Pick a type."] };
    if (files.length === 0) return { uploadErrors: ["Choose at least one image."] };
    const { added, errors } = await addAssets(db, found.guest, kind, files, member.id);
    if (added > 0) await audit("guest.assets_uploaded");
    return {
      uploadErrors: errors,
      notice: added > 0 ? `Uploaded ${added} image${added === 1 ? "" : "s"}.` : undefined,
    };
  }
  if (intent === "assetRemove") {
    if (await removeAsset(db, found.guest.id, String(form.get("assetId") ?? ""))) {
      await audit("guest.asset_removed");
    }
    return { notice: "Image removed." };
  }
  if (intent === "assetUp" || intent === "assetDown") {
    await moveAsset(
      db,
      found.guest.id,
      String(form.get("assetId") ?? ""),
      intent === "assetUp" ? "up" : "down",
    );
    return null;
  }
  if (intent === "afterSettings") {
    const vis = (k: string) => (form.get(k) === "now" ? "now" : "published") as Visibility;
    const rawDrive = String(form.get("driveUrl") ?? "").trim();
    const driveUrl = rawDrive ? cleanUrl(rawDrive) : "";
    if (driveUrl === null)
      return { afterErrors: { driveUrl: "Paste the full Google Drive link." } };
    await saveAfterSettings(db, found.guest.id, {
      promoVisible: vis("promoVisible"),
      photosVisible: vis("photosVisible"),
      driveUrl,
    });
    await audit("guest.after_settings_updated");
    return { notice: "Saved. The guest page follows these choices now." };
  }
  if (intent === "sendPromo") {
    await ensureGuestLink(db, found.guest.id, linkKey());
    const result = await queueGuestRequests(db, {
      guestIds: [found.guest.id],
      templateKey: "guest_promo",
      createdBy: member.id,
      batchLabel: `Promo pack, ${found.guest.name}`,
      keepStage: true,
      event: "promo_sent",
    });
    if (result.queued === 0) {
      return { notice: "Not queued: add their WhatsApp number, or a message is already waiting." };
    }
    await audit("guest.promo_sent");
    throw redirect("/admin/queue");
  }
  if (intent === "prep") {
    const parsed = parsePrepForm(form);
    if (!parsed.ok) return { prepErrors: parsed.errors };
    const { moved } = await savePrep(db, found.guest.id, parsed.data, member.id);
    await audit("guest.recording_updated");
    return {
      notice:
        moved && parsed.data.recordingDate
          ? "Recording details saved. The date changed, so send the guest page again for them to confirm."
          : "Recording details saved. The guest page shows them now.",
    };
  }
  if (intent === "sendPage") {
    await ensureGuestLink(db, found.guest.id, linkKey());
    const result = await queueGuestRequests(db, {
      guestIds: [found.guest.id],
      templateKey: "guest_page",
      createdBy: member.id,
      batchLabel: `Guest page, ${found.guest.name}`,
      keepStage: true,
      event: "page_sent",
      dateFrom: "recording",
    });
    if (result.queued === 0) {
      return { notice: "Not queued: add their WhatsApp number, or a message is already waiting." };
    }
    await audit("guest.page_sent");
    throw redirect("/admin/queue");
  }
  if (intent === "request") {
    const pipe = await guestPipeline(db, found.guest.id);
    const result = await queueGuestRequests(db, {
      guestIds: [found.guest.id],
      templateKey: pipe?.proposedDate ? "guest_request_single" : "guest_request_batch",
      createdBy: member.id,
      batchLabel: `Guest request, ${found.guest.name}`,
    });
    if (result.queued === 0) {
      return { notice: "Not queued: add their WhatsApp number, or a message is already waiting." };
    }
    await audit("guest.request_queued");
    throw redirect("/admin/queue");
  }
  if (intent === "photo") {
    const file = form.get("photo");
    if (!(file instanceof File) || file.size === 0) return { photoError: "Choose a photo first." };
    const saved = await savePhoto(`guests/${found.guest.id}`, file, {
      label: `Guest photo: ${found.guest.name}`,
      createdBy: member.id,
    });
    if (!saved.ok) return { photoError: saved.error };
    await setGuestPhoto(db, found.guest.id, saved.key);
    await deleteMedia(found.guest.photoKey);
    await audit("guest.photo_updated");
    return { notice: "Photo saved." };
  }
  if (intent === "removePhoto") {
    await setGuestPhoto(db, found.guest.id, null);
    await deleteMedia(found.guest.photoKey);
    await audit("guest.photo_removed");
    return { notice: "Photo removed. The episode picture is used instead." };
  }

  // Profile and links
  const text = (k: string, max: number) =>
    String(form.get(k) ?? "")
      .trim()
      .slice(0, max);
  const values = {
    name: text("name", 120),
    role: text("role", 150),
    organisation: text("organisation", 150),
    bioEn: text("bioEn", 2000),
    bioFr: text("bioFr", 2000),
  };
  const errors: Errors = {};
  if (!values.name) errors.name = "Name is required.";

  const labels = form.getAll("linkLabel").map(String);
  const urls = form.getAll("linkUrl").map(String);
  const descriptions = form.getAll("linkDescription").map(String);
  const rows = labels.map((label, i) => ({
    label: label.trim().slice(0, 80),
    url: (urls[i] ?? "").trim(),
    description: (descriptions[i] ?? "").trim().slice(0, 200),
  }));
  const links: { label: string; url: string; description: string }[] = [];
  rows.forEach((r, i) => {
    if (!r.label && !r.url && !r.description) return;
    const url = cleanUrl(r.url);
    if (!url) errors[`link${i}`] = "Add a full web address, for example instagram.com/name.";
    else if (!r.label)
      errors[`link${i}`] = 'Give the link a name, for example "AFRIQ on Instagram".';
    else links.push({ ...r, url });
  });
  if (links.length > MAX_LINKS) errors.links = `Up to ${MAX_LINKS} links.`;

  if (Object.keys(errors).length > 0) return { errors, values, links: rows };
  await saveGuestProfile(db, found.guest.id, { ...values, links });
  await audit("guest.updated");
  return { notice: "Profile saved." };
}
