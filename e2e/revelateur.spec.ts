import { expect, test, type Page } from "@playwright/test";

/**
 * Le Révélateur, end to end on the production build: the visitor enters, answers the 30 questions, passes the
 * open question and reaches « Vérifiez vos réponses » with every answer saved. Animations are reduced (the site
 * then skips the opening film and the long transitions), which keeps the journey fast and steady.
 * Needs REVELATEUR_ENABLED=true (set in the CI workflow).
 */
test.describe("Le Révélateur", () => {
  test.setTimeout(420_000);

  test("30 réponses, puis la page de vérification", async ({ browser }) => {
    const ip = `10.${rnd()}.${rnd()}.${rnd()}`;
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
      extraHTTPHeaders: { "x-forwarded-for": ip },
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    const crashes: string[] = [];
    page.on("pageerror", (e) => crashes.push(e.message));

    await page.goto("/revelateur");
    await page.getByRole("button", { name: /Entrer dans Le Révélateur/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Le Révélateur" })).toBeVisible();
    await page.getByRole("button", { name: /Je commence l.expérience/ }).click();
    await page.waitForURL(/\/revelateur\/experience/);

    let answered = 0;
    for (let step = 0; step < 80 && !(await reviewShown(page)); step++) {
      const options = page.getByRole("radiogroup", { name: "Choisissez votre réponse" }).getByRole("radio");
      const openAnswer = page.getByRole("textbox", { name: "Votre réponse (facultative)" });
      const seriesIntro = page.locator("section[aria-label^='Série']");

      if (await seriesIntro.isVisible()) {
        // The series title keeps a slow ambient motion, so it is never « stable »: click without waiting for that.
        await seriesIntro.click({ force: true });
        await expect(seriesIntro).toBeHidden({ timeout: 10_000 }).catch(() => {});
      } else if (await openAnswer.isVisible()) {
        await openAnswer.fill("Avancer avec plus de clarté.");
        await page.getByRole("button", { name: "Continuer" }).click();
      } else if ((await options.count()) === 5 && (await options.first().isEnabled())) {
        const statement = page.getByRole("heading", { level: 2 }).first();
        const text = (await statement.textContent()) ?? "";
        await options.nth(answered % 5).click();
        answered++;
        // Wait until the next screen (next statement, series intro, open question or review) replaces this one.
        await expect(page.getByRole("heading", { level: 2, name: text, exact: true })).toHaveCount(0, { timeout: 15_000 });
      } else {
        await page.waitForTimeout(300);
      }
    }

    await expect(page.getByRole("heading", { name: "Vérifiez vos réponses" })).toBeVisible();
    expect(answered, "questions answered").toBe(30);
    await expect(page.getByRole("button", { name: /Modifier la réponse à la question \d+/ })).toHaveCount(30);
    await expect(page.getByRole("button", { name: "Je confirme mes réponses" })).toBeEnabled();
    expect(crashes, "erreurs JavaScript").toEqual([]);
    await context.close();
  });
});

const reviewShown = (page: Page) => page.getByRole("heading", { name: "Vérifiez vos réponses" }).isVisible();
const rnd = () => Math.floor(Math.random() * 250) + 1;
