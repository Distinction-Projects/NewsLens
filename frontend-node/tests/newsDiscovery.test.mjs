import assert from "node:assert/strict";
import test from "node:test";
import { buildNewsDiscovery, FEATURED_NEWS_VIEWS, PREVIEW_LENSES, splitTimeSegments } from "../lib/newsDiscovery.mjs";

function payload(derived) {
  return { meta: { generated_at: "2026-11-05T00:00:00Z" }, data: { derived } };
}

test("four curated views keep links to existing public routes", () => {
  assert.deepEqual(FEATURED_NEWS_VIEWS.map((view) => view.slug), ["tags", "lens-matrix", "group-latent-space", "trends"]);
  assert.equal(new Set(FEATURED_NEWS_VIEWS.map((view) => view.kind)).size, 4);
  assert.equal(FEATURED_NEWS_VIEWS.find((view) => view.kind === "map").href,
    "/news/group-latent-space?group_type=tag#topic-map");
});

test("missing and unavailable data produces no invented previews", () => {
  for (const input of [null, {}, payload({}), payload({ tag_momentum: { status: "unavailable", rows: [{ tag: "ignored", recent_count: 8 }] } })]) {
    const result = buildNewsDiscovery(input);
    for (const field of ["attention", "sources", "map", "time"]) assert.deepEqual(result[field], []);
  }
});

test("topic attention uses recent counts, not a momentum score or an outlet ranking", () => {
  const result = buildNewsDiscovery(payload({ tag_momentum: { status: "ok", config: { recent_window_days: 3 }, rows: [
    { tag: "Science", recent_count: 2, momentum_score: 99 },
    { tag: "Health", recent_count: 5, momentum_score: 1 },
    { tag: "Empty", recent_count: 0 }, { tag: "Missing" }
  ] } }));
  assert.deepEqual(result.attention, [{ tag: "Health", count: 5 }, { tag: "Science", count: 2 }]);
  assert.deepEqual(result.topics, ["Health", "Science"]);
  assert.equal(result.recentDays, 3);
});

test("matrix preserves real zeros and marks missing values, rather than coercing them to zero", () => {
  const result = buildNewsDiscovery(payload({ lens_views: { source_rows: [
    { source: "A", article_count: 7, lens_means: { [PREVIEW_LENSES[0].name]: 0, [PREVIEW_LENSES[1].name]: "75", [PREVIEW_LENSES[2].name]: 999 } },
    { source: "B", article_count: 1, lens_means: {} }
  ] } }));
  assert.deepEqual(result.sources, [{ source: "A", count: 7, values: [0, 75, null, null] }]);
});

test("source preview states its sample and caps sources without changing means", () => {
  const source_rows = [1, 4, 2, 3].map((count) => ({ source: `Source ${count}`, article_count: count, lens_means: { [PREVIEW_LENSES[0].name]: count * 10 } }));
  const result = buildNewsDiscovery(payload({ lens_views: { source_rows } }));
  assert.deepEqual(result.sources.map((row) => row.count), [4, 3, 2]);
  assert.deepEqual(result.sources.map((row) => row.values[0]), [40, 30, 20]);
});

test("map uses finite backend coordinates and never substitutes random dots", () => {
  const tag_points = [{ tag: "Health", pc1: 0, pc2: 2 }, { tag: "Science", pc1: -1, pc2: 3 }, { tag: "Bad", pc1: null, pc2: 0 }];
  assert.deepEqual(buildNewsDiscovery(payload({ tag_lens_pca: { status: "ok", tag_points } })).map,
    [{ tag: "Health", x: 0, y: 2 }, { tag: "Science", x: -1, y: 3 }]);
});

test("time previews sort dates and leave collection gaps disconnected", () => {
  const segments = splitTimeSegments([
    { date: "2026-11-05", mean: 20 }, { date: "2026-07-20", mean: 50 },
    { date: "2026-11-04", mean: 0 }, { date: "invalid", mean: 10 },
    { date: "2026-11-03", mean: null }
  ]);
  assert.deepEqual(segments.map((segment) => segment.map((point) => point.date)), [["2026-07-20"], ["2026-11-04", "2026-11-05"]]);
  assert.equal(segments[1][0].mean, 0);
});

test("time previews show at most the two documented lenses", () => {
  const series = PREVIEW_LENSES.map((lens) => ({ lens: lens.name, points: [{ date: "2026-11-05", mean: 20 }] }));
  const result = buildNewsDiscovery(payload({ lens_time_series: { status: "ok", series } }));
  assert.deepEqual(result.time.map((row) => row.label), ["Authority", "Emotion"]);
});

test("topic shortcuts fall back to real collection tags and preserve the exact tag text", () => {
  const result = buildNewsDiscovery(payload({ tag_counts: [{ tag: "Climate & energy", count: 2 }, { tag: "Climate & energy", count: 2 }, { tag: "Empty", count: 0 }] }));
  assert.deepEqual(result.topics, ["Climate & energy"]);
});
