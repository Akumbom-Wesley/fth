/**
 * English text for the public site. French lives in fr.ts and must have every
 * key below; TypeScript fails the build otherwise. Use {name} for values.
 * Keep it plain and human. No em dashes.
 */
export const en = {
  "site.name": "Further Than Here",
  "site.tagline": "Listen. Model. Grow.",
  "site.homeLink": "Further Than Here, home",
  "site.skipToContent": "Skip to content",
  "site.location": "Bamenda, Cameroon",

  "lang.label": "Language",
  "lang.en": "English",
  "lang.fr": "Français",

  "home.metaTitle": "Further Than Here | Listen. Model. Grow.",
  "home.metaDescription":
    "A podcast from Bamenda, Cameroon. Honest conversations with people who are further along the road.",
  "home.intro":
    "Honest conversations with people from Bamenda who are further along the road. Our new website is on its way. In the meantime, you can watch every episode on YouTube.",
  "home.watch": "Watch on YouTube",
  "home.email": "Email us",

  "footer.about": "A podcast from Bamenda about listening to people who are further ahead.",
  "footer.watchHeading": "Watch",
  "footer.contactHeading": "Contact",
  "footer.youtube": "YouTube",
  "footer.whatsapp": "WhatsApp",
  "footer.email": "Email",
  "footer.copyright": "© {year} Further Than Here",

  "error.notFoundTitle": "Page not found",
  "error.notFoundBody": "We couldn't find that page. It may have moved, or the link may be wrong.",
  "error.genericTitle": "Something went wrong",
  "error.genericBody": "Sorry, something broke on our side. Please try again in a moment.",
  "error.backHome": "Back to home",
} as const;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
