import type { Messages } from "./en";

/**
 * French text. Must contain every key in en.ts (the build fails otherwise).
 * The tagline stays in English because it is part of the logo.
 */
export const fr: Messages = {
  "site.name": "Further Than Here",
  "site.tagline": "Listen. Model. Grow.",
  "site.homeLink": "Further Than Here, accueil",
  "site.skipToContent": "Aller au contenu",
  "site.location": "Bamenda, Cameroun",

  "lang.label": "Langue",
  "lang.en": "English",
  "lang.fr": "Français",

  "home.metaTitle": "Further Than Here | Listen. Model. Grow.",
  "home.metaDescription":
    "Un podcast de Bamenda, au Cameroun. Des conversations sincères avec des personnes qui sont plus loin sur le chemin.",
  "home.intro":
    "Des conversations sincères avec des personnes de Bamenda qui sont plus loin sur le chemin. Notre nouveau site arrive bientôt. En attendant, vous pouvez regarder tous les épisodes sur YouTube.",
  "home.watch": "Regarder sur YouTube",
  "home.email": "Nous écrire",

  "footer.about": "Un podcast de Bamenda pour écouter celles et ceux qui sont plus loin devant.",
  "footer.watchHeading": "Regarder",
  "footer.contactHeading": "Contact",
  "footer.youtube": "YouTube",
  "footer.whatsapp": "WhatsApp",
  "footer.email": "E-mail",
  "footer.copyright": "© {year} Further Than Here",

  "error.notFoundTitle": "Page introuvable",
  "error.notFoundBody":
    "Nous n'avons pas trouvé cette page. Elle a peut-être été déplacée, ou le lien est incorrect.",
  "error.genericTitle": "Un problème est survenu",
  "error.genericBody":
    "Désolé, un problème est survenu de notre côté. Veuillez réessayer dans un instant.",
  "error.backHome": "Retour à l'accueil",
};
