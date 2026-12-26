import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PhotoTransformation, PrivacyProtection,
  MediaLibrary, ApiSdk, ClientRouter
} from "./client_engines.js";

test("router: 4 موتور سبک → client", () => {
  for (const id of ["photo-transformation","privacy-protection",
                    "media-library","api-sdk"]) {
    assert.equal(ClientRouter.pick(id, { gpu: true }), "client");
  }
});

test("router: GPU-only → cloud", () => {
  assert.equal(ClientRouter.pick("ai-generation", { gpu: true }), "cloud");
  assert.equal(ClientRouter.pick("ai-generation", { gpu: false }), "local");
});

test("privacy: hash خروجی ۶۴ کاراکتر hex", async () => {
  const blob = new Blob([new Uint8Array([1,2,3,4])]);
  const h = await PrivacyProtection.hashBlob(blob);
  assert.equal(h.length, 64);
  assert.match(h, /^[0-9a-f]{64}$/);
});

test("privacy: hash پایدار است", async () => {
  const a = new Blob([new Uint8Array([9,9,9])]);
  const h1 = await PrivacyProtection.hashBlob(a);
  const h2 = await PrivacyProtection.hashBlob(a);
  assert.equal(h1, h2);
});

test("media-library: metadata فایل", async () => {
  const f = new File([new Uint8Array(100)], "x.txt", { type: "text/plain" });
  const info = await MediaLibrary.inspect(f);
  assert.equal(info.name, "x.txt");
  assert.equal(info.size, 100);
  assert.equal(info.sha256.length, 64);
});

test("api-sdk: خطای HTTP", async () => {
  await assert.rejects(
    () => ApiSdk.call("http://127.0.0.1:1", "photo-transformation", {}),
    /fetch|HTTP|connection/i
  );
});
