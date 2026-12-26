// P0A — BIO-A custom modules and other protected paths stay byte-identical to the baseline, except for
// changes made by an approved roadmap phase commit that touched only its declared files.
// Adding a phase: append { sha, phase, files } below and record the phase in FULL_HANDOFF.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const BASELINE = "d59f50d3884e66e6ae19c3b2b105bc0c4e368535";
const PROTECTED = [
  "bioa-404.mjs", "bioa-about-refine.mjs", "bioa-blog-refine.mjs", "bioa-contacts-refine.mjs",
  "bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-services-refine.mjs",
  "bioa-source-components.mjs", "bioa-transform.mjs", "assets", "functions", "migrations"
];
// Approved phase commits allowed to modify protected paths (scope proven by tests/phase-diff-scope.mjs).
const APPROVED = [
  // Recovery branch (baseline d59f50d): P1/P2/P4 ported with cherry-pick -x, then R2/R3.
  { sha: "e2c78c67828fd2a3571a8a24e1af4107b5f6e445", phase: "P1", files: ["bioa-home-refine.mjs"] },
  { sha: "22ccdf4e2cbf1f38b80cff491844fe2554456672", phase: "P2", files: ["bioa-source-components.mjs", "bioa-transform.mjs"] },
  { sha: "0d1fc5e06223464b1bc950019770a4e6d41b4d41", phase: "P4", files: ["bioa-transform.mjs"] },
  { sha: "bbc11df238c0349bad7dad6d90c8af8a81c2679e", phase: "R2", files: ["bioa-blog-refine.mjs"] },
  { sha: "929039c255ea22be8f3a834bb7e09c4e53f84647", phase: "R3", files: ["bioa-transform.mjs"] },
  // FINAL COMPLETION (2026-11-10): R13 VI dropdown label, R14 canonical business config (byte-identical dist), R15 identity/share fixes.
  { sha: "40268200a58cf6e31d7d04f9c8fc6d834da72c1f", phase: "R13", files: ["bioa-transform.mjs"] },
  { sha: "e1f84a593e8efc406342ecf3a5cc9c5de21be2af", phase: "R14", files: ["bioa-blog-refine.mjs", "bioa-contacts-refine.mjs", "bioa-home-refine.mjs", "bioa-transform.mjs"] },
  { sha: "15d2960318b040804a82e582f60176c7e8912e30", phase: "R15", files: ["bioa-blog-refine.mjs"] },
  { sha: "226fcc034c4106752f381ccea203b0cc91bf6495", phase: "R14c", files: ["bioa-transform.mjs"] },
  // R16: new isolated Pages Function (chat gateway); functions/api/lead.js untouched.
  { sha: "7960b6dd2739a9664280df3faf77c135e715a776", phase: "R16", files: ["functions/api/chat.js"] },
  // R21: chat preview reply copy only (no false "request recorded" claim).
  { sha: "223200c8bfa53f478e6d0e3a166cb38188287025", phase: "R21", files: ["bioa-home-refine.mjs"] },
  // R24 (owner Home FAIL 2026-11-10): ROADMAP-R5 resize re-sync (Home owner, reused by Cosmetics), HOWWORKS-T1 Tablet CSS,
  // CONTENT-C1 Footer/About Careers+Shipping decision.
  { sha: "497467ab1efa3b802e7baf99f8bc48bae7bedf2b", phase: "R24", files: ["bioa-about-refine.mjs", "bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-source-components.mjs"] },
  // R24d: same ROADMAP-R5 owner script, re-sync on the card transitionend (final-QA timing FAIL fixed at the cause).
  { sha: "f265a293329e619a4544288007cb2d736b3a60f6", phase: "R24", files: ["bioa-home-refine.mjs"] },
  // R24g (owner Tablet FAIL on eabcd48): TABLET-TYPE-SOURCE2 + HOWWORKS-T2 inside the canonical 769-1200 owner only.
  { sha: "cbda5263b35ee389d46e982bb05ce8cc93867072", phase: "R24", files: ["bioa-source-components.mjs"] },
  // R24j (owner delivery 2026-11-11): EMAIL-PILL-1 in Patch A8 (Header email pill backdrop) only.
  { sha: "36668a8c0e2d1612a24649488434ad7fa95f843a", phase: "R24CL", files: ["bioa-home-refine.mjs"] },
  // R24FD (owner final delivery 2026-11-11): CAREERS-1 VI slugs in localPath/lang links + restored Footer recruitment
  // items and About team CTA, B2B title-case key; TRACKER-1 dead WordPress scripts removed in transform.
  { sha: "84c5cde4cfad7b27aec61dfa1a92329e45386fab", phase: "R24FD", files: ["bioa-about-refine.mjs", "bioa-home-refine.mjs", "bioa-transform.mjs"] },
  // R24OX (owner-reported fixes 2026-11-12): FORM-LABEL-1 VI submit label (transform), About CTA title word joiner.
  { sha: "e0618e6ec9157dda989c765d97c989f76944864c", phase: "R24OX", files: ["bioa-about-refine.mjs", "bioa-transform.mjs"] },
  // R24OY (owner 2026-11-12): CTA-ARROW-1 contact CTA [text + arrow] in its Home and Blog owners.
  { sha: "a076c023e6370cf54d53d63f22009b40da19ffb1", phase: "R24OY", files: ["bioa-blog-refine.mjs", "bioa-home-refine.mjs"] },
  // R24RC (release readiness 2026-11-12): CTA-TYPE-1 desktop contact CTA label/arrow scale (transform style owner).
  { sha: "a045cf635c5010eb6e53074099160bc6e1df823b", phase: "R24RC", files: ["bioa-transform.mjs"] },
  // R24RC FORM-BTN-TYPE-1: quote form submit label 16px (transform style owner).
  { sha: "7df2e793d05c5d60b11b0411587f985964ee4f3d", phase: "R24RC", files: ["bioa-transform.mjs"] },
  // R25CMS (owner 2026-11-13, Sanity CMS integration): Blog posts merged with published CMS posts (3 lines, no-op
  // without a CMS snapshot: dist byte-identical to R24RC).
  { sha: "be097b41f0ad8c3507a8f0cd189ef294f398bbe9", phase: "R25CMS", files: ["bioa-blog-refine.mjs"] },
  // R26 (owner master execution 2026-11-15): PROD-HASH-GATE — Production deployments' hash URLs behind maintenance
  // when BIOA_DEPLOY_ENV=production; Preview deployments unchanged (tests/r26-production-hash-gate.test.mjs).
  { sha: "4d724371765bbab46dd7f3c99fde064a71629b3e", phase: "R26", files: ["functions/_middleware.js"] },
  // R27 F04 (owner 2026-11-16): WWW-APEX — in the Production environment www.bioagroup.vn 301 to the apex before any
  // other handling (tests/r27-www-apex.test.mjs); apex, Preview and hash-URL behaviour unchanged.
  { sha: "530e1ec268bf6a727631f54104357040ffe5ca10", phase: "R27", files: ["functions/_middleware.js"] },
  // R27 (owner one-pass cleanup 2026-11-16): F01 Footer below 375px, F02 modal keyboard, chat CTA row (Home owner);
  // F03 reviews removal + MOQ wording (transform); scenario labels (Cosmetics/Services) + their descriptions; About
  // image alts; Blog pending-rewrite + serum title. Scope proven by tests/phase-diff-scope.mjs R27.
  { sha: "d93a0f0a9a856dde4b9eca0d41bd5ee3fda866f2", phase: "R27", files: ["bioa-about-refine.mjs", "bioa-blog-refine.mjs", "bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-services-refine.mjs", "bioa-transform.mjs"] },
  // R27: non-breaking space in the Home MOQ label ("Theo dự án" wrapped as "Theo dự / án" on desktop).
  { sha: "4cb426bed2a145267730f410efa2eef2e61eb0f4", phase: "R27", files: ["bioa-transform.mjs"] },
  // R27b (owner content review 2026-11-19): cosmetics-only packaging carousel + formats headings (transform), service
  // paths (Cosmetics/Services), hidden Footer surplus labels emptied (Home owner), REDIRECT-301 (middleware).
  { sha: "c3a3f0d518c4eea618a7682ccbcf28e80dc70cf9", phase: "R27", files: ["bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-services-refine.mjs", "bioa-transform.mjs", "functions/_middleware.js"] },
  // R28 (owner master prompt 2026-11-19): Mobile process-list BIO-A icon slot, Mobile chat teaser auto-hide, VI heading
  // acronyms (Home/shared owner); rewrite of the 29 noindex pending Blog articles (Blog data). Scope: phase-diff-scope R28.
  { sha: "410a4ad9e66fe81f13d6f92536f662b0e6bc2f6f", phase: "R28", files: ["bioa-home-refine.mjs"] },
  { sha: "81f0042d19260a8beda41a34848bf4da0e44d570", phase: "R28", files: ["bioa-blog-refine.mjs"] },
  // R28b (owner fix after the R28 Preview review): Mobile service-card icon slot/spacing + consultation popup bottom row
  // (Home/shared owner); CMS-Preview-only listing of the pending articles (Blog owner, off in Production). Scope: R28b.
  { sha: "2c29e08ca2743252257bcd183f61254fa2ef92c9", phase: "R28b", files: ["bioa-home-refine.mjs"] },
  { sha: "644c2a4075affb44055bddbf84d2a8e1c9abb181", phase: "R28b", files: ["bioa-blog-refine.mjs"] },
  // R28c (owner 2026-11-20): the 29 rewritten Blog articles published, 13 renamed with 301 (Blog owner). Scope: R28c.
  { sha: "ddcbb9c7bc692a3e79842effd58c8ba76e3e7353", phase: "R28c", files: ["bioa-blog-refine.mjs"] },
  // R28d-A (owner FAIL 2026-11-21): CHAT-RESTORE-2, the approved CHAT-C4B/C7 form back in the chat owner. Scope: R28d.
  { sha: "6ef278f1ab0fbce126febf78d9fc6b7f73195cac", phase: "R28d", files: ["bioa-home-refine.mjs"] },
  // R28d-D1 EN parity (owner 2026-11-23): EN strings only; scope proven by phase-diff-scope R28dD1 (3 EN pages).
  { sha: "9e889fd01379982479ef95984872477eec79f894", phase: "R28dD1", files: ["bioa-about-refine.mjs", "bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-transform.mjs"] },
  { sha: "f276e2be37364847cdd119c405fe65f73c08bae6", phase: "R28dD1", files: ["bioa-transform.mjs"] },
  { sha: "1f03ec15b98a9c30b7ac221030418491f187e06b", phase: "R28dD1", files: ["bioa-cosmetics-refine.mjs", "bioa-transform.mjs"] },
  // R29-A (owner 2026-12-18, docs/r29/FACTORY_FACTS.md): confirmed factory facts B1-B8 and C1-C5 in VI and EN.
  { sha: "fcdb38566b51034044ac8c3087e54bc703b18ddc", phase: "R29A", files: ["bioa-about-refine.mjs", "bioa-contacts-refine.mjs", "bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-services-refine.mjs", "bioa-transform.mjs"] },
  // R29 GEO (owner 2026-12-18, reconfirmed 2026-12-27): public Production serves 11 South-East Asian countries only;
  // verified Google Search crawlers may read public pages (tests/maintenance-host-gate.test.mjs).
  { sha: "de5846031b878665762626b436c9fd5994ebf685", phase: "R29GEO", files: ["functions/_middleware.js"] },
  { sha: "b02e4dc9beec14082424f96bf5395ac8a0c25edb", phase: "R29GEO", files: ["functions/_middleware.js"] },
  // R29-A (owner 2026-12-18): Home capabilities heading and first card; neutral GMP/HACCP/QC marks on Cosmetics.
  { sha: "5434054afa3f32e6629ad43ae977e0e86ab363ff", phase: "R29A", files: ["bioa-cosmetics-refine.mjs", "bioa-home-refine.mjs", "bioa-transform.mjs"] },
  // R29 LANG (owner accepted the VI/EN flow 2026-12-18): default Home language by country, remembered manual choice.
  { sha: "27f6f4eedba183fc0a9f54765e2e18f978c99ec8", phase: "R29LANG", files: ["assets/js/bioa-language.js", "bioa-home-refine.mjs", "functions/_middleware.js"] }
];
// Baseline tests whose expectations changed with an approved phase. Each is pinned to the reviewed content (git blob):
// any later edit or deletion fails until it is reviewed and re-pinned here.
const REVIEWED_TESTS = {
  // B7: approved EN factory name.
  "tests/footer-brand-socials.test.mjs": "cb0feb7e28b2527c0bc299dcb2d6a4b419fcb8ed",
  "tests/phase2b-footer-owner-convergence.test.mjs": "72b5db3b423251c2dc40252c8e73eaa718e2029b",
  // B4: Mother & Baby removed, five category cards.
  "tests/phase2b-cosmetics-convergence.test.mjs": "b03cde808535c0b4a451118abff313f8c0f294a9",
  "tests/phase2b-cross-device-owner-audit.mjs": "330c94a397f0469e4e4968dba8e8a8a5d561df67",
  // C1: the Home mobile production owner reads the desktop copy, so its argument list changed.
  "tests/phase2b-home-dead-css.test.mjs": "f4577211e599ea1b4569980d1f8721079832ed76",
  // R29 GEO/LANG: public mode is country-gated; the locked Preview API check is kept.
  "tests/maintenance-host-gate.test.mjs": "c154d316297f2a74fbe2902b3a38b5816582365f"
};
const git = (...a) => spawnSync("git", a, { encoding: "utf8" });

test("protected BIO-A modules change only through approved phase commits", () => {
  assert.equal(git("cat-file", "-e", BASELINE + "^{commit}").status, 0, "baseline commit must be available (fetch-depth 0)");
  const dirty = git("diff", "--name-only", "HEAD", "--", ...PROTECTED);
  assert.equal(dirty.stdout.trim(), "", "uncommitted changes to protected files:\n" + dirty.stdout);
  const log = git("log", "--format=%H", BASELINE + "..HEAD", "--", ...PROTECTED);
  assert.equal(log.status, 0, log.stderr);
  for (const sha of log.stdout.split("\n").filter(Boolean)){
    const ok = APPROVED.find(a => a.sha === sha);
    assert.ok(ok, "unapproved commit touches protected paths: " + sha);
    const touched = git("show", "--name-only", "--format=", sha, "--", ...PROTECTED).stdout.split("\n").filter(Boolean);
    assert.deepEqual(touched.filter(f => !ok.files.includes(f)), [], ok.phase + " touched undeclared protected files");
  }
});

test("pre-existing tests unchanged, except reviewed content", () => {
  const r = git("diff", "--name-only", "--diff-filter=MD", BASELINE, "--", "tests");
  assert.equal(r.status, 0, r.stderr);
  const changed = r.stdout.split("\n").filter(Boolean).filter(f => {
    const blob = git("hash-object", "--path", f, f); // working tree content, so uncommitted edits count too
    return blob.status !== 0 || blob.stdout.trim() !== REVIEWED_TESTS[f];
  });
  assert.deepEqual(changed, [], "modified/deleted existing tests");
});
