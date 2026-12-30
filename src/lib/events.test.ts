import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { recapFormSchema } from "./events";

describe("recap video link", () => {
  const url = recapFormSchema.shape.videoUrl;
  it("accepts https only", () => {
    assert.ok(url.safeParse("https://youtu.be/abc").success);
    assert.ok(!url.safeParse("javascript:alert(1)").success);
    assert.ok(!url.safeParse("data:text/html,x").success);
    assert.ok(!url.safeParse("http://exemple.fr").success);
  });
  it("may be left empty", () => assert.ok(url.safeParse("").success));
});
