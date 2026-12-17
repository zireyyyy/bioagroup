import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { liveSnapshot } from "../tools/cms-snapshot.mjs";

const registry = JSON.parse(await fs.readFile(new URL("../cms/registry.json", import.meta.url), "utf8"));

const hero = registry.pages.home.images.find(slot => slot.id === "home_01725156");
const [desktop, phone] = hero.targets;
const img = {
  asset: {_id: "image-main", url: "https://cdn.example.test/main", mimeType: "image/webp", dim: {width: 1920, height: 1012}}
};

test("one upload provides desktop and mobile hero crops without altering CDN pixels", async t => {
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
    const crop = request.searchParams.get("rect").split(",").map(Number);
    const center = await sharp({
      create: {width: Math.round(width / 3), height: Math.round(height / 3), channels: 3, background: "#147046"}
    }).png().toBuffer();
    const webp = await sharp({create: {width, height, channels: 3, background: "#dacabc"}})
      .composite([{input: center, gravity: "centre"}]).webp().toBuffer();
    downloads.push({width, height, crop, webp});
    return new Response(webp);
  });
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "bioa-img-"));
  t.after(() => fs.rm(outDir, {recursive: true, force: true}));
  const snapshot = await liveSnapshot({pid: "example", token: "test", outDir, registry});
  assert.equal(downloads.length, 2);
  const rep = snapshot.images[hero.id];
  assert.match(rep.mobileHeroBackdrop, /^#[a-f0-9]{6}$/);
  for (const [target, width, height, index] of [[desktop, 1920, 1012, 0], [phone, 780, 842, 1]]){
    const filename = path.basename(snapshot.images[hero.id].files[target.key]);
    assert.equal(downloads[index].width, width);
    assert.equal(downloads[index].height, height);
    assert.deepEqual(await fs.readFile(path.join(outDir, "assets", filename)), downloads[index].webp);
  }
  assert.deepEqual(downloads[0].crop, [0, 0, 1920, 1012]);
  assert.ok(downloads[1].crop[2] > 900);
  assert.equal(downloads[1].crop[3], 1012);

  images[0].img = {...img, asset: {...img.asset, dim: {width: 768, height: 1024}}};
  const portrait = await liveSnapshot({pid: "example", token: "test", outDir, registry});
  assert.equal(portrait.images[hero.id].mobileHeroBackdrop, undefined);
});
