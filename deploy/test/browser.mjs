// Part of smoke.sh: a visitor sends the contact form, then the coach logs in and finds them, through Caddy.
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const open = async () => (await browser.newContext({ ignoreHTTPSErrors: true, baseURL: "https://localhost" })).newPage();
try {
  const visitor = await open();
  await visitor.goto("/contact");
  await visitor.getByLabel(/^Nom/).fill("Testeur");
  await visitor.getByLabel(/^Prénom/).fill("Camille");
  await visitor.getByLabel(/^E-mail/).fill("visiteur@example.test");
  await visitor.getByLabel(/^Votre message/).fill("Message de test.");
  await visitor.getByRole("checkbox", { name: /J’accepte/ }).check();
  await visitor.getByRole("button", { name: "Envoyer mon message" }).click();
  await visitor.getByText("Merci, votre message est bien envoyé.").first().waitFor();

  const coach = await open();
  await coach.goto("/connexion");
  await coach.locator('input[name="email"]').fill(process.env.SEED_COACH_EMAIL);
  await coach.locator('input[name="password"]').fill(process.env.SEED_COACH_PASSWORD);
  await coach.getByRole("button", { name: "Se connecter" }).click();
  await coach.waitForURL(/\/tableau-de-bord/);
  await coach.goto("/contacts");
  await coach.getByText("visiteur@example.test").first().waitFor();
} finally {
  await browser.close();
}
