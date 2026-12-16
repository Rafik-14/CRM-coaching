import type { Dimension } from "@/lib/revelateur/scoring";

/**
 * Personalised wordings of the V4 report that NO source provides (MAPPING-RAPPORT-V4.md §6, cells
 * [MANQ]). ALL ARE DRAFTS (decision A1 open): written to the rules of Annexe 05 V4 §4 bis (simple
 * words, oriented to the goal, no judgement, nothing invented), kept apart from the verbatim texts so
 * that Jérémy Galéa can review and replace them. Every text used in a report is flagged `draft: true`
 * and listed in `draftsUsed`. Never present them as final.
 */
export const DRAFTS_V4_VERSION = "0.1-brouillon";
export const DRAFTS_V4_STATUS = "BROUILLON — à valider par Jérémy Galéa" as const;

type FacetTexts = { already: string; more: string; openAlready: string; openMore: string };

/** Rubriques 02–06: the two readings and the opening sentence, per facet (params.ts FACETS_V4). */
export const FACET_TEXTS: Record<string, FacetTexts> = {
  "D1.QUALITES": {
    already: "Vous savez repérer les qualités qui vous distinguent, et vous remarquez celles qui reviennent d’une expérience à l’autre. Ces repères sont une bonne base pour parler de vous avec justesse.",
    more: "Vos qualités ne vous apparaissent pas toujours clairement. Prendre le temps de les nommer, à partir de situations précises, peut vous aider à mieux les reconnaître.",
    openAlready: "Vous savez déjà ce qui vous distingue : c’est un point d’appui précieux.",
    openMore: "Vos qualités méritent d’être mieux nommées pour devenir de vrais appuis.",
  },
  "D1.CONTRIBUTION": {
    already: "Vous reconnaissez ce que vous apportez réellement dans vos activités, vos projets et les lieux où vous vous investissez.",
    more: "Ce que vous apportez concrètement dans vos activités peut encore être mieux identifié. Le regarder de plus près permet de lui donner sa juste place.",
    openAlready: "Vous voyez clairement ce que vous apportez : c’est une force à garder en tête.",
    openMore: "Ce que vous apportez mérite d’être regardé de plus près.",
  },
  "D1.SINGULARITE": {
    already: "Vous parvenez à dire ce qui fait votre singularité, au-delà de vos compétences et de votre poste. Votre valeur ne dépend pas d’un intitulé.",
    more: "Ce qui fait votre singularité, au-delà de votre métier ou de votre poste, peut encore gagner à être formulé. Le mettre en mots vous aidera à vous l’approprier.",
    openAlready: "Votre valeur ne se résume pas à votre poste, et vous le savez.",
    openMore: "Votre valeur va au-delà de votre poste : elle peut être reconnue comme telle.",
  },
  "D2.IDEES": {
    already: "Vous défendez vos idées, même quand elles ne font pas l’unanimité, et vous assumez vos capacités sans chercher à les minimiser.",
    more: "Il peut vous arriver de garder vos idées pour vous ou de minimiser vos capacités. Donner à vos idées la place qu’elles méritent peut enrichir vos échanges.",
    openAlready: "Vos idées ont leur place, et vous savez la leur donner.",
    openMore: "Vos idées méritent d’être entendues : vous pouvez leur donner plus de place.",
  },
  "D2.PLACE": {
    already: "Vous vous sentez légitime pour prendre votre place et proposer votre contribution, quel que soit votre interlocuteur.",
    more: "Prendre votre place peut être plus simple dans certaines situations que dans d’autres. Repérer celles où vous vous sentez légitime peut vous aider à élargir cette aisance.",
    openAlready: "Vous savez prendre votre place, sans chercher à prendre toute la place.",
    openMore: "Votre contribution a sa place : vous pouvez l’affirmer avec plus d’assurance.",
  },
  "D2.PRIORITES": {
    already: "Vous savez ce qui compte pour vous et vous faites des choix fidèles à vos priorités, même quand ils diffèrent de ce que les autres attendent.",
    more: "Vos priorités et vos limites ne sont pas toujours faciles à poser clairement. Les clarifier peut vous aider à faire des choix qui vous ressemblent.",
    openAlready: "Vos priorités vous servent de boussole.",
    openMore: "Des priorités plus claires peuvent guider vos prochains choix.",
  },
  "D3.PRESENTER": {
    already: "Quand vous vous présentez, vous arrivez à faire comprendre ce qui vous caractérise et ce qui distingue votre manière de faire.",
    more: "Présenter ce qui vous distingue peut encore gagner en clarté. Quelques mots choisis à l’avance peuvent faciliter ce moment.",
    openAlready: "Vous savez dire qui vous êtes avec clarté.",
    openMore: "Ce qui vous distingue gagne à être dit simplement.",
  },
  "D3.CONCRET": {
    already: "Vous savez montrer ce que vos idées et vos actions apportent concrètement, et vous trouvez les mots pour exprimer votre valeur.",
    more: "Il peut vous arriver de connaître votre valeur sans trouver les mots pour la dire. Partir d’un exemple concret aide souvent à rendre votre apport visible.",
    openAlready: "Vous savez rendre votre apport concret.",
    openMore: "Votre valeur est là : les bons mots peuvent la rendre visible.",
  },
  "D3.STRUCTURER": {
    already: "Vous savez aller à l’essentiel et adapter votre façon de parler à votre interlocuteur, sans changer ce que vous voulez transmettre.",
    more: "Votre message peut gagner à être plus structuré ou mieux adapté à la personne en face. Un fil simple aide à garder l’essentiel.",
    openAlready: "Votre message est clair et s’adapte à la personne en face.",
    openMore: "Un message bien construit peut porter plus loin vos idées.",
  },
  "D4.CONFIANCE": {
    already: "Vous contribuez à créer un climat de confiance, et vous prenez le temps de comprendre le point de vue de l’autre avant de donner le vôtre.",
    more: "La confiance et l’écoute de l’autre peuvent prendre encore plus de place dans vos échanges. Une question posée avant de répondre peut déjà changer la qualité d’un échange.",
    openAlready: "Votre écoute est un atout dans vos échanges.",
    openMore: "Une écoute attentive peut enrichir encore vos échanges.",
  },
  "D4.AJUSTEMENT": {
    already: "Vous prêtez attention à la façon dont vos paroles sont reçues, et vous savez ajuster votre communication pour faire avancer l’échange.",
    more: "Ajuster votre façon de communiquer en cours d’échange ne va pas toujours de soi. Observer les réactions de votre interlocuteur peut vous donner des repères pour le faire.",
    openAlready: "Vous savez faire évoluer un échange en tenant compte de l’autre.",
    openMore: "Vos échanges peuvent gagner en souplesse.",
  },
  "D4.IDEES": {
    already: "Vous parvenez à faire comprendre l’intérêt de vos idées et de vos propositions.",
    more: "Faire comprendre l’intérêt de vos idées peut demander un effort particulier. Les relier à ce qui compte pour votre interlocuteur peut les rendre plus parlantes.",
    openAlready: "Vos idées trouvent un écho chez les autres.",
    openMore: "Vos idées peuvent trouver davantage d’écho.",
  },
  "D5.ENJEU": {
    already: "Quand l’enjeu monte, vous arrivez à mobiliser vos ressources et à garder du recul sur vos réactions.",
    more: "Dans les situations à fort enjeu, il peut être plus difficile de mobiliser tous vos moyens. Repérer ce qui vous aide dans ces moments peut vous donner des appuis.",
    openAlready: "Vous savez garder vos moyens quand cela compte.",
    openMore: "Les moments importants peuvent devenir des occasions de mobiliser vos ressources.",
  },
  "D5.COHERENCE": {
    already: "Ce que vous pensez, dites et faites va dans le même sens, et vos intentions se traduisent en actions concrètes.",
    more: "Le passage de l’intention à l’action peut encore prendre forme. Un premier pas simple et précis aide souvent à lancer le mouvement.",
    openAlready: "Vos intentions se traduisent en actes.",
    openMore: "Vos intentions peuvent prendre forme, pas à pas.",
  },
  "D5.IMPREVU": {
    already: "Face aux difficultés ou aux imprévus, vous poursuivez ce qui compte pour vous en ajustant votre manière de faire.",
    more: "Les imprévus peuvent parfois freiner vos actions importantes. Prévoir une autre façon de faire peut vous aider à garder le cap.",
    openAlready: "Les imprévus ne vous font pas perdre le cap.",
    openMore: "Garder le cap malgré les imprévus, cela se construit.",
  },
};

/** Shown when a facet appears in both readings (contradiction kept, Annexe 05 §5). */
export const NUANCE_TEXT = "Sur certains points, vos réponses varient d’une question à l’autre : cela dépend sans doute des situations, et c’est une information utile en soi.";
/** Neutral transition when a reading exists but only at a « nuancé » level (Annexe 05 §4 bis.2). */
export const NEUTRAL_TRANSITION = "Voici ce que vos réponses permettent d’observer sur ce point.";

/** Rubrique 01. */
export const PORTRAIT = {
  scale: "Chaque dimension est située de 0 à 100. Ce n’est ni une note ni un classement : le score place vos réponses sur quatre niveaux, de « Ressource à explorer » à « Ressource fortement mobilisée ».",
  balanced: "Vos cinq dimensions se situent à des niveaux proches : votre cartographie est plutôt équilibrée. Les rubriques suivantes regardent chacune d’elles de plus près.",
  contrasted: "Votre cartographie montre des écarts entre vos dimensions. Ces écarts ne disent pas ce qui est bien ou moins bien : ils indiquent où regarder de plus près.",
  repere: "Une question à garder en tête pour la suite de votre lecture : qu’aimeriez-vous mieux comprendre ou faire reconnaître de votre valeur ?",
  strength: {
    D1: "Vous savez ce qui vous distingue.",
    D2: "Vous savez défendre vos idées et vos choix.",
    D3: "Vous savez mettre votre valeur en mots.",
    D4: "Votre écoute est un atout.",
    D5: "Vos intentions se traduisent en actes.",
  } satisfies Record<Dimension, string>,
  direction: {
    D1: "Vous pouvez aussi reconnaître pleinement ce que vous apportez.",
    D2: "Vous pouvez aussi donner davantage de place à vos idées.",
    D3: "Vous pouvez aussi faire entendre votre voix, avec des mots qui vous ressemblent.",
    D4: "Vous pouvez aussi laisser davantage de place à l’échange.",
    D5: "Vous pouvez aussi transformer davantage vos intentions en actions.",
  } satisfies Record<Dimension, string>,
};

/** Rubrique 07. */
export const IMAGE = {
  already: "Dans vos échanges, vous veillez à la fois à la clarté de votre message et à la personne qui le reçoit. Ce que vous dites et la manière de le dire vont dans le même sens.",
  messageAhead: "Votre message est clair. L’attention portée à votre interlocuteur peut le rendre encore plus juste : tenir compte de ses attentes aide votre contribution à être bien comprise.",
  listenerAhead: "Vous accordez une vraie attention à votre interlocuteur. Votre message peut gagner en clarté, pour que votre contribution soit aussi visible que votre écoute.",
  openAlready: "Ce que vous voulez dire et la manière de le dire se rejoignent.",
};

/** Rubrique 08 — the situations are always named together, never one answer at a time. */
export const STAKES = {
  situations: { Q17: "les situations à fort enjeu", Q19: "les moments d’évaluation", Q29: "les émotions fortes", Q30: "les imprévus" } as Record<string, string>,
  already: (list: string) => `Dans ${list}, vous parvenez à garder vos repères et à mobiliser vos ressources.`,
  more: (list: string) => `Dans ${list}, mobiliser vos ressources semble plus variable. Ces moments peuvent devenir l’occasion d’expérimenter de nouveaux repères : une pause, une question, une préparation.`,
  openAlready: "Dans les moments importants, vous savez sur quoi vous appuyer.",
};

/** Rubrique 09 — dimension variant (doc 04 §5.1 lexical fields) and a concrete use. */
export const RESOURCE = {
  variant: {
    D1: "Elle touche à la façon dont vous reconnaissez vos qualités et ce qui vous distingue.",
    D2: "Elle touche à la façon dont vous prenez votre place et faites vos choix.",
    D3: "Elle touche à la façon dont vous mettez en mots votre valeur et votre contribution.",
    D4: "Elle touche à la façon dont vous créez et faites évoluer vos échanges.",
    D5: "Elle touche à la façon dont vous passez de l’intention à l’action.",
  } satisfies Record<Dimension, string>,
  use: {
    D1: "Par exemple, pour présenter votre parcours ou choisir un projet qui vous ressemble.",
    D2: "Par exemple, pour défendre une idée en réunion ou faire un choix important.",
    D3: "Par exemple, lors d’un entretien, d’une présentation ou d’un échange où votre message compte.",
    D4: "Par exemple, dans un travail en équipe ou un échange délicat.",
    D5: "Par exemple, pour mener à bien un projet qui compte pour vous, même quand il se complique.",
  } satisfies Record<Dimension, string>,
  open: {
    D1: "Votre regard sur vos propres qualités est une vraie ressource.",
    D2: "Votre façon de vous positionner est une vraie ressource.",
    D3: "Votre façon de mettre votre valeur en mots est une vraie ressource.",
    D4: "Votre façon d’être en relation est une vraie ressource.",
    D5: "Votre façon de passer à l’action est une vraie ressource.",
  } satisfies Record<Dimension, string>,
  fallback: "Vos réponses ne font pas ressortir, pour l’instant, une ressource assez nette pour être présentée ici. Les rubriques précédentes peuvent vous aider à repérer celles que vous souhaitez observer.",
};

/** Rubrique 10. */
export const VIGILANCE = {
  constat: {
    D1: "Reconnaître votre propre contribution semble encore demander un effort : plusieurs de vos réponses vont dans ce sens.",
    D2: "Affirmer vos idées et vos choix semble parfois plus difficile : plusieurs de vos réponses vont dans ce sens.",
    D3: "Mettre votre valeur en mots semble parfois plus difficile : plusieurs de vos réponses vont dans ce sens.",
    D4: "Ajuster vos échanges à votre interlocuteur semble parfois demander davantage d’attention : plusieurs de vos réponses vont dans ce sens.",
    D5: "Passer à l’action dans certaines situations semble parfois plus difficile : plusieurs de vos réponses vont dans ce sens.",
  } satisfies Record<Dimension, string>,
  understand: {
    D1: "Ce point peut apparaître quand il s’agit de parler de vous ou de votre parcours. Le regarder de près permet de mieux vous approprier ce que vous apportez déjà.",
    D2: "Ce point peut apparaître quand une décision ou une discussion compte pour vous. Le comprendre permet de donner à vos idées et à vos priorités la place qu’elles méritent.",
    D3: "Ce point peut apparaître au moment de vous présenter ou d’expliquer ce que vous faites. Le travailler permet de rendre votre contribution plus visible.",
    D4: "Ce point peut apparaître quand un échange devient délicat ou que le message passe mal. L’observer permet de construire des échanges plus justes, pour vous comme pour l’autre.",
    D5: "Ce point peut apparaître quand la situation se complique ou que l’enjeu monte. Le comprendre permet de repérer les appuis qui vous aident à avancer.",
  } satisfies Record<Dimension, string>,
  support: (dimensionLabel: string) => `Pour avancer sur ce point, vous pouvez vous appuyer sur la ressource présentée dans la rubrique précédente (${dimensionLabel}).`,
  open: {
    D1: "Donner sa juste place à votre contribution : voilà une piste à explorer.",
    D2: "Donner plus de place à vos idées et à vos choix : voilà une piste à explorer.",
    D3: "Trouver les mots qui rendent votre valeur visible : voilà une piste à explorer.",
    D4: "Ajuster vos échanges pour qu’ils vous ressemblent : voilà une piste à explorer.",
    D5: "Trouver vos appuis pour passer à l’action : voilà une piste à explorer.",
  } satisfies Record<Dimension, string>,
  fallback: "Vos réponses ne font pas ressortir de point de vigilance assez net pour être présenté ici. Cette absence est volontaire : elle évite de vous attribuer une difficulté que vos réponses ne montrent pas.",
};

/** Rubrique 11. */
export const AXIS = {
  open: (title: string) => `Une piste se dessine pour la suite : « ${title} ».`,
  support: (dimensionLabel: string) => `Cette piste peut s’appuyer sur une ressource déjà présente dans vos réponses (${dimensionLabel}).`,
  nuance: "Piste à explorer",
  consolidation: "Axe de consolidation",
};

/** Rubrique 12 — first-person fragments for the doc 04 §8.2 template « J’apporte … grâce à …, avec une attention particulière à … ». */
export const SIGNATURE = {
  fragments: {
    D1: { contribution: "une connaissance précise de mes qualités", maniere: "ma capacité à reconnaître les qualités qui reviennent dans mon parcours", repere: "ce qui me distingue" },
    D2: { contribution: "des idées et des choix qui donnent une direction", maniere: "la place que je donne à mes priorités", repere: "ce qui compte vraiment pour moi" },
    D3: { contribution: "une contribution exprimée avec des mots justes", maniere: "la clarté de mon message", repere: "ce que je veux faire comprendre" },
    D4: { contribution: "des échanges où chacun trouve sa place", maniere: "mon écoute et ma façon d’ajuster l’échange", repere: "la personne en face de moi" },
    D5: { contribution: "une manière d’agir fidèle à ce qui compte pour moi", maniere: "ma capacité à passer de l’intention à l’action", repere: "la cohérence entre ce que je dis et ce que je fais" },
  } satisfies Record<Dimension, { contribution: string; maniere: string; repere: string }>,
  shortLabel: { D1: "Vos qualités", D2: "Vos convictions", D3: "Vos mots", D4: "Votre écoute", D5: "Votre passage à l’action" } satisfies Record<Dimension, string>,
  open: (a: string, b: string) => `${a} et ${b.charAt(0).toLowerCase()}${b.slice(1)} : deux repères qui se retrouvent tout au long de vos réponses.`,
  nextFromVigilance: (dimensionLabel: string) => `Choisir une situation à venir où le point de vigilance présenté plus haut (${dimensionLabel}) peut apparaître, y tester une petite action, puis observer ce qu’elle change.`,
  openAnswerIntro: "Vous avez écrit, à la fin du test :",
};
