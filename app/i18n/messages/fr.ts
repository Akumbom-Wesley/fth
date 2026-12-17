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

  "nav.episodes": "Épisodes",
  "nav.menu": "Menu principal",
  "nav.guests": "Invités",
  "guests.metaTitle": "Invités | Further Than Here",
  "guests.metaDescription":
    "Les personnes reçues par Further Than Here, et où suivre leur travail.",
  "guests.title": "Invités",
  "guests.intro": "Les personnes qui se sont assises à notre table, et où suivre leur travail.",
  "guests.none": "Nos premiers invités apparaîtront bientôt ici.",
  "guests.onTheShow": "sur son passage dans l'émission",
  "guests.back": "Tous les invités",
  "guests.guestLabel": "Invité",
  "guests.followLabel": "Suivre",
  "guests.followTitle": "Suivre {name} et son travail",
  "guests.episodesWith": "Épisodes avec {name}",
  "guests.profile": "Voir le profil de {name}",
  "link.instagram": "Instagram",
  "link.linkedin": "LinkedIn",
  "link.x": "X",
  "link.facebook": "Facebook",
  "link.tiktok": "TikTok",
  "link.youtube": "YouTube",
  "link.whatsapp": "WhatsApp",
  "link.website": "Site web",
  "nav.about": "À propos",

  "home.metaTitle": "Further Than Here | Listen. Model. Grow.",
  "home.metaDescription":
    "Un podcast de Bamenda, au Cameroun. Des conversations sincères avec des personnes qui sont plus loin sur le chemin, pour écouter, s'inspirer et grandir.",
  "home.eyebrow": "Un podcast de Bamenda",
  "home.intro":
    "De longues conversations sincères avec des Camerounais qui sont plus loin sur le chemin : fondateurs, bâtisseurs, artistes et leaders. Écoutez-les assez longtemps, et vous commencez à penser comme eux.",
  "home.playLatest": "Lire le dernier épisode",
  "home.aboutLink": "En savoir plus",
  "home.allEpisodes": "Tous les épisodes",
  "home.latest": "Dernier épisode",
  "home.guestsLabel": "Nos invités",
  "home.guestsTitle": "Les personnes que nous avons reçues",
  "home.involvedLabel": "Participer",
  "home.involvedTitle": "Rejoignez la conversation",
  "home.inPerson": "En personne",
  "home.online": "En ligne",
  "home.missionLabel": "Notre mission",
  "home.cgBody":
    "Notre rencontre en personne à Bamenda, où des jeunes parlent franchement d'une vraie question.",
  "home.cgLink": "En savoir plus",
  "home.subscribeTitle": "Ne manquez aucune conversation",
  "home.subscribeBody":
    "Les nouveaux épisodes sortent sur YouTube. Abonnez-vous pour les voir en premier.",
  "home.subscribe": "S'abonner sur YouTube",
  "home.whatsapp": "Écrivez-nous sur WhatsApp",
  "home.noEpisodes":
    "Les premiers épisodes arrivent bientôt. En attendant, retrouvez-nous sur YouTube.",
  "home.watch": "Regarder sur YouTube",
  "home.email": "Nous écrire",

  "episodes.metaTitle": "Épisodes | Further Than Here",
  "episodes.metaDescription":
    "Toutes les conversations de Further Than Here, de la plus récente. Des fondateurs, bâtisseurs et leaders du Cameroun, avec leurs propres mots.",
  "episodes.title": "Épisodes",
  "episodes.intro": "Toutes nos conversations, de la plus récente à la plus ancienne.",
  "episodes.count": "{count} épisodes",
  "episodes.searchLabel": "Rechercher des épisodes",
  "episodes.searchPlaceholder": "Rechercher par invité ou titre d'épisode",
  "episodes.search": "Rechercher",
  "episodes.sortLabel": "Ordre",
  "episodes.newest": "Plus récents",
  "episodes.oldest": "Plus anciens",
  "episodes.noMatch": "Aucun épisode ne correspond. Essayez un autre mot ou thème.",
  "episodes.clear": "Effacer les filtres",
  "episodes.showing": "{from} à {to} sur {total}",
  "episodes.prevPage": "Précédent",
  "episodes.nextPage": "Suivant",
  "episodes.pageN": "Page {page}",
  "episodes.pagination": "Pages",
  "episodes.open": "Voir l'épisode",
  "episodes.none": "Pas encore d'épisodes. Ils arrivent bientôt.",
  "episodes.play": "Lire l'épisode : {title}",
  "episodes.playHint": "Touchez pour lire. La vidéo se charge depuis YouTube.",
  "episodes.onYouTube": "Regarder sur YouTube",
  "episodes.close": "Fermer",
  "episodes.newRelease": "Nouveau",
  "episodes.playShort": "Lire",
  "episodes.aboutGuest": "À propos de {name}",
  "episodes.previous": "Épisode précédent",
  "episodes.next": "Épisode suivant",
  "episodes.back": "Tous les épisodes",
  "episodes.englishNote": "Cette conversation est en anglais.",

  "about.metaTitle": "À propos | Further Than Here",
  "about.metaDescription":
    "Pourquoi Further Than Here existe, ce que veut dire Listen. Model. Grow., et qui est derrière.",
  "about.title":
    "Nous nous asseyons avec ceux qui sont plus loin, pour que vous alliez plus loin aussi.",
  "about.eyebrow": "À propos de Further Than Here",
  "about.intro":
    "Un podcast de Bamenda. Un invité, un animateur, et une conversation sincère sur la façon dont ils sont allés plus loin.",
  "about.storyLabel": "Notre histoire",
  "about.howLabel": "Le format",
  "about.guestLabel": "Proposer un invité",
  "about.storyTitle": "Pourquoi nous avons commencé",
  "about.storyBody":
    "Further Than Here est né à Bamenda d'une idée simple : si vous écoutez assez longtemps des personnes qui ont fait quelque chose de leur vie, vous commencez à modeler votre vie sur la leur. La plupart des jeunes d'ici n'ont jamais l'occasion de s'asseoir en face d'un fondateur, d'un auteur ou d'un leader pour lui demander comment il a vraiment réussi. Alors nous vous apportons ces conversations.",
  "about.missionTitle": "Notre mission",
  "about.missionBody":
    "Donner aux jeunes de Bamenda et de tout le Cameroun un accès direct aux histoires, aux difficultés et aux stratégies de ceux qui ont réussi, pour que toute personne qui a un rêve ait un guide, un modèle, et la preuve que c'est possible.",
  "about.howTitle": "Comment nous faisons",
  "about.how1": "Un invité, un animateur, une conversation sincère de 30 à 45 minutes.",
  "about.how2":
    "Pas de script ni de panel. L'animateur pose les questions que vous voudriez poser.",
  "about.how3":
    "Chaque épisode se termine par une carte avec un verset biblique offerte à l'invité, une petite tradition pour clore chaque conversation.",
  "about.guestTitle": "Vous connaissez quelqu'un que nous devrions recevoir ?",
  "about.guestBody":
    "Nous cherchons toujours des Camerounais avec une histoire qui mérite d'être entendue. Dites-nous qui et pourquoi.",
  "about.suggest": "Proposer un invité sur WhatsApp",
  "about.suggestMessage": "Bonjour Further Than Here, j'aimerais proposer un invité : ",

  "footer.about": "Un podcast de Bamenda pour écouter celles et ceux qui sont plus loin devant.",
  "footer.watchHeading": "Regarder",
  "footer.exploreHeading": "Explorer",
  "footer.contactHeading": "Contact",
  "footer.youtube": "YouTube",
  "footer.whatsapp": "WhatsApp",
  "footer.email": "E-mail",
  "footer.copyright": "© {year} Further Than Here",

  "nav.commonGround": "Common Ground",

  "cg.metaTitle": "Common Ground | Further Than Here",
  "cg.metaDescription":
    "Une rencontre à Bamenda où les jeunes parlent franchement d'une vraie question. Inscrivez-vous pour une place.",
  "cg.eyebrow": "FTH Common Ground",
  "cg.title": "De vraies conversations, en personne.",
  "cg.intro":
    "Common Ground est une rencontre à Bamenda où des jeunes s'assoient ensemble pour parler franchement d'une vraie question. Un petit cercle intérieur parle devant la caméra. Les autres écoutent, participent hors caméra, ou partagent sans donner leur nom.",
  "cg.howLabel": "Le format",
  "cg.promptsSoon": "Les questions de la prochaine rencontre seront partagées ici et sur WhatsApp.",
  "cg.questionsTitle": "Des questions sur Common Ground ?",
  "cg.questionsBody": "Écrivez à l'équipe sur WhatsApp et nous vous répondrons.",
  "cg.howTitle": "Comment ça marche",
  "cg.how1":
    "Environ 8 à 10 personnes s'assoient dans le cercle intérieur et mènent la discussion devant la caméra.",
  "cg.how2":
    "Les autres s'assoient dans le cercle extérieur, hors caméra. Vous pouvez prendre une chaise libre du cercle intérieur à tout moment. Y entrer signifie que vous acceptez d'être filmé.",
  "cg.how3":
    "Si vous préférez ne pas être vu, écrivez vos idées sur une carte. L'animateur la lit sans dire votre nom.",
  "cg.how4":
    "Toute personne filmée peut demander que son passage soit retiré dans les 48 heures, avant toute publication.",
  "cg.nextTitle": "Prochaine rencontre",
  "cg.noneTitle": "Aucune rencontre prévue pour l'instant",
  "cg.noneBody":
    "La prochaine date sera annoncée ici et sur WhatsApp. En attendant, écrivez-nous si vous avez des questions.",
  "cg.when": "Quand",
  "cg.where": "Où",
  "cg.places": "Places",
  "cg.placesLeft": "{left} sur {total} restantes",
  "cg.topic": "Thème",
  "cg.prompts": "Questions pour réfléchir",
  "cg.stateUpcoming": "Les inscriptions ouvrent le {date}.",
  "cg.stateOpen": "Les inscriptions sont ouvertes jusqu'au {date}.",
  "cg.stateWaitlist":
    "Toutes les places sont prises, mais vous pouvez encore rejoindre la liste d'attente.",
  "cg.stateFull": "Les places et la liste d'attente sont complètes.",
  "cg.stateClosed": "Les inscriptions sont fermées.",
  "cg.apply": "S'inscrire",
  "cg.joinWaitlist": "Rejoindre la liste d'attente",
  "cg.messageUs": "Écrivez-nous sur WhatsApp",

  "apply.metaTitle": "Inscription | Common Ground",
  "apply.back": "Retour à Common Ground",
  "apply.title": "Inscription à Common Ground #{number}",
  "apply.intro":
    "Cela prend environ deux minutes. Les places vont aux premières personnes inscrites. Ensuite, vous pouvez rejoindre la liste d'attente.",
  "apply.name": "Votre nom",
  "apply.nameHelp": "Votre prénom suffit.",
  "apply.phone": "Numéro WhatsApp",
  "apply.country": "Indicatif du pays",
  "apply.phoneHelp": "Nous l'utilisons seulement pour vous écrire au sujet de Common Ground.",
  "apply.occupation": "Que faites-vous ? (facultatif)",
  "apply.occStudent": "Étudiant ou élève",
  "apply.occWorking": "Je travaille",
  "apply.occLooking": "Je cherche du travail",
  "apply.occOther": "Autre",
  "apply.filming":
    "Aimeriez-vous pouvoir vous asseoir dans le cercle intérieur, devant la caméra ?",
  "apply.filmingYes":
    "Oui. Si je m'assois dans le cercle intérieur, j'accepte d'être filmé, et je comprends que des extraits peuvent être partagés sur YouTube et les réseaux sociaux sous le nom Common Ground.",
  "apply.filmingNo": "Non. Je préfère écouter et participer hors caméra.",
  "apply.filmingHelp":
    "Vous pouvez changer d'avis le jour même. Toute personne filmée peut demander que son passage soit retiré dans les 48 heures.",
  "apply.rulesTitle": "Règles de base",
  "apply.rule1": "Écouter pour comprendre, pas seulement pour répondre.",
  "apply.rule2": "Parler en son nom. Dire « je pense », pas « tout le monde pense ».",
  "apply.rule3":
    "Ce qui est partagé reste dans la salle. Ne répétez ni ne publiez l'histoire personnelle de quelqu'un.",
  "apply.rule4": "Critiquer les idées, jamais les personnes.",
  "apply.rule5": "Pas de vidéo avec votre propre téléphone. L'équipe s'occupe du tournage.",
  "apply.adult": "J'ai 18 ans ou plus.",
  "apply.agreeRules": "J'accepte les règles de base.",
  "apply.privacyNote":
    "Nous protégeons vos informations et les utilisons seulement pour Common Ground.",
  "apply.privacyLink": "Lire l'avis de confidentialité",
  "apply.submit": "Envoyer mon inscription",
  "apply.errSummary": "Veuillez vérifier les champs indiqués ci-dessous.",
  "apply.errName": "Veuillez entrer votre nom.",
  "apply.errNameLong": "Veuillez utiliser un nom plus court (80 caractères au maximum).",
  "apply.errPhone": "Ce numéro ne semble pas valide. Vérifiez l'indicatif du pays et le numéro.",
  "apply.errFilming": "Veuillez choisir une réponse.",
  "apply.errAdult": "Il faut avoir 18 ans ou plus pour participer.",
  "apply.errRules": "Veuillez accepter les règles de base pour vous inscrire.",
  "apply.errTooMany":
    "Trop d'inscriptions depuis cette connexion. Veuillez réessayer dans une heure.",
  "apply.errClosed": "Les inscriptions pour cette rencontre ne sont pas ouvertes.",
  "apply.errFull": "Désolé, les dernières places et la liste d'attente viennent d'être prises.",
  "apply.alreadyTitle": "Ce numéro est déjà inscrit",
  "apply.alreadyBody":
    "Utilisez le lien privé reçu lors de votre inscription pour voir votre statut. Si vous l'avez perdu, écrivez à l'équipe sur WhatsApp et nous vous en enverrons un nouveau.",

  "status.metaTitle": "Votre inscription | Common Ground",
  "status.hello": "Bonjour {name},",
  "status.seated": "Vous avez une place.",
  "status.seatedBody":
    "Nous vous écrirons sur WhatsApp deux jours avant la rencontre pour confirmer que vous venez toujours.",
  "status.waitlisted": "Vous êtes numéro {position} sur la liste d'attente.",
  "status.waitlistedBody":
    "Si quelqu'un ne peut pas venir, nous proposons sa place à la personne suivante sur la liste d'attente et lui écrivons sur WhatsApp.",
  "status.cancelled": "Cette inscription a été annulée.",
  "status.cancelledBody": "S'il s'agit d'une erreur, écrivez à l'équipe sur WhatsApp.",
  "status.asked": "Merci de confirmer votre venue.",
  "status.askedBody":
    "Dites-le-nous maintenant, pour que, si vous ne pouvez pas venir, quelqu'un sur la liste d'attente puisse avoir votre place.",
  "status.coming": "Je viens",
  "status.cantCome": "Je ne peux pas venir",
  "status.confirmed": "Votre place est confirmée. À bientôt !",
  "status.confirmedBody": "Merci de nous avoir prévenus.",
  "status.groupLink": "Rejoindre le groupe WhatsApp de la rencontre",
  "status.offer": "Une place s'est libérée pour vous !",
  "status.offerBody":
    "Acceptez-la avant le {time}. Ensuite, elle ira à la personne suivante sur la liste d'attente.",
  "status.accept": "Accepter la place",
  "status.decline": "Non merci",
  "status.giveUp": "Je ne peux plus venir",
  "status.leaveWaitlist": "Quitter la liste d'attente",
  "status.sureTitle": "En êtes-vous sûr ?",
  "status.sureGiveUp":
    "Votre place ira à quelqu'un sur la liste d'attente, et vous ne pourrez pas la récupérer.",
  "status.sureDecline": "La place sera proposée à la personne suivante sur la liste d'attente.",
  "status.sureLeave": "Vous serez retiré de la liste d'attente pour cette rencontre.",
  "status.yesSure": "Oui, j'en suis sûr",
  "status.goBack": "Retour",
  "status.failed":
    "Cela n'a pas fonctionné, peut-être parce que quelque chose a changé. Voici votre statut actuel.",
  "status.endedCantCome": "Vous nous avez dit que vous ne pouvez pas venir.",
  "status.endedDeclined": "Vous avez refusé la place.",
  "status.endedThanks":
    "Merci de nous avoir prévenus. Nous espérons vous voir à une prochaine rencontre.",
  "status.endedExpired": "L'offre est terminée.",
  "status.endedExpiredBody":
    "Nous n'avons pas eu de réponse à temps, donc la place est allée à la personne suivante. Nous espérons vous voir à une prochaine rencontre.",
  "status.endedNoAnswer": "Votre place a été libérée.",
  "status.endedNoAnswerBody":
    "Nous n'avons pas eu de réponse avant la date limite, donc votre place est allée à quelqu'un sur la liste d'attente. S'il s'agit d'une erreur, écrivez à l'équipe sur WhatsApp.",
  "status.saveTitle": "Gardez ce lien",
  "status.saveBody":
    "Cette page est votre lien privé. Ajoutez-la à vos favoris, ou envoyez-la-vous sur WhatsApp avec le bouton ci-dessous, pour voir votre statut plus tard. Merci de ne pas la partager.",
  "status.selfSend": "M'envoyer ce lien sur WhatsApp",
  "status.selfMessage": "Mon lien privé pour FTH Common Ground #{number} : {link}",
  "status.details": "La rencontre",
  "status.filming": "Tournage",
  "status.filmingYes": "D'accord pour le cercle intérieur, devant la caméra",
  "status.filmingNo": "Hors caméra",
  "status.questions": "Des questions ? Écrivez-nous sur WhatsApp",
  "status.notFoundTitle": "Nous n'avons pas trouvé ce lien",
  "status.notFoundBody":
    "Le lien est peut-être incomplet, ou il a été remplacé par un plus récent. Si vous avez besoin d'aide, écrivez à l'équipe sur WhatsApp.",

  "privacy.metaTitle": "Avis de confidentialité | Further Than Here",
  "privacy.title": "Avis de confidentialité",
  "privacy.updated": "Dernière mise à jour : {date}.",
  "privacy.intro":
    "Cet avis explique ce que Further Than Here collecte quand vous vous inscrivez à Common Ground, pourquoi, et ce que vous pouvez nous demander d'en faire.",
  "privacy.collectTitle": "Ce que nous collectons",
  "privacy.collectBody":
    "Votre nom, votre numéro WhatsApp, le fait que vous avez 18 ans ou plus, ce que vous faites (si vous nous le dites), si vous acceptez d'être filmé, et la date de votre inscription. Nous gardons aussi un code brouillé tiré de votre connexion internet pour bloquer les abus. Il ne permet pas de retrouver votre adresse.",
  "privacy.whyTitle": "Pourquoi nous les collectons",
  "privacy.whyBody":
    "Pour attribuer les places de façon équitable, vous écrire au sujet de la rencontre, savoir qui a accepté d'être filmé, et voir si les gens reviennent. Nous ne vendons pas vos informations et ne les utilisons pas pour de la publicité.",
  "privacy.whoTitle": "Qui peut les voir",
  "privacy.whoBody":
    "Seulement les cinq membres de l'équipe Further Than Here. Chaque fois qu'un membre de l'équipe ouvre la liste des inscriptions, c'est enregistré.",
  "privacy.keepTitle": "Combien de temps nous les gardons",
  "privacy.keepBody":
    "Si vous vous inscrivez sans venir, nous supprimons ou anonymisons vos informations 6 mois après la rencontre. Si vous venez, nous gardons votre nom et votre présence pendant 12 mois après votre dernière rencontre. Si vous apparaissez dans un extrait publié, nous gardons votre accord de tournage tant que l'extrait est en ligne.",
  "privacy.rightsTitle": "Ce que vous pouvez nous demander",
  "privacy.rightsBody":
    "Vous pouvez demander à voir, corriger ou supprimer vos informations. Si vous avez été filmé, vous pouvez demander que votre passage soit retiré dans les 48 heures après la rencontre, avant toute publication.",
  "privacy.contactTitle": "Contact",
  "privacy.contactBody": "Écrivez-nous sur WhatsApp au {phone} ou par e-mail à {email}.",

  "reviews.errRating": "Veuillez choisir un nombre d'étoiles.",
  "reviews.errName": "Veuillez entrer votre nom.",
  "reviews.errNameLong": "Veuillez utiliser un nom plus court (60 caractères au maximum).",
  "reviews.errBodyShort": "Veuillez écrire au moins quelques mots.",
  "reviews.errBodyLong": "Moins de 1000 caractères, s'il vous plaît.",
  "reviews.errTooMany": "Trop d'avis depuis cette connexion. Veuillez réessayer dans une heure.",
  "reviews.label": "Avis",
  "reviews.title": "Ce qu'en disent les gens",
  "reviews.average": "{rating} sur 5, {count} avis",
  "reviews.none": "Pas encore d'avis. Soyez le premier.",
  "reviews.leave": "Laisser un avis",
  "reviews.stars": "Votre note",
  "reviews.starN": "{n} sur 5",
  "reviews.name": "Votre nom",
  "reviews.body": "Votre avis",
  "reviews.bodyHelp": "Qu'avez-vous retenu de cette conversation ?",
  "reviews.submit": "Envoyer mon avis",
  "reviews.thanks": "Merci ! Votre avis apparaîtra après lecture par l'équipe.",
  "reviews.guestBadge": "Invité",
  "reviews.listenerBadge": "Auditeur",
  "reviews.moderated": "Les avis apparaissent après lecture par l'équipe.",
  "guestReview.hello": "Bonjour {name},",
  "guestReview.intro": "Votre avis aide de futurs invités à dire oui. Cela prend une minute.",
  "guestReview.publicHelp": "Cet avis peut apparaître sur notre site avec votre nom.",
  "guestReview.private": "Un mot seulement pour l'équipe ? (facultatif)",
  "guestReview.privateHelp": "Jamais affiché publiquement.",
  "guestReview.nameShown": "Nom à afficher",
  "guestReview.showPhoto": "Afficher ma photo avec mon avis",
  "guestReview.saved":
    "Merci ! L'équipe le lira avant qu'il n'apparaisse sur le site. Vous pouvez revenir sur ce lien pour le modifier.",
  "guestReview.update": "Mettre à jour mon avis",
  "guestReview.notFoundTitle": "Nous n'avons pas trouvé ce lien",
  "guestReview.notFoundBody":
    "Le lien est peut-être incomplet ou remplacé par un plus récent. Écrivez à l'équipe sur WhatsApp et nous vous en enverrons un nouveau.",

  "guestPage.metaTitle": "Votre page invité | Further Than Here",
  "guestPage.titleBefore": "Votre enregistrement avec Further Than Here",
  "guestPage.titleAfter": "Merci d'avoir été sur Further Than Here",
  "guestPage.noDate":
    "Nous allons convenir de la date avec vous très bientôt. Cette page affichera les détails dès qu'ils seront fixés.",
  "guestPage.when": "Quand",
  "guestPage.where": "Où",
  "guestPage.timeAt": "{date} à {time}",
  "guestPage.timeTbc": "Heure à confirmer",
  "guestPage.venueTbc": "Lieu à confirmer",
  "guestPage.map": "Ouvrir dans Maps",
  "guestPage.confirm": "Je serai là",
  "guestPage.confirmHelp": "Touchez pour nous dire que vous venez.",
  "guestPage.confirmed": "C'est confirmé. À bientôt !",
  "guestPage.change": "Besoin de changer quelque chose ? Écrivez-nous",
  "guestPage.bring": "À apporter",
  "guestPage.brief": "De quoi nous allons parler",
  "guestPage.questions": "Questions pour vous préparer",
  "guestPage.questionsHelp":
    "Un guide, pas un script. La conversation peut aller là où elle doit aller.",
  "guestPage.reviewTitle": "Comment s'est passé votre moment avec nous ?",

  "error.notFoundTitle": "Page introuvable",
  "error.notFoundBody":
    "Nous n'avons pas trouvé cette page. Elle a peut-être été déplacée, ou le lien est incorrect.",
  "error.genericTitle": "Un problème est survenu",
  "error.genericBody":
    "Désolé, un problème est survenu de notre côté. Veuillez réessayer dans un instant.",
  "error.backHome": "Retour à l'accueil",
};
