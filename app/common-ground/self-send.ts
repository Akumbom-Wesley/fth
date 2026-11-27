/**
 * "Send this link to myself": opens WhatsApp on the number they applied with,
 * with the link typed in. On their own phone that is the "Message yourself"
 * chat. WhatsApp only opens the chat; they still tap Send (ADR 0007).
 */
export function selfSendUrl(phoneE164: string, message: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
