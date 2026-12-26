# BIO-A GROUP — HANDOFF FOR CODEX (2026-12-17)

The owner is moving this project from Claude Code to Codex. Read this file first, then
`AGENTS.md`, `START_HERE.md`, the top snapshot of `FULL_HANDOFF.md` and
`NEW_CHAT_CONTINUATION_PROMPT.md`. Repository files and Git history are the authority, not
chat memory. Reports to the owner are in Vietnamese, end-user language (the owner does not
code), and always end with **"BẠN CẦN TEST GÌ"** (AGENTS.md §16). Never declare OWNER PASS
for the owner.

## 1. Verified state at handoff

| Item | Value |
|---|---|
| Repository | `zireyyyy/bioagroup` (local workspace `D:\BIOA_WORKSPACE\bioagroup-recovery`) |
| Candidate branch | `r28/blog-icon-cms` = `cms-preview` = `r28d/d1-en-parity` = `ce42af6` + this handoff commit |
| Draft PR | zireyyyy/bioagroup#14 (CI only; **never merge without explicit owner approval**) |
| Production | `main` = `9d044a7`, maintenance 503 + `noindex`, `www` → `bioagroup.vn` 301 |
| CMS Preview | https://cms-preview.bioagroup.pages.dev/ (live published Sanity, private gate, guest `/api` = 503) |
| Sanity | project `hfmu7ifg`, dataset `production`; last write = R28d-D1 (2026-11-25, 3 docs, backup in `D:\BIOA_WORKSPACE\_private\sanity\backups\r28d-d1-before-2026-11-25T014218577Z.json`) |

### Owner PASS / LOCKED (do not redesign)
CMS Sync, Legal (Privacy + Cookie), R28b icon + popup, R28c Blog 6/6 (38 indexable posts,
13 slug renames = 301), R28d-A chat form 5/5, **R28d-D1 EN parity — OWNER PASS 2026-12-17**
(VI frozen; EN follows current VI on Home/About/Cosmetics). Plus everything listed PASS in
`FULL_HANDOFF.md` / `docs/SOURCE_MAP.md`.

### Deferred / blocked by owner decision
- R28d-B automatic VI→EN translation: **DEFERRED**. VI and EN are edited by hand. Never deploy
  the translator Worker, the R28 VI-first Studio labels, `cms-i18n backfill --apply` or
  `I18N_AUTO_ACTIVE=true`.
- R28d-C AI chatbot: code + offline tests PASS; **live BLOCKED** until the owner decides
  (`docs/r28d/CHAT_ACTIVATION.md`, Privacy additions `docs/r28d/PRIVACY_AI_ADDITION.md` NOT
  applied). Workers AI **Free plan only**; never upgrade or enable paid AI/AI Gateway credit.

### Known gaps
- Deployed Sanity Studio (R27) does not know the 31 EN text slots re-keyed by D1: those texts
  are editable only by code until a Studio redeploy (separate owner approval; manual VI/EN
  labels, not the R28 auto-translation labels). **All 41 image slots are editable now.**
- Unverified factory claims remain on the site (GMP, HACCP, 4 figures, mother & baby, testing,
  trademark, official EN trade name, formats) and developer wording such as
  "nội dung nguồn Bio-A" is visible: owner answers pending in
  `docs/r28d/OWNER_FACTORY_FACT_CHECK.md` (B1–B8, C1–C5, E1–E5).

## 2. NEXT PHASE (do exactly this, in this order)

**Phase R29 — GO-LIVE.** Goal: open `bioagroup.vn` publicly with the current candidate,
safely and reversibly. Each step ends with one review ZIP (`tools/make-handoff-zip.mjs`) and a
Vietnamese report.

### R29-0 Preflight + runbook (start here; read-only, no owner approval needed)
1. Verify live: branch SHAs above, CI on PR #14, Preview stamp `/_bioa-cms.json`
   (`waitingEn` must be `[]`), Production 503 + `noindex`.
2. Read `docs/CMS_RELEASE_PLAN.md`, `docs/MAINTENANCE_ACCESS.md`,
   `docs/DEPLOYMENT_BRANCH_ACCESS_GUIDE.md`, `docs/r28d/DEPLOY_ROLLBACK.md`,
   `docs/r26/DEPLOY_AND_ROLLBACK.md`.
3. Write `docs/r29/GO_LIVE_RUNBOOK.md`: exact steps, commands, who approves each step,
   expected checks and rollback for R29-B/C below. Dry-run the CMS release
   (`tools/cms-release.mjs`, no commit) and record what it would pin.
4. Report to the owner what must still be decided (list in R29-A).

### R29-A Owner inputs (owner does these; Codex only applies approved answers)
- Owner replaces images in Studio and checks them on CMS Preview (Desktop/Tablet/Mobile, VI/EN).
- Owner answers `docs/r28d/OWNER_FACTORY_FACT_CHECK.md`. Codex then edits **VI first, EN from
  the approved VI**, keeps `npm run test:content` green, regenerates the registry, syncs Sanity
  only through the approved `cms-sync-slots` dry run → owner approval → `--apply`, and measures
  boxes with `tests/r28d-d1-layout-qa.mjs` + `tests/r28d-d1-layout-compare.mjs` (no CSS to make
  copy fit). Never guess a factory fact; without an answer, leave the text unchanged.
- Optional: Studio redeploy for the 31 D1 slots (owner approval).

### R29-B Release (owner approval required)
Pin the owner-approved Sanity release `cms/release/current.json` via `tools/cms-release.mjs`
(Production never reads Sanity live; never set `SANITY_*` on Production).

### R29-C Cutover (explicit owner approval required, as one named action)
Merge PR #14 into `main`, let Production build the pinned release, verify Production build
green while still in maintenance, then switch `BIOA_SITE_MODE` to public only on the owner's
explicit word. Verify VI/EN on Desktop/Tablet/Mobile, SEO head/`noindex` removed only for
public mode, sitemap, 38 Blog posts, 301s, `www` redirect, chat form, Turnstile/lead form.
Rollback point: `main` `9d044a7` + maintenance ON.

### R30 — after go-live (not before R29 is done)
Search Console + sitemap and 404/301 monitoring; AI chatbot on Workers Free (needs owner
Privacy approval); periodic Sanity backups; lead/spam monitoring; Phase 2B cross-device
convergence then Phase 3 (AGENTS.md §15); Blog content plan; automatic translation (B) only if
the owner reopens it.

## 3. Hard rules (summary; full text in AGENTS.md and the prompts)
- No merge, no Production change, no `BIOA_SITE_MODE` change, no maintenance removal without
  explicit owner approval naming that action. No force push, reset, clean or stash over owner work.
- Every published-Sanity write: backup + revision IDs + dry run + owner approval + before/after
  diff. Never delete drafts. Never delete QA lead row `bioa_MmD16AOJ6H3Y`.
- Never print or commit tokens, webhook URLs, cookies or secrets (Sanity CLI token in
  `~/.config/sanity/config.json`, Pages viewer token in `D:\BIOA_WORKSPACE\_private\sanity\`).
  The wrangler OAuth login on this machine is expired.
- Builds: Node ≥ 20, `source /d/BIOA_WORKSPACE/bioa-env.sh` then `npm run build`; private
  Merywood bundle only, never commit Merywood content.
- Do not loosen the Preview `/api` gate; do not store chat transcripts, raw IPs or leads in logs.
- Desktop, Tablet and Mobile are independent surfaces; VI and EN both; reuse owner-PASS
  canonical components; minimal owner-layer patches.

## 4. Where things are
- Phase docs: `docs/r27/`, `docs/r28/`, `docs/r28d/`, `docs/r28d/d1/` (START_HERE, matrices,
  ROLLBACK, OWNER_UAT).
- Issue ledger: `docs/OWNER_ISSUE_LEDGER.md`. Owner decisions: `docs/OWNER_DECISIONS.md`.
- Latest review ZIP: `D:\BIOA_WORKSPACE\_handoffs\BIOA_R28D-D1_ce42af6_REVIEW.zip`
  (SHA-256 `d8a4ac91c8ec30da5f6de89e269f0fe24a012ea2262ba4bf21d452ba9791174b`).
