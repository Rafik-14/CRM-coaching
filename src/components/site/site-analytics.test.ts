import { test } from "node:test";
import assert from "node:assert/strict";
import { beforeSend } from "./site-analytics";

const ev = (url: string) => beforeSend({ type: "pageview", url });

test("analytics: private links with a token are never counted", () => {
  for (const path of ["/rdv/abc", "/questionnaire/abc", "/preferences/abc", "/inscription/abc", "/reserver/seance/abc", "/revelateur/rapport/abc"]) {
    assert.equal(ev(`https://www.jeremygalea.com${path}`), null, path);
  }
});

test("analytics: query string dropped except utm_* tags", () => {
  assert.equal(ev("https://www.jeremygalea.com/revelateur?utm_source=linkedin&email=a%40b.fr&t=1")?.url, "https://www.jeremygalea.com/revelateur?utm_source=linkedin");
  assert.equal(ev("https://www.jeremygalea.com/accompagnements?x=1")?.url, "https://www.jeremygalea.com/accompagnements");
  assert.equal(ev("https://www.jeremygalea.com/reserver")?.url, "https://www.jeremygalea.com/reserver");
});
