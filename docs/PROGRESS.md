# NewsLens Agent Progress

Use this file as persistent state for daily incremental agent runs.

## Operating Loop
- Pick one current TODO or backlog item.
- Do one small, meaningful chunk of progress.
- Keep changes as safe and reversible as practical.
- Do not try to finish an entire large project in one run.
- Skip unclear or high-risk work and leave a note.
- End by updating this file with the next concrete step.

## Current Focus
- Keep improving NewsLens as a professional research dashboard.
- Prioritize useful visual analysis, backend-derived analytics, tests, and deployment reliability.
- Backlog source: `docs/BACKLOG.md`.

## Last Run
- Date: 2026-12-15
- Status: publication recovery and usability release complete. RSS repairs: PRs #26 and #27. Successful standard daily run: https://github.com/Distinction-Projects/RSS_Feeds/actions/runs/49679756991. Usability PR #5 and live-verification follow-up PR #6 are merged. Final successful app deploy: https://github.com/Distinction-Projects/NewsLens/actions/runs/49684219162 (`62e00c52298b4e27b333e7306388f0349b3bd79b`).
- Publication was blocked by quarantined review articles exceeding a two-item intake gate. The publisher already excludes non-ready articles. Quarantine now permits at most eight items AND 10% of ready-plus-review items, rejects empty eligible collections, and uses the same absolute ceiling for blocked requests. Content-type and successful-scrape gates remain unchanged. RSS tests (123), lint, formatting, typing and both PR checks passed. The first verification run exposed the inconsistent blocked-request cap; it was fixed, not bypassed with a manual override.
- Usability changes below are released without route or analytics changes. Final production build, all 467 backend tests, 9 discovery tests, 8 freshness tests, 25 renderer guards, 40 offline browser checks, and 15 fixture-backed chart/mobile checks pass.
- Split the 25-route browser sweep into independent tests with explicit 10-second navigation timeouts and one retry. Offline checks exposed failed background health revalidation that could interrupt Next response streaming; freshness requests now use bounded, uncached reads. Chart-data caching is unchanged. Both browser suites pass after the fix.
- Independent HTTPS checks repeated after the final deploy: 13 UI routes and four API/health endpoints return 200. Freshness is healthy; stats use `precomputed` with no dynamic fallback; event analysis is `ok`. Public data generated `2026-12-16T00:17:04Z` (December 15, 5:17 PM Mountain) contains 3,454 rolling-window articles (130 new publishable articles) and 240 scored articles. Both daily schedules are active: RSS at 13:10 UTC, app refresh/deploy at 14:17 UTC.
- Chrome confirms all four discovery previews populate and real PCA, temporal, source-effect and topic-map charts render. Mobile Home/Digest/Topic Map fit even at the user's 312 CSS-pixel effective viewport. Live verification found and fixed the digest defaulting to one result because `Number("")` became zero, and uncontained diagnostic tables on PCA/Source Effects. PR #6 restores the intended 20-row default, adds named keyboard-scrollable table regions, and wraps long stat-card values. After the final deploy, Chrome confirms 20 actual digest rows, all ten PCA/Source Effects tables contained, and no page overflow at desktop 1209px or mobile 390px. New fixture checks cover all six limit cases plus desktop/mobile containment (15 checks total). Temporary viewport overrides were reset and the live homepage was left open in Chrome.
- Production remains intentionally JSON-backed. `/health/database` returns HTTP 200 with `configured: false` and `status: unconfigured`; this is not evidence of a completed Postgres cutover.
- Feed audit fetched 58/63 endpoints. Keep visible follow-up items for News On Japan (403), China Daily (404), Liberation News (malformed XML), Underscore Native News (403), and AFRO News (404). Four blocked article scrapes remain quarantined. Do not describe this partial-source recovery as every feed being repaired.

## Usability Pass Being Released
- Date: 2026-11-05
- Status: committed, merged and deployed on 2026-12-15; see the release/verification record above. The entries below describe the original local implementation.
- Home and Explore now prioritize four question-led visual cards: topic attention, source framing, topic relationships, and changes over time. Previews use existing backend fields and saved annotations, not fabricated points or browser screenshots.
- Added direct topic-to-article shortcuts, plain-language names for the four featured views, and a brief lens explanation. All 25 routes remain available in the collapsed research-view directory and individual-page navigation.
- Main navigation now prioritizes Articles and Explore. Model evaluation and text analysis remain available from the homepage's research-tool links. Removed duplicate secondary navigation from Explore only.
- The topic-map shortcut opens tag mode at the actual tag-profile chart. Fixed its explicit PC1/PC2 labels and title spacing; wrapped previously uncontained tables in keyboard-accessible scrolling regions.
- Preview requests have a three-second timeout and honest unavailable states. Temporal previews preserve missing-date gaps; lens previews explicitly identify the scored subset and potential topic confounding. No analytics, API, ingestion, or scoring behavior changed, and no paid AI calls were made.
- Validation: 9 discovery tests, 8 freshness tests, all 25 renderer guards, 14 fixture-backed browser checks (one redundant route sweep skipped), all 15 fallback/browser checks, the Next production build, and `git diff --check` pass. Both browser suites were rerun after the final navigation and mobile fixes. Backend tests were not rerun for this UI-only pass.
- Inspected desktop (1440px) and phone (390px/360px) layouts against the saved production snapshot dated `2026-11-05T23:01:33Z`; all four previews populate. Home/Explore and the real tag-map page have no horizontal overflow. The map shortcut lands on the chart, not the diagnostic cards. Screenshots are local ignored artifacts under `output/playwright/discovery-*`.

## Previous Release
- Date: 2026-11-05
- Status: publication recovered, both production schedules active, app pushed/merged and deployed successfully.
- Replaced the repeated news hero/directory with compact navigation and grouped views. Simplified the homepage/news index, added feed-date/staleness visibility, and fixed mobile filter/table layout. Routes and analytics remain unchanged.
- Added freshness unit tests and navigation/filter/mobile coverage. Chart smoke tests now check rendered Plotly SVGs, not just empty containers.
- Initial live data dated to July 20. Both scheduled workflows had been disabled for inactivity. The September RSS run failed because two feed transport failures blocked publication. RSS PR #24 fixes limited-outage handling while keeping content gates strict; the daily workflow is enabled again.
- Successful recovery run: https://github.com/Distinction-Projects/RSS_Feeds/actions/runs/42125796583 (24 sources, one item/feed, four scoring items, no forced rescore). It collected 23 articles; 22 were publishable. The broader audit succeeded on 60/63 feeds with three transport warnings and 258 eligible items.
- Scoring caches had expired. RSS PR #25 restores 172 unchanged articles' published aggregates alongside four new scores and makes that retention part of the publisher. Original publication-date provenance is retained; no question-level answers were reconstructed.
- Public upstream artifact: generated `2026-11-05T23:01:33Z`, 3,186 rolling-window articles and 176 scored articles. NewsLens excludes 51 unscraped records from its normalized input; upstream totals and filtered/scored denominators are not interchangeable.
- Deployment now preserves runtime cache/snapshot directories, runs daily after upstream publication, and checks freshness plus actual precomputed stats metadata.
- Validation: 8 freshness tests pass; all 25 renderer modules checked; Next production build passes; Playwright smoke suite passes 14 tests, and fixture-backed mode passes 13 with the redundant route sweep skipped. Desktop/mobile screenshots inspected. `git diff --check` passes.
- Release checks: all 467 backend tests and 108 RSS offline tests pass; upstream GitHub smoke checks, typing, lint and format checks pass. Next build and 13 fixture browser checks rerun successfully.
- App release commit: `eb777a52d166aa0e56407db363dea2bc23eee718` (PR #4). Successful deployment: https://github.com/Distinction-Projects/NewsLens/actions/runs/42127166780.
- Public verification: 13 UI routes return 200, four API/health responses are valid JSON, freshness is healthy, and stats report `precomputed` without fallback. Browser checks confirm actual Plotly rendering on PCA, source effects, trends and topic/tag maps. Mobile news navigation and the ten-row digest/filter view have no page overflow.
- Focused review prompt and evidence: `docs/SITE_REVIEW_AND_ASTRA_HANDOFF.md`. No Astra escalation required for this implementation pass.
- The older Homebrew build-startup problem is not currently reproduced; the installed Node toolchain builds successfully.

## Next Concrete Step
- Monitor the next scheduled RSS publication and subsequent app refresh; the standard manual verification run and both app deployments succeeded. Keep freshness and precomputed-backend assertions in deployment smoke checks.
- Continue making individual chart pages visual-first, with advanced diagnostics secondary. Review feed transport warnings separately rather than admitting incomplete articles.
- Deployment logs flag an outdated Next.js dependency. Plan a supported-version/security dependency upgrade as a separate tested change; this release does not claim to resolve dependency advisories.
- Plan durable storage of question-level scoring records outside expiring Actions caches. Publication now preserves existing aggregate annotations, but that is not a replacement for a persistent raw-score/audit store. Do not bulk-rescore without a separate decision.

## Notes For Future Agents
- Prefer additive `derived.*` backend fields for reusable analysis.
- Prefer page-specific frontend improvements with smoke coverage.
- If deployment changes are made, verify GitHub Actions and live smoke checks when practical.
