import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { collectErrors, visitor } from "./helpers";

/** The public website: every page opens, without errors, and passes the automatic accessibility checks. */

const PAGES = [
  "/",
  "/methode",
  "/accompagnements",
  "/accompagnements/parcours-signature",
  "/bilan-de-competences",
  "/pour-qui",
  "/transformations",
  "/evenements",
  "/a-propos",
  "/le-chant-du-merle",
  "/contact",
  "/reserver",
  "/faq",
];

test.describe("site public", () => {
  for (const path of PAGES) {
    test(`page ${path}`, async ({ browser }) => {
      const { page, context } = await visitor(browser);
      const errors = collectErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page).toHaveTitle(/.+/);
      // Accessibility: no serious or critical problem found by axe (contrast, labels, names, structure…).
      const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      const serious = a11y.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), "accessibilité").toEqual([]);
      expect(errors, "erreurs dans le navigateur").toEqual([]);
      await context.close();
    });
  }

  test("le menu mène à chaque page", async ({ browser }) => {
    const { page, context } = await visitor(browser);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    const menu = nav.getByRole("button", { name: "Menu" });
    for (const [label, path] of [
      ["La Méthode JG®", /\/methode/],
      ["Transformations", /\/transformations/],
      ["Accompagnements", /\/accompagnements/],
      ["Bilan de compétences", /\/bilan-de-competences/],
      ["Pour qui ?", /\/pour-qui/],
      ["À propos", /\/a-propos/],
      ["Événements", /\/evenements/],
      ["Le Chant du Merle", /\/le-chant-du-merle/],
      ["Contact", /\/contact/],
    ] as const) {
      await menu.click();
      await nav.getByRole("link", { name: new RegExp(`^${label.replace("?", "\\?")}`) }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    // Escape closes the panel and gives the focus back to the button.
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
    // « Accueil » is the logo.
    await page.getByRole("link", { name: /accueil/i }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await context.close();
  });

  test("plan du site et robots", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("/evenements");
    expect((await request.get("/robots.txt")).status()).toBe(200);
  });

  // Jérémy is still validating the legal points (« Modifications 2.1 »): CGV and mentions légales are not published.
  test("CGV et mentions légales pas encore publiées", async ({ request }) => {
    for (const path of ["/cgv", "/mentions-legales", "/confidentialite", "/cookies"]) {
      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
    }
  });
});
