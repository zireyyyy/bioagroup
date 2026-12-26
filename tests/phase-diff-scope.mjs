// Phase scope gate: current dist/ may differ from the previous phase's dist snapshot ONLY inside the
// declared scope. Usage: node tests/phase-diff-scope.mjs <baselineDir> <phase>[+<phase>...]
// A combined phase (e.g. P1+P2+P4) checks the union of scopes against an older snapshot.
// Each scope lists [route regex, element selector] pairs whose outerHTML may change; everything else
// (all other elements, all other files) must stay byte-identical.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { load } from "cheerio";
import { stripCyrillicJsComments, removeTraceMarkup } from "../bioa-source-hygiene.mjs";
import { R27_PENDING, R28C_RENAMES, R28_REWRITTEN } from "./r28-rewritten-slugs.mjs";
// The 29 R27 pending-rewrite articles under their R27 and their final (R28c) slugs.
const R28_ALL = [...new Set([...R27_PENDING, ...R28_REWRITTEN])];

const SCOPES = {
  // P1: Home bundle gains the canonical icon CSS (style#bioa-home-refine) — Home only.
  P1: [[/^(en\/)?index\.html$/, "style#bioa-home-refine"]],
  // P2: Tablet-only CSS inside the existing owners (sourceComponentCss in both shells; modal CSS in bioa-v3).
  P2: [[/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"], [/\.html$/, "style#bioa-v3"]],
  // P4: head metadata only.
  P4: [[/\.html$/, "title"], [/\.html$/, 'meta[name="description"]'], [/\.html$/, 'meta[property="og:title"]'], [/\.html$/, 'meta[name="twitter:title"]'], [/\.html$/, 'link[rel="canonical"]']],
  // R1: only new legacy-slug redirect pages (files added, see below); no existing file may change.
  R1: [],
  // R2: Blog index/pagination title tag h2 -> h1.
  R2: [[/^(en\/)?blog\/(page\/\d+\/)?index\.html$/, ".blog-hero .title"]],
  // R3: Merywood JSON-LD and WP reader-time beacon removed.
  R3: [[/\.html$/, 'script[type="application/ld+json"]'], [/\.html$/, 'script[id^="hs-reader-timer-js"]']],
  // R12: the six live OSS library tags point to /assets/vendor (files under assets/vendor/ added, see below).
  R12: ["swiper-style-css", "swiper-script-js", "smooth-scrollbar-script-js", "jquery-js", "wp-hooks-js", "wp-i18n-js"].map(id => [/\.html$/, "#" + id]),
  // R13: format toggles (label + href), their inline script (VI label), VI packaging card text, VI dropdown placeholder.
  R13: [[/\.html$/, "[data-formats-toggle]"], [/\.html$/, 'script:contains("data-formats-toggle")'], [/^(contract-manufacturing-cosmetics\/)?index\.html$/, ".product"], [/\.html$/, "#ddType .dd-label"]],
  // R15: Merywood identity: obfuscated Merywood mailboxes (Careers/Privacy/Cookie), Blog share links, head identity tags.
  R15: [[/^(en\/)?(careers|privacy-policy|cookie-policy)\/index\.html$/, "a[href^='/cdn-cgi/l/email-protection'], a[href='mailto:contact@bioagroup.vn'], .mwc-copy, .mwc-hrcard__email"],
    [/^(en\/)?blog\/[^/]+\/index\.html$/, ".btp-share__link"], [/\.html$/, 'meta[property="og:url"]'], [/\.html$/, 'meta[property="url"]'],
    [/\.html$/, 'link[href*="merywood.com/wp-json"], link[rel="shortlink"], link[rel="apple-touch-icon"], meta[name="msapplication-TileImage"]'],
    [/^(en\/)?contract-manufacturing-cosmetics\/index\.html$/, 'meta[property^="og:image"]']],
  // R21: chat preview reply copy inside the chat script (design/markup unchanged).
  R21: [[/\.html$/, "script#bioa-contact-fab-js"]],
  // R24: ROADMAP-R5 sync script (Home, and now Cosmetics), HOWWORKS-T1 Tablet CSS in both shells,
  // CONTENT-C1 Footer columns (recruitment + Shipping links removed, hidden surplus items unlinked) and About team CTA.
  // Careers + legacy recruitment slugs become redirect stubs, sitemap drops Careers (file-level rules below).
  R24: [[/^(en\/)?(contract-manufacturing-cosmetics\/)?index\.html$/, "script#bioa-roadmap-coldload-sync"],
    [/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"],
    [/\.html$/, ".footer-top__menu"], [/^(en\/)?about\/index\.html$/, ".mwa-team__btn"]],
  // R24CL (owner 2026-11-11, delivery cleanup): Cyrillic comments removed from inline style/script (proven
  // comment-only by tests/cleanup-comment-only-proof.mjs), EMAIL-PILL-1 in the shared/Home style owners, the two
  // CF7 scripts removed (CF7-JS-1), the Privacy/Cookie policy body (LEGAL-B1). File-level rules below cover the
  // CF7 form aria-label, Cyrillic HTML comments and the served main.js.
  R24CL: [[/\.html$/, "style"], [/\.html$/, "script:not([src])"], [/\.html$/, "script#contact-form-7-js, script#swv-js"], [/\.html$/, "script#main-js"],
    [/^(en\/)?(privacy-policy|cookie-policy)\/index\.html$/, "section.policy-wrapper"]],
  // R24FD (owner 2026-11-11, final delivery): RUNTIME-SELFHOST-1 tag URLs (runtime files added below),
  // TRACKER-1 dead WordPress tracker/emoji scripts removed, CAREERS-1 Footer recruitment items restored and
  // About team CTA -> Careers (new Careers pages + stubs: file-level rules below), LEGAL-B2 policy body.
  R24FD: [[/\.html$/, "link#contact-form-7-css, script#modal-js, script#input-js"],
    [/\.html$/, 'script[id^="mw-wac-tracker-js"], script#wp-emoji-settings, script:contains("mw-guard"), script:contains("script#wp-emoji-settings")'],
    [/\.html$/, ".footer-top__menu"], [/^(en\/)?about\/index\.html$/, ".mwa-team__btn"],
    [/^(en\/)?(privacy-policy|cookie-policy)\/index\.html$/, "section.policy-wrapper"]],
  // R24OX (owner-reported fixes 2026-11-12): FONT-SOURCE-1 new main.css URL (file rule below), FORM-LABEL-1 VI submit
  // label, CAREERS-ENDING-1 detail article, COOKIE-WORDING-1 policy body, About CTA title word joiner.
  R24OX: [[/\.html$/, "link#main-css"], [/\.html$/, "#get-a-quote .cf-modal__button"],
    [/^(en\/)?(privacy-policy|cookie-policy)\/index\.html$/, "section.policy-wrapper"],
    [/^(tuyen-dung|en\/careers)\/[a-z0-9-]+\/index\.html$/, ".mwc-single"], [/^(en\/)?about\/index\.html$/, ".mwa-cta__title"]],
  // R24OY (owner 2026-11-12): CTA-ARROW-1 contact CTA [text + arrow] on the Home/Services block and the Blog TOC
  // (button markup + the TOC icon-slot rule in the Blog style owner), LEGAL-B3 shorter policy body.
  R24OY: [[/\.html$/, ".whatsapp__btn"], [/^(en\/)?blog\/[^/]+\/index\.html$/, ".bb-toc__cta-btn"],
    [/^(en\/)?blog\/(.+\/)?index\.html$/, "style#bioa-blog-style"],
    [/^(en\/)?(privacy-policy|cookie-policy)\/index\.html$/, "section.policy-wrapper"]],
  // R24RC (release readiness 2026-11-12): CTA-TYPE-1 desktop label/arrow scale of the contact CTA, one rule in
  // the BIO-A transform style owner (style#bioa-v3).
  R24RC: [[/\.html$/, "style#bioa-v3"]],
  // R25CMS (Sanity CMS integration 2026-11-13): with the CMS disabled (no SANITY_PROJECT_ID, Production today) the
  // build must stay byte-identical: no element and no file may change.
  R25CMS: [],
  // R26 SEO-HEAD-1 (2026-11-15): head only — hreflang vi/en/x-default links added next to the canonical, og:locale
  // follows the page language; sitemap.xml may only drop the noindex policy pages (checked below).
  R26: [[/\.html$/, 'link[rel="alternate"][hreflang]'], [/\.html$/, 'meta[property="og:locale"]']],
  // R27 (owner one-pass cleanup 2026-11-16): F01 narrow Footer rule + F02 modal keyboard (shared style/script owners,
  // modal dialog attributes), honest chat CTA row, F03 Home reviews block removed, Merywood MOQ figures -> project-based,
  // scenario "sample" labels, decorative file-name alts, About temporary-image alts, Careers status copy, per-page
  // descriptions (Cosmetics, Services, Blog page 2), Blog pending-rewrite (list/nav/robots) and the serum title claim.
  R27: [[/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"], [/\.html$/, "#bioa-contact-fab"],
    [/\.html$/, "script:not([src])"], [/\.html$/, "#get-a-quote"],
    [/\.html$/, 'img[alt="icon"], img[alt="talk"], img[alt="hands"], img[alt="blank"], img[alt="cert"], img[alt="whiteboxes"], img[alt=""]'],
    [/^(en\/)?index\.html$/, ".block-reviews"], [/^(en\/)?index\.html$/, ".block-products-desctop"], [/^(en\/)?index\.html$/, ".block-products-mobile"],
    // R27b: Home packaging carousel without food-supplement products, formats panel headings, hidden Footer surplus
    // labels emptied, Careers role pages say "not hiring" first and are noindex.
    [/^(en\/)?index\.html$/, ".formats__panel-title"], [/\.html$/, ".bioa-footer-nav-unused"],
    [/^(tuyen-dung|en\/careers)\/[a-z0-9-]+\/index\.html$/, '.mwc-intro, meta[name="robots"]'],
    [/^(en\/)?(contract-manufacturing-cosmetics|dich-vu-khac)\/index\.html$/, ".block-reviews"],
    [/^(en\/)?(contract-manufacturing-cosmetics|dich-vu-khac|blog\/page\/\d+)\/index\.html$/, 'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]'],
    [/^(en\/)?about\/index\.html$/, ".mwa-hero img, .mwa-team__media img"],
    [/^(tuyen-dung|en\/careers)\/index\.html$/, ".mwc-roles__eyebrow, .mwc-roles__sub, .mwc-hero3__scroll, .mwc-card__loc"],
    [/^(tuyen-dung|en\/careers)\/[a-z0-9-]+\/index\.html$/, ".mwc-pill"],
    [/^(en\/)?blog\/(page\/\d+\/)?index\.html$/, "main"],
    [/^(en\/)?blog\/[a-z0-9-]+\/index\.html$/, 'meta[name="robots"], .bb-post-nav'],
    [/^(en\/)?blog\/dia-chi-gia-cong-cac-loai-serum-dac-tri-dat-chuan\/index\.html$/, 'title, meta[property="og:title"], meta[name="twitter:title"], h1, img[alt^="Gia Công Serum"], a.btp-share__link[href^="mailto:"]']],
  // R28 (owner master prompt 2026-11-19): ICON-LIST-1 (Mobile process-list BIO-A slot) + CHAT-TEASER-M1 (Mobile teaser
  // auto-hide) in the Home/shared owners; BLOG-REWRITE of the 29 noindex pending articles (head, article body, JSON-LD,
  // share links); TITLECASE-ACRONYM (SPF/UV/UVA/TP.HCM kept upper case in VI headings, also in 2 approved articles).
  // The CMS content stamp _bioa-cms.json is checked below. Pending articles stay noindex and out of the sitemap.
  R28: [[/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"], [/\.html$/, "script:not([src])"],
    [new RegExp("^(en\\/)?blog\\/(" + R28_ALL.join("|") + ")\\/index\\.html$"),
      'title, meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"], main, a.btp-share__link'],
    [/^blog\/(10-tieu-chi-quan-trong-cac-boss-can-luu-y-khi-gia-cong-kem-chong-nang|dia-chi-gia-cong-san-xuat-my-pham-uy-tin-chat-luong-tai-tphcm)\/index\.html$/, "h1, h2, h3, .bb-toc"]],
  // R28b (owner fix after the R28 Preview review): SERVICE-CARD-ICON-1/-SPACE-1 (Mobile "Dịch Vụ Bio-A Group" card
  // CSS in the Home owner) and CHAT-RESTORE-1 (consultation popup bottom row + Esc). BLOG-PREVIEW-LIST is off in this
  // default (Production) build, so no Blog list, sitemap or article may change here.
  R28b: [[/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"], [/\.html$/, "script:not([src])"], [/\.html$/, "#bioa-contact-fab"]],
  // R28c (owner 2026-11-20): the 29 rewritten articles are published (robots), Blog lists and previous/next links take
  // all 38 articles, 13 articles move to a new slug and their old URL becomes a 301 redirect page. Whole-file changes
  // (old slug -> redirect page, new slug page, list pages 3-6) and sitemap/redirect-map changes are checked below.
  R28c: [[/^(en\/)?blog\/[a-z0-9-]+\/index\.html$/, 'meta[name="robots"], .bb-post-nav'], [/^(en\/)?blog\/(page\/\d+\/)?index\.html$/, "main"]],
  // R28d CHAT-RESTORE-2 (owner FAIL 2026-11-21): the consultation popup's approved C4B/C7 form is back (markup, chat
  // script, its CSS in the Home/shared shell); intro + local reply wording; hand-off link styles. Chat owner only.
  R28d: [[/\.html$/, "style#bioa-home-refine"], [/\.html$/, "style#bioa-shared-shell"], [/\.html$/, "script:not([src])"], [/\.html$/, "#bioa-contact-fab"]],
  // R28d-D1 (owner 2026-11-23, VI frozen): EN copy follows the current VI. ONLY the three EN pages, ONLY the sections whose
  // EN text was rewritten; every VI page and every other element must stay byte-identical.
  R28dD1: [[/^en\/index\.html$/, ".block-title .text-large, .block-why-choose-us, .block-we-produce, .bioa-produce-mobile-clean, .block-how-works, .block-product-formats .formats__note, .block-right-choice, .block-roadmap"],
    [/^en\/about\/index\.html$/, ".mwa-produce"], [/^en\/contract-manufacturing-cosmetics\/index\.html$/, ".bioa-cosmetics-categories, .block-we-conduct"]],
  // R29 (owner 2026-12-18, docs/r29/FACTORY_FACTS.md + go-live runbook): approved factory facts, EN consultation CTA, Mother & Baby
  // removed from menus/forms, EN factory name, remembered language choice. Shared shell first, then the edited page sections.
  R29: [
    [/\.html$/, 'script[src="/assets/js/bioa-language.js"], script#bioa-swiper-a11y-vi, .bioa-lang, .bioa-mobile-menu-lang, .header__btn .btn__text, .bioa-footer-company-info__title, .footer-top__nav, .wpcf7-checkbox'],
    [/^(en\/)?index\.html$/, ".block-title, ul.list, ul.info, .big-labels, .block-we-produce, .bioa-produce-mobile-clean, .block-how-works, .block-product-formats, .block-right-choice, .whatsapp, .content > button .btn__text, .button-wrapper .btn__text"],
    [/^(en\/)?about\/index\.html$/, ".mwa-hero__content > button .btn__text, .mwa-stats, .mwa-story__text, .mwa-vgrid, .mwa-pgrid"],
    [/^(en\/)?contacts\/index\.html$/, "#bioa-contacts-jsonld, .contacts-title-wrapper, .contacts-map-block, .contacts-faq-block"],
    [/^(en\/)?contract-manufacturing-cosmetics\/index\.html$/, 'style#bioa-cert-card-marks, meta[name="description"], meta[property="og:description"], meta[name="twitter:description"], .block-info, .block-why-choose-us, #why-choose-us, .block-reviews, .bioa-cosmetics-categories, .certifications, .block-we-conduct, .content > button .btn__text, .button-wrapper .btn__text'],
    [/^(en\/)?dich-vu-khac\/index\.html$/, ".step__info, .whatsapp, .content > button .btn__text"]
  ]
};
const R28C_OLD = Object.keys(R28C_RENAMES), R28C_NEW = Object.values(R28C_RENAMES);
// R28c whole-file allowances: a renamed article's old page became a redirect page to its new URL; a new-slug page; a
// Blog list page (3-6 were redirect pages while their posts were pending).
function r28cFile(f, y){
  const m = f.match(/^(en\/)?blog\/([a-z0-9-]+)\/index\.html$/), pre = f.startsWith("en/") ? "/en" : "";
  if (m && R28C_RENAMES[m[2]] && y && y.includes('bioa-legacy-redirect" content="' + pre + "/blog/" + R28C_RENAMES[m[2]] + '/"')) return "old slug -> 301 redirect page";
  if (m && R28C_NEW.includes(m[2])) return "article under its new slug";
  if (/^(en\/)?blog\/page\/[2-6]\/index\.html$/.test(f)) return "Blog list page";
  return null;
}
// R24FD CAREERS-1: the Careers pages that may be added/replaced, and the stub targets they may get.
const CAREER_PAGE = /^(tuyen-dung\/([a-z0-9-]+\/)?|en\/careers\/([a-z0-9-]+\/)?)index\.html$/;
const CAREER_STUB = /^(en\/)?(careers\/([a-z0-9-]+\/)?|tuyen-dung\/([a-z0-9-]+\/)?|tuyen-dung-rd\/|tuyen-dung-nv-sales\/)index\.html$/;
const careerTarget = y => /bioa-legacy-redirect" content="(\/tuyen-dung\/|\/en\/careers\/)/.test(y);
// R29 (E items): exact VI translations of the source accessibility labels; any other aria-label change still fails.
const R29_ARIA = { "Open main menu": "Mở trình đơn chính", "Close main menu": "Đóng trình đơn chính", "Toggle content": "Mở hoặc thu gọn nội dung",
  "Prev slide": "Mục trước", "Previous slide": "Mục trước", "Next slide": "Mục tiếp theo" };
const [, , base, phase] = process.argv;
const phases = (phase || "").split("+"), scope = phases.flatMap(p => SCOPES[p] || []);
if (!base || !phases.every(p => SCOPES[p]) || !existsSync(base)){ console.error("usage: phase-diff-scope.mjs <baselineDir> <" + Object.keys(SCOPES).join("|") + ">"); process.exit(2); }

const list = d => { const out = []; (function w(x){ for (const f of readdirSync(x)){ const p = path.join(x, f); statSync(p).isDirectory() ? w(p) : out.push(path.relative(d, p).split(path.sep).join("/")); } })(d); return out.sort(); };
const a = list(base), b = list("dist");
const fails = [], changed = [];
for (const f of new Set([...a, ...b])){
  if (phases.includes("R28c")){
    const inA = a.includes(f), inB = b.includes(f);
    if (inA && inB && readFileSync(path.join(base, f)).equals(readFileSync(path.join("dist", f)))) continue;
    const why = f.endsWith(".html") ? r28cFile(f, inB ? readFileSync(path.join("dist", f), "utf8") : null) : (f === "_bioa-redirects.json" ? "redirect map" : null);
    if (why && inB){ changed.push(f + " [R28c " + why + "]"); continue; }
    if (f === "sitemap.xml" && inA && inB){
      const urls = z => new Set([...readFileSync(z, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
      const ua = urls(path.join(base, f)), ub = urls(path.join("dist", f)), diff = [...ua].filter(u => !ub.has(u)).concat([...ub].filter(u => !ua.has(u)));
      const ok = u => { const m = u.match(/bioagroup\.vn\/(?:en\/)?blog\/([a-z0-9-]+)\/$/); return (m && R28_ALL.includes(m[1])) || /bioagroup\.vn\/(en\/)?blog\/page\/[2-6]\/$/.test(u)
        || (phases.includes("R27") && (/bioagroup\.vn\/(en\/)?(privacy-policy|cookie-policy)\/$/.test(u) || /bioagroup\.vn\/(tuyen-dung|en\/careers)\/[a-z0-9-]+\/$/.test(u)))
        || (phases.includes("R24FD") && /bioagroup\.vn\/(tuyen-dung|en\/careers)\//.test(u)); };
      if (diff.some(u => !ok(u))) fails.push(f + ": sitemap changed beyond R28c Blog URLs: " + diff.filter(u => !ok(u)).slice(0, 5).join(" "));
      else changed.push(f + " [R28c " + diff.length + " Blog URL changes]");
      continue; }
  }
  if (!a.includes(f) || !b.includes(f)){ const legacyStub = phases.includes("R1") && !a.includes(f) && /bioa-legacy-redirect/.test(readFileSync(path.join("dist", f), "utf8"));
    const vendorFile = phases.includes("R12") && !a.includes(f) && f.startsWith("assets/vendor/");
    const r29File = phases.includes("R29") && !a.includes(f) && f === "assets/js/bioa-language.js";
    const fd = phases.includes("R24FD") && !a.includes(f) && (/^assets\/runtime\/(merywood-modal\.js|merywood-input\.js|cf7-styles\.css)$/.test(f)
      || CAREER_PAGE.test(f) || (CAREER_STUB.test(f) && careerTarget(readFileSync(path.join("dist", f), "utf8"))));
    if (!legacyStub && !vendorFile && !fd && !r29File && !(phases.includes("P4") && f === "sitemap.xml" && !a.includes(f)) && !(phases.includes("R27") && f === "_bioa-redirects.json" && !a.includes(f))
      && !(phases.includes("R28") && f === "_bioa-cms.json" && !a.includes(f) && readFileSync(path.join("dist", f), "utf8") === '{\n "mode": "off"\n}\n')) fails.push(f + ": file added/removed"); else changed.push(f + " [added]"); continue; }
  const x = readFileSync(path.join(base, f)), y = readFileSync(path.join("dist", f));
  if (x.equals(y)) continue;
  if (phases.includes("R24FD") && f === "sitemap.xml"){ // only Careers URLs may be added
    const urls = s => new Set([...s.toString("utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
    const ua = urls(x), ub = urls(y), gone = [...ua].filter(u => !ub.has(u)), added = [...ub].filter(u => !ua.has(u));
    if (gone.length || added.some(u => !/bioagroup\.vn\/(tuyen-dung|en\/careers)\//.test(u))) fails.push(f + ": sitemap changed beyond Careers addition"); else changed.push(f + " [+" + added.length + " careers]");
    continue; }
  if (phases.includes("R24FD") && f.endsWith(".html") && (CAREER_PAGE.test(f) || (CAREER_STUB.test(f) && careerTarget(y.toString("utf8"))))){
    changed.push(f + " [Careers page/stub]"); continue; }
  if (phases.includes("R27") && f === "sitemap.xml"){ // R27: only pending-rewrite Blog articles and retired Blog index pages may disappear
    const urls = z => new Set([...z.toString("utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
    const ua = urls(x), ub = urls(y), gone = [...ua].filter(u => !ub.has(u)), added = [...ub].filter(u => !ua.has(u));
    const pend = new Set(R28_ALL);
    const ok = u => { const m = u.match(/bioagroup\.vn\/(?:en\/)?blog\/([a-z0-9-]+)\/$/); return (m && pend.has(m[1])) || /bioagroup\.vn\/(en\/)?blog\/page\/[3-6]\/$/.test(u) || /bioagroup\.vn\/(en\/)?(privacy-policy|cookie-policy)\/$/.test(u) || /bioagroup\.vn\/(tuyen-dung|en\/careers)\/[a-z0-9-]+\/$/.test(u); };
    if (added.length || gone.some(u => !ok(u))) fails.push(f + ": sitemap changed beyond R27 Blog pending/retired pages");
    else changed.push(f + " [-" + gone.length + " pending/retired Blog URLs]");
    continue; }
  if (phases.includes("R27") && f === "_bioa-redirects.json"){ changed.push(f + " [R27b 301 map]"); continue; }
  if (phases.includes("R27") && /^(en\/)?blog\/page\/[3-6]\/index\.html$/.test(f) && new RegExp('bioa-legacy-redirect" content="' + (f.startsWith("en/") ? "/en" : "") + '/blog/"').test(y.toString("utf8"))){
    changed.push(f + " [retired Blog index page -> redirect to Blog home]"); continue; }
  if (phases.includes("R26") && f === "sitemap.xml"){ // R26: only the noindex policy pages may disappear
    const urls = s => new Set([...s.toString("utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
    const ua = urls(x), ub = urls(y), gone = [...ua].filter(u => !ub.has(u)), added = [...ub].filter(u => !ua.has(u));
    const policy = /bioagroup\.vn\/(en\/)?(privacy-policy|cookie-policy)\/$/;
    if (added.length || gone.some(u => !policy.test(u))) fails.push(f + ": sitemap changed beyond the noindex policy pages");
    else changed.push(f + " [-" + gone.length + " noindex policy pages]");
    continue; }
  if (phases.includes("R24") && f === "sitemap.xml"){ // only the two Careers URLs may disappear
    const urls = s => new Set([...s.toString("utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
    const ua = urls(x), ub = urls(y), gone = [...ua].filter(u => !ub.has(u)), added = [...ub].filter(u => !ua.has(u));
    if (added.length || gone.some(u => !/\/careers\/$/.test(u))) fails.push(f + ": sitemap changed beyond Careers removal"); else changed.push(f + " [-" + gone.length + " careers]");
    continue; }
  if (phases.includes("R24") && f.endsWith(".html") && /bioa-legacy-redirect" content="(\/en)?\/contacts\/"/.test(y.toString("utf8"))
      && /^(en\/)?(careers|tuyen-dung-rd|tuyen-dung-nv-sales)\/index\.html$/.test(f)){ changed.push(f + " [redirect stub -> contacts]"); continue; }
  if (phases.includes("R24CL") && f === "assets/runtime/merywood-main.js"){ // CLEANUP-1: comment removal only
    if (stripCyrillicJsComments(x.toString("utf8")) === y.toString("utf8")) changed.push(f + " [Cyrillic comments removed]"); else fails.push(f + ": changed beyond comment removal");
    continue; }
  if (phases.includes("R24OX") && f === "assets/runtime/merywood-main.css"){ // FONT-SOURCE-1: only the 6 static Manrope @font-face removed
    const before = x.toString("utf8"), after = y.toString("utf8");
    const faces = before.match(/@font-face\s*\{[^}]*\}/g) || [];
    if (faces.length === 6 && before.replace(/@font-face\s*\{[^}]*\}/g, "") === after) changed.push(f + " [6 static Manrope @font-face removed]"); else fails.push(f + ": changed beyond the @font-face removal");
    continue; }
  if (!f.endsWith(".html")){ fails.push(f + ": non-HTML file changed"); continue; }
  const sels = scope.filter(([re]) => re.test(f)).map(([, s]) => s);
  if (!sels.length){ fails.push(f + ": changed outside scope"); continue; }
  const strip = buf => { const $ = load(buf.toString("utf8"), { decodeEntities: false });
    if (phases.includes("R24CL")){ $("form.wpcf7-form[aria-label]").attr("aria-label", "(cf7)"); removeTraceMarkup($); }
    if (phases.includes("R29") && !f.startsWith("en/")) $("[aria-label]").each((_, e) => { const vi = R29_ARIA[$(e).attr("aria-label")]; if (vi) $(e).attr("aria-label", vi); });
    const parts = sels.map(s => $(s).map((_, e) => $.html(e)).get().join("\n")); sels.forEach(s => $(s).remove()); /* remove, not placeholder: newly inserted scoped tags also pass */ return { rest: $.html(), parts }; };
  const X = strip(x), Y = strip(y);
  if (X.rest !== Y.rest){ fails.push(f + ": changed outside " + sels.join(", ")); continue; }
  changed.push(f + " [" + sels.filter((s, i) => X.parts[i] !== Y.parts[i]).join(", ") + "]");
}
console.log(phase, "changed within scope:", changed.length);
for (const c of changed.slice(0, 12)) console.log("  ", c);
for (const f of fails) console.log("FAIL", f);
if (fails.length) process.exit(1);
console.log(phase, "scope gate PASS");
