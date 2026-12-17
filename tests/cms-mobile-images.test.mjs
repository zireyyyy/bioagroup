import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { liveSnapshot } from "../tools/cms-snapshot.mjs";

const registry = JSON.parse(await fs.readFile(new URL("../cms/registry.json", import.meta.url), "utf8"));
const hero = registry.pages.home.images.find(slot => slot.id === "home_01725156");

test("one source renders both native hero targets using only CDN crops", async t => {
  const img = {
    asset: {_id: "image-main", url: "https://cdn.example.test/main", mimeType: "image/webp", dim: {width: 1920, height: 1012}}
  };
  const images = [{slotId: hero.id, img, altVi: "Ảnh BIO-A", altEn: "BIO-A image", lightSurface: "#c4bbb1"}];
  const downloads = [];
  const body = Buffer.alloc(128);
  body.write("WEBP", 8);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new URL(url);
    if (request.hostname.endsWith(".sanity.io")){
      assert.doesNotMatch(JSON.parse(options.body).query, /mobileImage/);
      return Response.json({result: {images, pages: [], blog: [], careers: [], seo: [], legal: []}});
    }
    assert.equal(request.pathname, "/main");
    const {searchParams} = request;
    downloads.push({
      rect: searchParams.get("rect"),
      width: Number(searchParams.get("w")),
      height: Number(searchParams.get("h"))
    });
    return new Response(body);
  });
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "bioa-native-img-"));
  t.after(() => fs.rm(outDir, {recursive: true, force: true}));
  const snapshot = await liveSnapshot({pid: "example", token: "test", outDir, registry});
  const files = snapshot.images[hero.id].files;
  assert.deepEqual(snapshot.images[hero.id].mobileHero, {surface: "#c4bbb1"});
  assert.deepEqual(downloads, [
    {rect: "0,0,1920,1012", width: 1920, height: 1012},
    {rect: "414,0,1093,1012", width: 1093, height: 1012}
  ]);
  for (const file of Object.values(files)){
    assert.deepEqual(await fs.readFile(path.join(outDir, "assets", path.basename(file))), body);
  }
});
