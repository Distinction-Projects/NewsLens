import Link from "next/link";
import { fetchNewsJson } from "../../lib/newsApi";
import { FEATURED_NEWS_VIEWS, PREVIEW_LENSES, buildNewsDiscovery } from "../../lib/newsDiscovery.mjs";
import { newsFreshnessView } from "../../lib/newsFreshness.mjs";

function MissingPreview() {
  return <div className="discovery-preview-missing">Preview unavailable. You can still open this view.</div>;
}

function AttentionPreview({ data }) {
  if (!data.attention.length) return <MissingPreview />;
  const max = Math.max(...data.attention.map((row) => row.count));
  return (
    <div className="discovery-bars" role="img" aria-label={`Recent article counts: ${data.attention.map((row) => `${row.tag}: ${row.count}`).join(", ")}`}>
      {data.attention.map((row) => (
        <div className="discovery-bar-row" key={row.tag} aria-hidden="true">
          <span className="discovery-bar-label" title={row.tag}>{row.tag}</span>
          <span className="discovery-bar-track"><span style={{ width: `${row.count / max * 100}%` }} /></span>
          <strong>{row.count}</strong>
        </div>
      ))}
      <span className="discovery-preview-caption">{data.recentDays > 0 ? `Articles in the recent ${data.recentDays}-day window` : "Recent article counts"}</span>
    </div>
  );
}

function MatrixPreview({ data }) {
  if (!data.sources.length) return <MissingPreview />;
  return (
    <div className="discovery-matrix" role="img" aria-label="Average lens annotations by source, on a zero to 100 scale; missing values are marked with a dash.">
      <div className="discovery-matrix-row" aria-hidden="true"><span />{PREVIEW_LENSES.map((lens) => <span key={lens.name}>{lens.label}</span>)}</div>
      {data.sources.map((row) => (
        <div className="discovery-matrix-row" key={row.source}>
          <span className="discovery-source-name">{row.source}<small>n={row.count}</small></span>
          {row.values.map((value, i) => (
            <span key={i} className="discovery-matrix-cell" style={value === null ? undefined : { backgroundColor: `hsl(179 45% ${17 + value * 0.46}%)`, color: value > 60 ? "#08282b" : "#edf7fa" }} title={`${row.source} / ${PREVIEW_LENSES[i].label}: ${value === null ? "unavailable" : value.toFixed(1)}`}>
              {value === null ? "-" : Math.round(value)}
            </span>
          ))}
        </div>
      ))}
      <span className="discovery-preview-caption">Mean annotation, 0-100. Not an outlet ranking.</span>
    </div>
  );
}

function MapPreview({ data }) {
  if (data.map.length < 2) return <MissingPreview />;
  const xs = data.map.map((row) => row.x);
  const ys = data.map.map((row) => row.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const x = (value) => 26 + (value - minX) / (maxX - minX || 1) * 308;
  const y = (value) => 142 - (value - minY) / (maxY - minY || 1) * 112;
  const labels = new Set([
    data.map[xs.indexOf(minX)], data.map[xs.indexOf(maxX)],
    data.map[ys.indexOf(minY)], data.map[ys.indexOf(maxY)]
  ]);
  return (
    <div className="discovery-map">
      <svg viewBox="0 0 360 178" role="img" aria-label={`Preview of ${data.map.length} tag profiles projected onto the first two principal components; nearby dots have similar lens profiles.`}>
        {minX < 0 && maxX > 0 ? <path d={`M${x(0)} 20V155`} className="discovery-grid-line" /> : null}
        {minY < 0 && maxY > 0 ? <path d={`M20 ${y(0)}H340`} className="discovery-grid-line" /> : null}
        {data.map.map((row) => (
          <g key={row.tag}>
            <title>{row.tag}</title>
            <circle cx={x(row.x)} cy={y(row.y)} r="5" fill="#62d5c6" />
            {labels.has(row) ? <text x={x(row.x) + (x(row.x) > 180 ? -9 : 9)} y={y(row.y) < 50 ? y(row.y) + 19 : y(row.y) - 11} textAnchor={x(row.x) > 180 ? "end" : "start"}>{row.tag}</text> : null}
          </g>
        ))}
      </svg>
      <span className="discovery-preview-caption">Each dot is a tag. Nearby tags have similar lens profiles.</span>
    </div>
  );
}

function TimePreview({ data }) {
  if (!data.time.length) return <MissingPreview />;
  const points = data.time.flatMap((series) => series.segments.flat());
  const minTime = Math.min(...points.map((point) => point.time));
  const maxTime = Math.max(...points.map((point) => point.time));
  const x = (time) => 30 + (time - minTime) / (maxTime - minTime || 1) * 310;
  const y = (mean) => 143 - mean * 1.16;
  const colors = ["#8aafff", "#62d5c6"];
  const dateLabel = (time) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <div className="discovery-time">
      <svg viewBox="0 0 360 178" role="img" aria-label="Daily mean authority and emotion annotations, zero to 100. Missing dates are not joined by lines.">
        {[0, 50, 100].map((mean) => <g key={mean}><path d={`M30 ${y(mean)}H340`} className="discovery-grid-line" /><text x="22" y={y(mean) + 4} textAnchor="end">{mean}</text></g>)}
        {data.time.map((series, i) => <g key={series.label} fill={colors[i]} stroke={colors[i]}>
          {series.segments.map((segment, index) => <polyline key={index} fill="none" strokeWidth="2" points={segment.map((p) => `${x(p.time)},${y(p.mean)}`).join(" ")} />)}
          {series.segments.flat().map((point, index) => <circle key={index} cx={x(point.time)} cy={y(point.mean)} r="2.4"><title>{`${series.label}: ${point.mean.toFixed(1)} on ${point.date}`}</title></circle>)}
        </g>)}
        <text x="30" y="167">{dateLabel(minTime)}</text><text x="340" y="167" textAnchor="end">{dateLabel(maxTime)}</text>
      </svg>
      <span className="discovery-preview-caption">{data.time.map((series, i) => <span key={series.label} className="discovery-legend-item"><i style={{ background: colors[i] }} />{series.label}</span>)}<span>Gaps are not filled.</span></span>
    </div>
  );
}

const PREVIEWS = { attention: AttentionPreview, matrix: MatrixPreview, map: MapPreview, time: TimePreview };

export default async function NewsVisualGuide({ showDate = false }) {
  let payload = null;
  try {
    payload = await fetchNewsJson("/api/news/stats", { signal: AbortSignal.timeout(3000) });
  } catch {
    // Discovery links remain useful when an API preview cannot be loaded.
  }
  const data = buildNewsDiscovery(payload);
  const freshness = newsFreshnessView({ generated_at: data.generatedAt });
  return (
    <section className="news-discovery" aria-labelledby="discovery-heading">
      <div className="discovery-heading">
        <div><p className="section-kicker">Start with a question</p><h2 id="discovery-heading">Find a different angle.</h2></div>
        {showDate ? <p className="muted discovery-date">{freshness.dateTime ? <time dateTime={freshness.dateTime}>{freshness.label}</time> : "Collection date unavailable"}{freshness.state === "stale" ? " - updates are delayed" : null}</p> : null}
      </div>
      <div className="discovery-card-grid">
        {FEATURED_NEWS_VIEWS.map((view) => {
          const Preview = PREVIEWS[view.kind];
          return (
            <Link key={view.slug} href={view.href || `/news/${view.slug}`} className="discovery-card" prefetch={false}>
              <span className="discovery-card-label">{view.label}</span>
              <h3>{view.title}</h3>
              <p>{view.description}</p>
              <div className="discovery-preview" data-preview={view.kind}><Preview data={data} /></div>
              <span className="discovery-open">Open this view <span aria-hidden="true">&rarr;</span></span>
            </Link>
          );
        })}
      </div>
      <p className="discovery-sample-note">Previews use the saved collection. Lens-based views use only scored articles; source differences may also reflect topic mix.</p>
      {data.topics.length ? <div className="discovery-topic-shortcuts"><span>Read about a topic</span>{data.topics.map((tag) => <Link key={tag} href={`/news/digest?tag=${encodeURIComponent(tag)}`} prefetch={false}>{tag}</Link>)}</div> : null}
    </section>
  );
}
