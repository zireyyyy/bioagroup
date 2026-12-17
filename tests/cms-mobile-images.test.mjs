import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { isMobileImageTarget, supportsMobileImage } from "../cms/image-targets.mjs";
import { liveSnapshot, sha256 } from "../tools/cms-snapshot.mjs";

const registry = JSON.parse(await fs.readFile(new URL("../cms/registry.json", import.meta.url), "utf8"));

test("CMS mobile images follow existing targets and keep the main-image fallback", async t => {
  const slots = Object.values(registry.pages).flatMap(page => page.images);
  const hero = slots.find(slot => slot.id === "home_01725156");
  const paired = slots.find(slot => slot.id === "cosmetics_7e96a6d5");
  const shared = slots.find(slot => slot.id === "about_dee7c4c9");
  const mobileOnly = slots.find(slot => slot.id === "home_a60226ea");
  assert.ok(supportsMobileImage(hero) && supportsMobileImage(paired));
  assert.ok(!supportsMobileImage(shared) && !supportsMobileImage(mobileOnly));
  const makeImage = name => ({
    asset: {_id: "image-" + name, url: "https://cdn.example.test/" + name, mimeType: "image/webp", dim: {width: 2400, height: 1400}}
  });
  const main = makeImage("main"), mobile = makeImage("mobile");
  const images = [hero, paired, shared, mobileOnly].map(slot => ({
    slotId: slot.id, img: main, mobileImg: mobile, altVi: "Ảnh BIO-A", altEn: "BIO-A image"
  }));
  const downloads = new Map();
  const webp = Buffer.alloc(100);
  webp.write("WEBP", 8);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new URL(url);
    if (request.hostname.endsWith(".sanity.io")){
      assert.match(JSON.parse(options.body).query, /"mobileImg": mobileImage/);
      return Response.json({result: {images, pages: [], blog: [], careers: [], seo: [], legal: []}});
    }
    const name = request.pathname.slice(1);
    downloads.set(sha256(name + request.search).slice(0, 10), name);
    return new Response(webp);
  });
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "bioa-img-"));
  t.after(() => fs.rm(outDir, {recursive: true, force: true}));
  const snapshot = () => liveSnapshot({pid: "example", token: "test", outDir, registry});
  const sourceOf = file => downloads.get(file.match(/-([a-f0-9]{10})-\d+x\d+\.webp$/)[1]);
  const first = await snapshot();
  for (const slot of [hero, paired, shared, mobileOnly]){
    for (const target of slot.targets){
      const expected = supportsMobileImage(slot) && isMobileImageTarget(target) ? "mobile" : "main";
      assert.equal(sourceOf(first.images[slot.id].files[target.key]), expected);
    }
  }
  delete images[0].mobileImg;
  const fallback = await snapshot();
  assert.ok(Object.values(fallback.images[hero.id].files).every(file => sourceOf(file) === "main"));
});
