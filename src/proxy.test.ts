import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Every CRM page folder must be in the proxy matcher (login redirect) and in robots.txt's disallow list.
 * The pages are protected by requireCoach() anyway; this keeps visitors from even seeing the empty CRM shell.
 */
const ROOT = path.join(process.cwd(), "src");
const crmFolders = readdirSync(path.join(ROOT, "app", "(coach)"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

test("every CRM page folder is in the proxy matcher", () => {
  const proxy = readFileSync(path.join(ROOT, "proxy.ts"), "utf8");
  for (const f of crmFolders) assert.ok(proxy.includes(`"/${f}/:path*"`), `/${f} missing from src/proxy.ts matcher`);
});

test("every CRM page folder is disallowed in robots.txt", () => {
  const robots = readFileSync(path.join(ROOT, "app", "robots.ts"), "utf8");
  for (const f of crmFolders) assert.ok(robots.includes(`"/${f}"`), `/${f} missing from src/app/robots.ts`);
});
