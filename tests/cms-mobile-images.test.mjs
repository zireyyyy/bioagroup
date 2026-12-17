import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { imageFraming, liveSnapshot } from "../tools/cms-snapshot.mjs";

const registry = JSON.parse(await fs.readFile(new URL("../cms/registry.json", import.meta.url), "utf8"));

const hero = registry.pages.home.images.find(slot => slot.id === "home_01725156");
const [desktop, phone] = hero.targets;
const img = {
  asset: {_id: "image-main", url: "https://cdn.example.test/main", mimeType: "image/webp", dim: {width: 1920, height: 1012}}
};

test("wide hero keeps its existing desktop crop and leaves room for mobile copy", () => {
  assert.equal(imageFraming(img, desktop, 1920, 1012), null);
  const framed = imageFraming(img, phone, 780, 943);
  assert.ok(framed.rect.w > 1700, "mobile uses most of the source before the viewport crop");
  assert.equal(framed.rect.h, 1012);
  assert.ok(framed.h < 943 * 0.55, "no extreme magnification");
  assert.ok(framed.edges.top > framed.edges.bottom, "subject sits below the copy");
  assert.equal(framed.edges.top + framed.h + framed.edges.bottom, 943);
  assert.equal(framed.edges.left + framed.w + framed.edges.right, 780);
  assert.equal(imageFraming(img, {kind: "img", frames: {390: {w: 390, h: 900, fit: "contain"}}}, 780, 943), null);
});

test("one upload produces both hero files at their original frame proportions", async t => {
  const images = [{slotId: hero.id, img, altVi: "Ảnh BIO-A", altEn: "BIO-A image"}];
  const downloads = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new URL(url);
    if (request.hostname.endsWith(".sanity.io")){
      assert.doesNotMatch(JSON.parse(options.body).query, /mobileImage/);
      return Response.json({result: {images, pages: [], blog: [], careers: [], seo: [], legal: []}});
    }
    assert.equal(request.pathname, "/main");
    const width = Number(request.searchParams.get("w")), height = Number(request.searchParams.get("h"));
    downloads.push({width, height});
    const center = await sharp({
      create: {width: Math.round(width / 3), height: Math.round(height / 3), channels: 3, background: "#147046"}
    }).png().toBuffer();
    const webp = await sharp({create: {width, height, channels: 3, background: "#dacabc"}})
      .composite([{input: center, gravity: "centre"}]).webp().toBuffer();
    return new Response(webp);
  });
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "bioa-img-"));
  t.after(() => fs.rm(outDir, {recursive: true, force: true}));
  const snapshot = await liveSnapshot({pid: "example", token: "test", outDir, registry});
  assert.equal(downloads.length, 2);
  assert.deepEqual(downloads[0], {width: 1920, height: 1012});
  assert.ok(downloads[1].height < 500);
  for (const [target, width, height] of [[desktop, 1920, 1012], [phone, 780, 943]]){
    const filename = path.basename(snapshot.images[hero.id].files[target.key]);
    const result = await sharp(await fs.readFile(path.join(outDir, "assets", filename))).metadata();
    assert.equal(result.width, width);
    assert.equal(result.height, height);
  }
});
