import { test } from "node:test";
import assert from "node:assert/strict";
import { ObjectStorage, s3ConfigFromEnv } from "./object-storage";

const config = {
  endpoint: "https://s3.example.test",
  bucket: "crm-files",
  accessKeyId: "AKIDEXAMPLE",
  secretAccessKey: "test-secret-not-real",
  region: "us-east-1",
};

function fakeFetch(status = 200, body = "") {
  const calls: Request[] = [];
  const impl = (async (input: RequestInfo | URL) => {
    calls.push(input as Request);
    return new Response(status === 204 ? null : body, { status });
  }) as typeof fetch;
  return { calls, impl };
}

test("S3 settings: all four required, endpoint must be https", () => {
  assert.equal(s3ConfigFromEnv({}), null);
  assert.equal(s3ConfigFromEnv({ S3_ENDPOINT: "https://x", S3_BUCKET: "b", S3_ACCESS_KEY_ID: "k" }), null);
  assert.deepEqual(
    s3ConfigFromEnv({ S3_ENDPOINT: "https://s3.pub1.infomaniak.cloud/", S3_BUCKET: "b", S3_ACCESS_KEY_ID: "k", S3_SECRET_ACCESS_KEY: "s" }),
    { endpoint: "https://s3.pub1.infomaniak.cloud", bucket: "b", accessKeyId: "k", secretAccessKey: "s", region: "us-east-1" },
  );
  assert.throws(() => s3ConfigFromEnv({ S3_ENDPOINT: "http://x", S3_BUCKET: "b", S3_ACCESS_KEY_ID: "k", S3_SECRET_ACCESS_KEY: "s" }));
});

test("upload: signed PUT to <endpoint>/<bucket>/<key>", async () => {
  const f = fakeFetch(200);
  await new ObjectStorage(config, f.impl).put("abc.pdf", new Uint8Array([1, 2, 3]));
  const req = f.calls[0];
  assert.equal(req.method, "PUT");
  assert.equal(req.url, "https://s3.example.test/crm-files/abc.pdf");
  assert.match(req.headers.get("authorization") ?? "", /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/\d{8}\/us-east-1\/s3\/aws4_request/);
  assert.ok(req.headers.get("x-amz-content-sha256"));
});

test("download returns the bytes; errors are reported", async () => {
  const ok = fakeFetch(200, "hello");
  assert.equal((await new ObjectStorage(config, ok.impl).get("a.txt")).toString(), "hello");
  await assert.rejects(new ObjectStorage(config, fakeFetch(404).impl).get("a.txt"));
  await assert.rejects(new ObjectStorage(config, fakeFetch(500).impl).put("a.txt", new Uint8Array([1])));
});

test("delete: a missing file is not an error", async () => {
  await new ObjectStorage(config, fakeFetch(204).impl).delete("a.txt");
  await new ObjectStorage(config, fakeFetch(404).impl).delete("a.txt");
  await assert.rejects(new ObjectStorage(config, fakeFetch(403).impl).delete("a.txt"));
});

test("keys must be plain file names (no path tricks)", () => {
  const s = new ObjectStorage(config);
  for (const bad of ["../x", "a/b", "", ".hidden", "a b"]) assert.throws(() => s.url(bad), bad);
  assert.equal(s.url("event-1f2e.webp"), "https://s3.example.test/crm-files/event-1f2e.webp");
});
