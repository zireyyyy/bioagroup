import assert from "node:assert/strict";
import { load } from "cheerio";
import { BUSINESS } from "../bioa-business.mjs";
import { R28C_RENAMES } from "../tests/r28-rewritten-slugs.mjs";

// Read-only HTTP checks. A local origin can exercise either Production mode during a rehearsal.
const [mode, originArg, expectedSnapshot] = process.argv.slice(2);
const apex = BUSINESS.domain;
const preview = "https://cms-preview.bioagroup.pages.dev";
const defaultOrigin = mode === "preview" ? preview : apex;
if (!["preview", "maintenance", "public", "outside"].includes(mode)) {
  console.error("Usage: node tools/r29-launch-smoke.mjs preview|maintenance|public|outside [origin] [snapshotSha]");
  process.exit(2);
}
const origin = new URL(originArg || defaultOrigin).origin;
let checks = 0;

async function read(url, status, method = "GET") {
  const r = await fetch(url, { method, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(20000) });
  const body = await r.text();
  assert.equal(r.status, status, `${url} ${method}`);
  checks++;
  return { body, headers: r.headers };
}

async function batch(items, handle) {
  for (let i = 0; i < items.length; i += 6) await Promise.all(items.slice(i, i + 6).map(handle));
}

const hasNoindex = value => /\bnoindex\b/i.test(value || "");
const deniesAll = text => /^Disallow:\s*\/\s*$/im.test(text);

async function checkWww() {
  const path = "/en/blog/?bioa_release_check=1";
  const r = await read("https://www.bioagroup.vn" + path, 301);
  assert.equal(r.headers.get("location"), apex + path, "www preserves path and query");
}

async function checkMaintenance() {
  const paths = ["/", "/en/", "/api/lead/config", "/sitemap.xml"];
  await batch(paths, async path => {
    const r = await read(origin + path, 503);
    assert.ok(hasNoindex(r.headers.get("x-robots-tag")), `maintenance noindex: ${path}`);
  });
  assert.ok(deniesAll((await read(origin + "/robots.txt", 200)).body), "maintenance robots.txt must block crawling");
  if (origin === apex) {
    const root = await read("https://bioagroup.pages.dev/", 503);
    assert.ok(hasNoindex(root.headers.get("x-robots-tag")), "Pages root remains private in maintenance");
    await checkWww();
  }
}

async function checkOutsideRegion() {
  await batch(["/", "/en/", "/sitemap.xml", "/assets/bioa-full.svg", "/api/lead/config"], async path => {
    const r = await read(origin + path, 403);
    assert.ok(hasNoindex(r.headers.get("x-robots-tag")), `geo response noindex: ${path}`);
    assert.match(r.headers.get("cache-control") || "", /no-store/i, `geo response cache: ${path}`);
  });
}

async function checkSite() {
  const isPreview = mode === "preview";
  const stamp = JSON.parse((await read(origin + "/_bioa-cms.json", 200)).body);
  assert.equal(stamp.mode, isPreview ? "live" : "release", "wrong content source");
  assert.ok(stamp.snapshotSha && stamp.commit, "missing release stamp");
  assert.deepEqual(stamp.waitingEn, [], "pending EN translations");
  if (expectedSnapshot) assert.equal(stamp.snapshotSha, expectedSnapshot, "release snapshot differs");

  const robots = (await read(origin + "/robots.txt", 200)).body;
  assert.equal(deniesAll(robots), isPreview, "unexpected robots crawl policy");
  if (!isPreview) assert.ok(robots.includes(apex + "/sitemap.xml"), "robots.txt does not advertise canonical sitemap");
  const config = await read(origin + "/api/lead/config", isPreview ? 503 : 200);
  if (!isPreview) {
    const info = JSON.parse(config.body);
    assert.equal(info.enabled, true, "Turnstile must be enabled");
    assert.equal(info.misconfigured, false, "Turnstile configuration mismatch");
    assert.ok(info.sitekey, "missing Turnstile site key");
    if (origin === apex) await checkWww();
  }

  const xml = (await read(origin + "/sitemap.xml", 200)).body;
  const $xml = load(xml, { xml: true });
  const all = $xml("url > loc").map((_, el) => new URL($xml(el).text())).get();
  assert.ok(all.length, "sitemap must contain pages");
  const urlSet = new Set(all.map(url => url.href));
  assert.equal(urlSet.size, all.length, "duplicate URL in sitemap");
  const viPosts = all.filter(url => /^\/blog\/(?!page\/)[^/]+\/$/.test(url.pathname)).length;
  const enPosts = all.filter(url => /^\/en\/blog\/(?!page\/)[^/]+\/$/.test(url.pathname)).length;
  assert.equal(stamp.blogPosts, 38, "unexpected R29 Blog count in release stamp");
  assert.equal(viPosts, stamp.blogPosts);
  assert.equal(enPosts, stamp.blogPosts);

  const media = new Set();
  await batch(all, async url => {
    assert.equal(url.origin, apex, "noncanonical sitemap origin");
    const page = await read(origin + url.pathname, 200);
    const $ = load(page.body);
    assert.match(page.headers.get("content-type") || "", /text\/html/i, url.pathname);
    assert.equal(hasNoindex(page.headers.get("x-robots-tag")), isPreview, `indexing header: ${url.pathname}`);
    assert.ok(!hasNoindex($('meta[name="robots"]').attr("content")), `sitemap page has meta noindex: ${url.pathname}`);
    assert.equal($('link[rel="canonical"]').attr("href"), url.href, `canonical: ${url.pathname}`);
    const lang = url.pathname.startsWith("/en/") ? "en" : "vi";
    assert.equal($("html").attr("lang"), lang, `language: ${url.pathname}`);
    for (const locale of ["vi", "en", "x-default"]) {
      const href = $(`link[rel="alternate"][hreflang="${locale}"]`).attr("href");
      assert.ok(urlSet.has(href), `missing alternate ${locale}: ${url.pathname}`);
    }
    if (/^\/(?:en\/)?blog\/(?!page\/)[^/]+\/$/.test(url.pathname)) {
      const cover = new URL($('meta[property="og:image"]').attr("content"));
      assert.equal(cover.origin, apex, `noncanonical Blog cover: ${url.pathname}`);
      media.add(cover.pathname);
    }
  });

  const redirects = Object.entries(R28C_RENAMES).flatMap(([from, to]) =>
    ["", "/en"].map(prefix => [`${prefix}/blog/${from}/`, `${prefix}/blog/${to}/`]));
  await batch(redirects, async ([from, to]) => {
    const r = await read(origin + from, 301);
    assert.equal(new URL(r.headers.get("location"), origin).pathname, to, `old Blog URL: ${from}`);
    assert.ok(urlSet.has(apex + to), `missing redirect destination: ${to}`);
  });
  await batch([...media], async path => {
    const asset = await read(origin + path, 200, "HEAD");
    assert.match(asset.headers.get("content-type") || "", /^image\//i, path);
  });
  const missing = await read(origin + "/r29-probe-not-found/", 404);
  const errorPage = load(missing.body);
  assert.equal(errorPage("html").attr("lang"), "en", "404 must default to EN");
  assert.ok(hasNoindex(errorPage('meta[name="robots"]').attr("content")), "404 must be noindex");
  return { snapshot: stamp.snapshotSha, commit: stamp.commit, sitemap: all.length, viPosts, enPosts, blogRedirects: redirects.length, blogImages: media.size };
}

try {
  const checksByMode = { maintenance: checkMaintenance, outside: checkOutsideRegion, preview: checkSite, public: checkSite };
  const result = await checksByMode[mode]();
  console.log(JSON.stringify({ mode, origin, checks, ...result }, null, 2));
} catch (e) {
  console.error(`R29 HTTP check failed after ${checks} successful responses: ${e.message}`);
  process.exitCode = 1;
}
