export const FEATURED_NEWS_VIEWS = [
  {
    slug: "tags",
    title: "What topics are getting attention?",
    description: "See which topics appear in recent articles, then explore the coverage.",
    label: "Topic attention",
    kind: "attention"
  },
  {
    slug: "lens-matrix",
    title: "How do sources frame the news?",
    description: "Compare voice, authority, emotion, and objectivity in the scored sample.",
    label: "Compare coverage",
    kind: "matrix"
  },
  {
    slug: "group-latent-space",
    href: "/news/group-latent-space?group_type=tag#topic-map",
    title: "Which topics look similar?",
    description: "Explore a map of topics with similar patterns across interpretive lenses.",
    label: "Topic map",
    kind: "map"
  },
  {
    slug: "trends",
    title: "How is coverage changing?",
    description: "Follow topics and lens annotations across dates in the collection.",
    label: "Over time",
    kind: "time"
  }
];

export const PREVIEW_LENSES = [
  { name: "Agency and Voice Lens", label: "Voice" },
  { name: "Authority and Source Positioning Lens", label: "Authority" },
  { name: "Emotional Intensity Lens", label: "Emotion" },
  { name: "Objectivity vs Opinion Lens", label: "Objectivity" }
];

const rows = (value) => Array.isArray(value) ? value.filter((row) => row && typeof row === "object") : [];
const number = (value) => {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
const percentage = (value) => {
  const parsed = number(value);
  return parsed !== null && parsed >= 0 && parsed <= 100 ? parsed : null;
};

export function splitTimeSegments(points, maxGapDays = 2) {
  const sorted = rows(points)
    .map((row) => ({ date: row.date, time: Date.parse(row.date), mean: percentage(row.mean) }))
    .filter((row) => Number.isFinite(row.time) && row.mean !== null)
    .sort((a, b) => a.time - b.time);
  const segments = [];
  for (const point of sorted) {
    const last = segments.at(-1);
    if (!last || point.time - last.at(-1).time > maxGapDays * 86400000) segments.push([point]);
    else last.push(point);
  }
  return segments;
}

export function buildNewsDiscovery(payload) {
  const derived = payload?.data?.derived || {};
  const momentum = derived.tag_momentum || {};
  const attention = momentum.status === "ok" ? rows(momentum.rows)
    .map((row) => ({ tag: String(row.tag || ""), count: number(row.recent_count) }))
    .filter((row) => row.tag && row.count > 0)
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 5) : [];
  const sourceRows = rows(derived.lens_views?.source_rows)
    .filter((row) => row.source && number(row.article_count) > 0 &&
      PREVIEW_LENSES.some((lens) => percentage(row.lens_means?.[lens.name]) !== null))
    .sort((a, b) => Number(b.article_count) - Number(a.article_count) || String(a.source).localeCompare(String(b.source)))
    .slice(0, 3)
    .map((row) => ({
      source: String(row.source),
      count: Number(row.article_count),
      values: PREVIEW_LENSES.map((lens) => percentage(row.lens_means?.[lens.name]))
    }));
  const map = derived.tag_lens_pca?.status === "ok" ? rows(derived.tag_lens_pca.tag_points)
    .map((row) => ({ tag: String(row.tag || ""), x: number(row.pc1), y: number(row.pc2) }))
    .filter((row) => row.tag && row.x !== null && row.y !== null)
    .slice(0, 30) : [];
  const time = derived.lens_time_series?.status === "ok" ? PREVIEW_LENSES
    .filter((lens) => ["Authority", "Emotion"].includes(lens.label))
    .map((lens) => ({
      label: lens.label,
      segments: splitTimeSegments(rows(derived.lens_time_series.series)
        .find((row) => row.lens === lens.name)?.points)
    }))
    .filter((series) => series.segments.length > 0) : [];
  const topics = attention.length ? attention : rows(derived.tag_counts)
    .filter((row) => row.tag && number(row.count) > 0)
    .slice(0, 5)
    .map((row) => ({ tag: String(row.tag) }));
  return {
    attention, sources: sourceRows, map, time,
    topics: [...new Set(topics.map((row) => row.tag))],
    recentDays: number(momentum.config?.recent_window_days),
    generatedAt: payload?.meta?.generated_at || null
  };
}
