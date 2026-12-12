/** Public website navigation (brief « Architecture visuelle du site JG® »). */
export const SITE_NAV = [
  { href: "/", label: "Accueil" },
  { href: "/methode", label: "La Méthode JG®" },
  { href: "/accompagnements", label: "Accompagnements" },
  { href: "/bilan-de-competences", label: "Bilan de compétences" },
  { href: "/pour-qui", label: "Pour qui ?" },
  { href: "/transformations", label: "Transformations" },
  { href: "/a-propos", label: "À propos" },
  { href: "/evenements", label: "Événements" },
  { href: "/le-chant-du-merle", label: "Le Chant du Merle | Mon premier roman" },
  { href: "/contact", label: "Contact" },
] as const;

type SitePath = (typeof SITE_NAV)[number]["href"];
const page = (href: SitePath, hint: string) => ({ ...SITE_NAV.find((item) => item.href === href)!, hint });

/**
 * The menu, in three groups (Dec. 2026): a full-width panel on computers, a side sheet on phones and tablets.
 * Every page of SITE_NAV must be here (checked by nav.test.ts). `hint` is shown on computers only.
 */
export const NAV_GROUPS = [
  {
    title: "Découvrir",
    items: [
      page("/", "La page d’ouverture du site"),
      page("/methode", "Clarifier, révéler, incarner"),
      page("/transformations", "Deux cas pratiques : Yannick et Alexandre"),
    ],
  },
  {
    title: "Se faire accompagner",
    items: [
      page("/accompagnements", "Focus Décisif, Architecture Identitaire, Parcours Signature"),
      page("/bilan-de-competences", "Faire le point sur votre parcours"),
      page("/pour-qui", "Particuliers, entreprises, cabinets RH, écoles"),
    ],
  },
  {
    title: "Jérémy Galéa",
    items: [
      page("/a-propos", "Mon parcours"),
      page("/evenements", "Conférences et ateliers"),
      page("/le-chant-du-merle", "Le livre"),
      page("/contact", "Échanger sur votre situation"),
    ],
  },
] as const;

/**
 * Le Révélateur (Test Signature JG®), shown only when the test is switched on (REVELATEUR_ENABLED, read by the server
 * header): a gold-outlined button in the bar, and « Exclusivité JG · Test de personnalité » in the menu.
 */
export const TEST_NAV_ITEM = {
  href: "/revelateur",
  label: "Le Révélateur, test de personnalité, exclusivité JG",
  kicker: "Exclusivité JG",
  title: "Test de personnalité Le Révélateur",
  short: "Le Révélateur",
} as const;

/**
 * CGV and Mentions légales stay unpublished (pages answer 404, no links) until Jérémy has validated the legal points
 * of his business status (« Modifications 2.1 »). Set to true to publish them again.
 */
export const LEGAL_PAGES_PUBLISHED = false;

const LEGAL_PAGES = [
  { href: "/cgv", label: "CGV" },
  { href: "/mentions-legales", label: "Mentions légales" },
] as const;

/** Small links at the bottom of every page. */
export const LEGAL_NAV = [{ href: "/faq", label: "FAQ" }, ...(LEGAL_PAGES_PUBLISHED ? LEGAL_PAGES : [])];

export const BOOKING_LABEL = "Réserver un échange stratégique";

/**
 * Link to the online booking page. `source` tells the CRM which button was used,
 * `profil` pre-selects the client type (particulier, entrepreneur, entreprise, cabinet_rh, ecole).
 */
export function bookingHref(source: string, profil?: string) {
  const params = new URLSearchParams({ source });
  if (profil) params.set("profil", profil);
  return `/reserver?${params}`;
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
