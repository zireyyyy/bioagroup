import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { reserveHeroGround } from "../tools/cms-hero-art.mjs";
import { liveSnapshot } from "../tools/cms-snapshot.mjs";

const registry = JSON.parse(await fs.readFile(new URL("../cms/registry.json", import.meta.url), "utf8"));
const hero = registry.pages.home.images.find(slot => slot.id === "home_01725156");

const rectangle = (width, height, background) => sharp({create: {width, height, channels: 3, background}}).png().toBuffer();

async function photograph(width, height){
  const productTop = Math.round(height * .22);
  const groundTop = Math.round(height * .91);
  const productWidth = Math.round(width * .14);
  return sharp({create: {width, height, channels: 3, background: "#dad2c5"}}).composite([
    {input: await rectangle(width, height - groundTop, "#405b25"), top: groundTop, left: 0},
    {input: await rectangle(productWidth, groundTop - productTop, "#b86849"), top: productTop, left: Math.round(width * .32)},
    {input: await rectangle(productWidth, groundTop - productTop, "#a8a9b8"), top: productTop, left: Math.round(width * .52)},
  ]).webp().toBuffer();
}

test("hero layout keeps the desktop file and reserves mobile space using the same upload", async t => {
  const img = {
    asset: {_id: "image-main", url: "https://cdn.example.test/main", mimeType: "image/webp", dim: {width: 1920, height: 1012}}
  };
  const images = [{slotId: hero.id, img, altVi: "Ảnh BIO-A", altEn: "BIO-A image", lightSurface: "#c4bbb1"}];
  const downloads = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const request = new URL(url);
    if (request.hostname.endsWith(".sanity.io")){
      assert.doesNotMatch(JSON.parse(options.body).query, /mobileImage/);
      return Response.json({result: {images, pages: [], blog: [], careers: [], seo: [], legal: []}});
    }
    assert.equal(request.pathname, "/main");
    const {searchParams} = request;
    const crop = {
      rect: searchParams.get("rect"),
      width: Number(searchParams.get("w")),
      height: Number(searchParams.get("h"))
    };
    const body = await photograph(crop.width, crop.height);
    downloads.push({crop, body});
    return new Response(body);
  });
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "bioa-native-img-"));
  t.after(() => fs.rm(outDir, {recursive: true, force: true}));
  const snapshot = await liveSnapshot({pid: "example", token: "test", outDir, registry});
  const files = snapshot.images[hero.id].files;
  const {surface, ground} = snapshot.images[hero.id].mobileHero;
  assert.equal(surface, "#c4bbb1");
  assert.ok(ground >= .25 && ground < .26);
  assert.deepEqual(downloads.map(d => d.crop), [
    {rect: "0,0,1920,1012", width: 1920, height: 1012},
    {rect: "252,0,1417,1012", width: 1417, height: 1012}
  ]);
  const [desktopFile, mobileFile] = hero.targets.map(target => files[target.key]);
  assert.deepEqual(await fs.readFile(path.join(outDir, "assets", path.basename(desktopFile))), downloads[0].body);
  const mobile = await fs.readFile(path.join(outDir, "assets", path.basename(mobileFile)));
  assert.notDeepEqual(mobile, downloads[1].body);
  const {width, height} = await sharp(mobile).metadata();
  assert.deepEqual([width, height], [1417, 1012]);
});

test("an unrecognized foreground does not reserve an image overlay", async () => {
  const solid = await sharp({create: {width: 320, height: 256, channels: 3, background: "#724cad"}}).webp().toBuffer();
  assert.equal(await reserveHeroGround(solid), null);
});
