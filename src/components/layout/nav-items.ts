import { CalendarDays, Columns3, Home, Settings, Sparkles, Users, type LucideIcon } from "lucide-react";

/**
 * CRM menu (restyle v5, Dec. 2026). Ordered like Jérémy's day: what is happening today, then the people
 * (prospects → clients), then the test, then the settings. Each entry opens its main page; its detailed pages
 * are listed under it (opened with a click on the chevron, never on mouse-over).
 * `also` lists other pages that keep the entry highlighted.
 */
export type NavChild = { href: string; label: string };
export type NavItem = { href: string; label: string; icon: LucideIcon; also: readonly string[]; children: readonly NavChild[] };

export const navItems: readonly NavItem[] = [
  {
    href: "/tableau-de-bord",
    label: "Accueil",
    icon: Home,
    also: ["/analyses"],
    children: [
      { href: "/tableau-de-bord", label: "Vue d’ensemble" },
      { href: "/analyses", label: "Analyses" },
    ],
  },
  {
    href: "/calendrier",
    label: "Agenda",
    icon: CalendarDays,
    also: ["/taches", "/mes-evenements"],
    children: [
      { href: "/calendrier", label: "Calendrier" },
      { href: "/taches", label: "Tâches" },
      { href: "/mes-evenements", label: "Événements" },
      { href: "/mes-evenements/nouveau", label: "Nouvel événement" },
    ],
  },
  { href: "/pipeline", label: "Pipeline", icon: Columns3, also: [], children: [] },
  {
    href: "/contacts",
    label: "Clients",
    icon: Users,
    also: ["/activite"],
    children: [
      { href: "/contacts", label: "Tous les contacts" },
      { href: "/activite", label: "Activité du site" },
      { href: "/contacts/export", label: "Exporter (CSV)" },
    ],
  },
  {
    href: "/test-signature",
    label: "Révélateur",
    icon: Sparkles,
    also: [],
    children: [
      { href: "/test-signature?vue=tests", label: "Tests réalisés" },
      { href: "/test-signature?vue=relances", label: "Rapports à relancer" },
      { href: "/test-signature?vue=rappels", label: "Rappels à effectuer" },
      { href: "/test-signature?vue=rdv", label: "Appels découverte" },
    ],
  },
  {
    href: "/parametres",
    label: "Réglages",
    icon: Settings,
    also: [],
    children: [
      { href: "/parametres?onglet=general", label: "Général" },
      { href: "/parametres?onglet=forfaits", label: "Accompagnements" },
      { href: "/parametres?onglet=reservation", label: "Réservation en ligne" },
      { href: "/parametres?onglet=agenda", label: "Agenda" },
      { href: "/parametres?onglet=emails", label: "E-mails" },
      { href: "/parametres?onglet=notes", label: "Modèles de note" },
      { href: "/parametres?onglet=questionnaire", label: "Questionnaire" },
      { href: "/parametres?onglet=pipeline", label: "Pipeline" },
    ],
  },
];

/** Every destination, flat (command palette). */
export const allDestinations = navItems.flatMap((i) =>
  i.children.length
    ? i.children.map((c) => ({ ...c, group: i.label, icon: i.icon }))
    : [{ href: i.href, label: i.label, group: i.label, icon: i.icon }],
);
