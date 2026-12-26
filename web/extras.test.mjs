import { test } from "node:test";
import assert from "node:assert/strict";
import { ClientRouter } from "./client_engines.js";

test("router covers all 19 engine routes consistently", () => {
  const trackA = [
    "photo-transformation",
    "privacy-protection",
    "media-library",
    "api-sdk",
  ];
  const trackB = [
    "beauty-makeup",
    "skin-transformation",
    "user-avatar-customization",
    "accessories-styling",
    "hair-hairstyle",
    "clinic-simulation",
    "avatar-production",
    "face-transformation",
    "body-transformation",
    "motion-tracking",
  ];
  const trackC = [
    "video-transformation",
    "fashion-virtual-tryon",
    "continuous-morph",
    "ai-generation",
    "voice-character",
  ];

  for (const id of trackA) assert.equal(ClientRouter.pick(id, { gpu: false }), "client");
  for (const id of trackB) assert.equal(ClientRouter.pick(id, { gpu: true }), "local");
  for (const id of trackC) {
    assert.equal(ClientRouter.pick(id, { gpu: true }), "cloud");
    assert.equal(ClientRouter.pick(id, { gpu: false }), "local");
  }
});

test("photo-transformation honestly requires browser Canvas inside Node", async () => {
  const { PhotoTransformation } = await import("./client_engines.js");
  await assert.rejects(
    () => PhotoTransformation.run(new Blob([]), []),
    /Canvas API is only available in a browser/i,
  );
});
