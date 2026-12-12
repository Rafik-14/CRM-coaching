import { test } from "node:test";
import assert from "node:assert/strict";
import { NAV_GROUPS, SITE_NAV } from "./nav";

test("menu: every page of the site is in exactly one group", () => {
  const inMenu = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href));
  assert.deepEqual([...inMenu].sort(), SITE_NAV.map((item) => item.href).sort());
});
