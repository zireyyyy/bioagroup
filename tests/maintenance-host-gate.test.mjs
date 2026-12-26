import test from "node:test";
import assert from "node:assert/strict";
import {onRequest} from "../functions/_middleware.js";

const secret="f".repeat(48);
const env={BIOA_SITE_MODE:"maintenance",BIOA_PREVIEW_SECRET:secret};
const navigation = {
  "Sec-Fetch-Mode":"navigate", "Sec-Fetch-Dest":"document", "Sec-Fetch-User":"?1", "Sec-Fetch-Site":"none"
};
const run=async (url,opts={})=>{
  let forwarded=0;
  const req=new Request(url,{method:opts.method||"GET",headers:{Accept:opts.accept||"text/html",...opts.headers,...(opts.cookie?{Cookie:opts.cookie}:{})}});
  if (opts.country !== undefined) Object.defineProperty(req, "cf", { value: { country: opts.country } });
  const response=await onRequest({request:req,env:opts.env||env,next:async()=>{forwarded++;return new Response("OK",{status:200,headers:{"Content-Type":"text/html"}});}});
  return {response,forwarded,text:await response.text()};
};

test("Production exact domains and www remain private without owner cookie",async()=>{
  for(const host of ["bioagroup.vn","www.bioagroup.vn","bioagroup.pages.dev"]){
    const r=await run("https://"+host+"/");
    assert.equal(r.response.status,503,host);
    assert.equal(r.forwarded,0);
    assert.match(r.response.headers.get("X-Robots-Tag")||"",/noindex/);
    const api=await run("https://"+host+"/api/lead/config");
    assert.equal(api.response.status,503);
    assert.equal(api.forwarded,0);
  }
});

test("Preview deployments and branch aliases show static UI without a secret",async()=>{
  for(const host of ["83ab482d.bioagroup.pages.dev","7a5f44e1.bioagroup.pages.dev","candidate-first-paint.bioagroup.pages.dev"]){
    for(const path of ["/","/en/","/about/","/assets/bioa-full.svg"]){
      const r=await run("https://"+host+path);
      assert.equal(r.response.status,200,host+path);
      assert.equal(r.forwarded,1);
      assert.match(r.response.headers.get("X-Robots-Tag")||"",/noindex/);
    }
  }
});

test("Public previews block backend API, owner access and unsafe methods",async()=>{
  const host="83ab482d.bioagroup.pages.dev";
  for(const path of ["/api/lead","/api/lead/config","/_bioa-access","/_bioa-access/exit"]){
    const r=await run("https://"+host+path);
    assert.equal(r.response.status,503,path);
    assert.equal(r.forwarded,0,path);
  }
  const post=await run("https://"+host+"/",{method:"POST"});
  assert.equal(post.response.status,503);
  assert.equal(post.forwarded,0);
});

test("All previews disallow robots indexing, unrelated hosts fail closed",async()=>{
  const robots=await run("https://83ab482d.bioagroup.pages.dev/robots.txt");
  assert.equal(robots.response.status,200);
  assert.equal(robots.forwarded,0);
  assert.match(robots.text,/Disallow: \//);
  for(const host of ["foo.pages.dev","bioagroup.pages.dev.evil.example","x.y.bioagroup.pages.dev","rogue.example"]){
    const r=await run("https://"+host+"/");
    assert.equal(r.response.status,503,host);
    assert.equal(r.forwarded,0);
  }
});

test("Production owner 14-day cookie sign-in remains host-bound",async()=>{
  const access=await run("https://bioagroup.vn/_bioa-access?key="+secret);
  assert.equal(access.response.status,303);
  const cookie=(access.response.headers.get("set-cookie")||"").split(";")[0];
  assert.match(cookie,/^__Host-bioa_preview=/);
  const owner=await run("https://bioagroup.vn/",{cookie});
  assert.equal(owner.response.status,200);
  assert.equal(owner.forwarded,1);
  const wrongHost=await run("https://bioagroup.pages.dev/",{cookie});
  assert.equal(wrongHost.response.status,503);
  const api=await run("https://bioagroup.vn/api/lead/config",{cookie});
  assert.equal(api.response.status,200);
  assert.equal(api.forwarded,1);
});

test("Public Production serves the eleven South-eastern Asia countries while the Preview API stays locked",async()=>{
  const publicEnv={BIOA_SITE_MODE:"public",BIOA_DEPLOY_ENV:"production"};
  for (const country of ["BN","KH","ID","LA","MY","MM","PH","SG","TH","TL","VN"]) {
    const r = await run("https://bioagroup.vn/", { env: publicEnv, country });
    assert.equal(r.response.status, 200, country);
    assert.equal(r.forwarded, 1, country);
  }
  const preview = { BIOA_SITE_MODE: "public" };
  assert.equal((await run("https://cms-preview.bioagroup.pages.dev/",{env:preview,country:"US"})).response.status,200);
  assert.equal((await run("https://cms-preview.bioagroup.pages.dev/api/lead/config",{env:preview,country:"US"})).response.status,503);
});

test("Out-of-region and unknown countries are blocked across Production pages, assets and APIs",async()=>{
  const publicEnv={BIOA_SITE_MODE:"public",BIOA_DEPLOY_ENV:"production"};
  const cases = [
    ["https://bioagroup.vn/en/", "US", "GET"],
    ["https://bioagroup.vn/sitemap.xml", "AU", "GET"],
    ["https://bioagroup.pages.dev/assets/bioa-full.svg", "JP", "HEAD"],
    ["https://3045c564.bioagroup.pages.dev/api/lead", "XX", "POST"],
    ["https://bioagroup.vn/", undefined, "GET"]
  ];
  for (const [url, country, method] of cases) {
    const r = await run(url, { env:publicEnv, country, method, headers:{"CF-IPCountry":"VN"} });
    assert.equal(r.response.status, 403, url);
    assert.equal(r.forwarded, 0);
    assert.match(r.response.headers.get("Cache-Control") || "", /no-store/);
    assert.match(r.response.headers.get("X-Robots-Tag") || "", /noindex/);
    if (method === "HEAD") assert.equal(r.text, "");
  }
});

test("New browser home visits default to VI in Vietnam and EN in the other ten Southeast Asian countries", async () => {
  const targets = [
    { host: "cms-preview.bioagroup.pages.dev", env: {}, preview: true },
    { host: "bioagroup.vn", env: { BIOA_SITE_MODE:"public", BIOA_DEPLOY_ENV:"production" }, preview: false }
  ];
  for (const { host, env, preview } of targets) {
    for (const country of ["VN", "BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "TL"]) {
      const { response, forwarded } = await run("https://" + host + "/?utm_source=qa", { env, country, headers: navigation });
      const vi = country === "VN";
      assert.equal(response.status, vi ? 200 : 302, country);
      assert.equal(forwarded, vi ? 1 : 0, country);
      assert.equal(response.headers.get("Location"), vi ? null : "/en/?utm_source=qa");
      assert.match(response.headers.get("Cache-Control"), /private, no-store/);
      assert.equal(Boolean(response.headers.get("X-Robots-Tag")), preview);
      assert.equal(response.headers.get("Set-Cookie"), null, "the default does not set a preference");
    }
  }
});

test("Manual language preferences, explicit links, prefetch and crawls do not get overridden by location", async () => {
  const host = "https://cms-preview.bioagroup.pages.dev";
  const via = { env: {}, country: "SG", headers: navigation };
  const vi = await run(host + "/", { ...via, cookie: "consent=x; __Host-bioa_lang=vi" });
  assert.equal(vi.response.status, 200);
  const en = await run(host + "/", { ...via, country: "VN", cookie: "__Host-bioa_lang=en; consent=x" });
  assert.equal(en.response.status, 302);
  assert.equal(en.response.headers.get("location"), "/en/");
  const cases = [
    ["/en/", { country: "VN", cookie: "__Host-bioa_lang=vi" }],
    ["/about/", { cookie: "__Host-bioa_lang=en" }],
    ["/en/about/", {}],
    ["/sitemap.xml", {}],
    ["/", { headers: { ...navigation, "Sec-Fetch-Site":"same-origin" } }],
    ["/", { headers: { ...navigation, "Sec-Purpose":"prefetch" } }],
    ["/", { headers: { ...navigation, "Sec-Fetch-Dest":"iframe" } }],
    ["/", { headers: { "Accept-Language":"en-US", "User-Agent":"Googlebot/2.1" } }],
    ["/", { method: "HEAD" }],
    ["/", { country: "US", headers: { ...navigation, "CF-IPCountry":"SG" } }],
    ["/", { country: undefined }]
  ];
  for (const [path, opts] of cases) {
    const { response } = await run(host + path, { ...via, ...opts });
    assert.equal(response.status, 200, path + JSON.stringify(opts));
    assert.equal(response.headers.get("Location"), null);
  }
  const maintenance = await run("https://bioagroup.vn/", { country: "SG", headers: navigation, cookie: "__Host-bioa_lang=en" });
  assert.equal(maintenance.response.status, 503);
  assert.equal(maintenance.response.headers.get("Location"), null);
  const outside = await run("https://bioagroup.vn/", {
    ...via, env: { BIOA_SITE_MODE:"public", BIOA_DEPLOY_ENV:"production" }, country: "JP", cookie: "__Host-bioa_lang=en"
  });
  assert.equal(outside.response.status, 403);
  assert.equal(outside.response.headers.get("Location"), null);
});

test("Verified Google Search crawlers can read canonical public pages from outside the region", async t => {
  const env = { BIOA_SITE_MODE:"public", BIOA_DEPLOY_ENV:"production" };
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://developers.google.com/crawling/ipranges/common-crawlers.json");
    assert.equal(options.redirect, "error");
    return Response.json({ prefixes: [
      { ipv4Prefix:"66.249.66.0/27" },
      { ipv6Prefix:"2001:4860:4801:10::/64" }
    ] });
  });
  const bot = (ip, userAgent = "Googlebot/2.1") => ({ "CF-Connecting-IP":ip, "User-Agent":userAgent });
  const params = { env, country:"US", headers:bot("66.249.66.1") };
  const closed = await run("https://bioagroup.vn/robots.txt", { ...params, env:{ ...env, BIOA_SITE_MODE:"maintenance" } });
  assert.match(closed.text, /Disallow: \//);
  assert.equal(mock.mock.callCount(), 0);

  for (const path of ["/", "/en/", "/robots.txt", "/sitemap.xml", "/assets/cms/example_image.webp"]) {
    const result = await run("https://bioagroup.vn" + path, params);
    assert.equal(result.response.status, 200, path);
    assert.equal(result.text, "OK", "same public route handler");
    assert.equal(result.response.headers.get("X-Robots-Tag"), null);
    assert.match(result.response.headers.get("Cache-Control"), /no-store/);
  }
  const v6 = await run("https://bioagroup.vn/en/", {
    ...params, method:"HEAD", headers:bot("2001:4860:4801:0010::4", "Mozilla/5.0 (compatible; Google-InspectionTool/1.0)")
  });
  assert.equal(v6.response.status, 200);
  const pseudo = await run("https://bioagroup.vn/en/", {
    ...params, headers:{ ...bot("240.0.0.1"), "CF-Connecting-IPv6":"2001:4860:4801:10::4" }
  });
  assert.equal(pseudo.response.status, 200);
  const crawlerNavigation = { ...navigation, ...params.headers };
  for (const country of ["SG", "US"]) for (const path of ["/", "/en/"]) {
    const result = await run("https://bioagroup.vn" + path, { ...params, country, headers: crawlerNavigation });
    assert.equal(result.response.status, 200, country + path);
    assert.equal(result.response.headers.get("Location"), null);
    assert.equal(result.response.headers.get("X-Robots-Tag"), null);
    assert.equal(result.text, "OK");
  }

  const blocked = [
    ["https://bioagroup.vn/", { headers:bot("66.249.66.32") }],
    ["https://bioagroup.vn/", { headers:bot("66.249.66.1", "Ordinary browser") }],
    ["https://bioagroup.vn/", { headers:bot("2001:4860:4801:11::4") }],
    ["https://bioagroup.vn/", { headers:{ ...bot("192.0.2.1"), "X-Forwarded-For":"66.249.66.1", "CF-Connecting-IPv6":"2001:4860:4801:10::4" } }],
    ["https://bioagroup.vn/", { headers:{ ...bot("66.249.66.1"), "CF-Worker":"another.example" } }],
    ["https://bioagroup.vn/", { method:"POST" }],
    ["https://bioagroup.vn/api/lead/config", {}],
    ["https://bioagroup.vn/%61pi/lead/config", {}],
    ["https://bioagroup.vn/_bioa-access", {}],
    ["https://3045c564.bioagroup.pages.dev/", {}]
  ];
  for (const [url, extra] of blocked) {
    const result = await run(url, { ...params, ...extra });
    assert.equal(result.response.status, 403, url);
    assert.equal(result.forwarded, 0, url);
  }
  assert.equal(mock.mock.callCount(), 1, "the verified list is reused");
});

test("Malformed or unavailable Google range data grants no access", async t => {
  const request = new Request("https://bioagroup.vn/", {
    headers: { "User-Agent":"Googlebot/2.1", "CF-Connecting-IP":"66.249.66.1" }
  });
  Object.defineProperty(request, "cf", { value:{ country:"US" } });
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ prefixes:[{ ipv4Prefix:"0.0.0.0/0" }] }));
  const malformed = await import("../lib/google-search-crawler.js?malformed");
  assert.equal(await malformed.isGoogleSearchCrawler(request), false);
  mock.mock.mockImplementation(async () => new Response(null, { status:503 }));
  const unavailable = await import("../lib/google-search-crawler.js?unavailable");
  assert.equal(await unavailable.isGoogleSearchCrawler(request), false);
});
