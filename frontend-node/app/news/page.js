import Link from "next/link";
import { getNewsPage, NEWS_PAGES, NEWS_PAGE_GROUPS, newsPageLabel } from "../../lib/newsPages";
import NewsVisualGuide from "../../components/news/NewsVisualGuide";

export const dynamic = "force-dynamic";

function PageGroup({ group }) {
  return (
    <section className="news-page-group" aria-labelledby={`group-${group.id}`}>
      <h2 id={`group-${group.id}`}>{group.title}</h2>
      <p className="muted">{group.summary}</p>
      <div className="news-index-card-grid">
        {group.slugs.map((slug) => {
          const page = getNewsPage(slug);
          return (
            <Link key={slug} href={`/news/${slug}`} className="news-index-card" prefetch={false}>
              <strong>{newsPageLabel(page)}</strong>
              <span>{page.summary}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function NewsIndexPage() {
  return (
    <>
      <header className="news-index-heading">
        <p className="section-kicker">NewsLens</p>
        <h1>Explore the news</h1>
        <p className="muted">Choose a question below, or start by reading the articles behind the charts.</p>
        <Link href="/news/digest" className="news-nav-link" prefetch={false}>Browse articles</Link>
      </header>

      <NewsVisualGuide />

      <details className="news-diagnostics news-all-views">
        <summary>All {NEWS_PAGES.length} views and research tools</summary>
        {NEWS_PAGE_GROUPS.map((group) => <PageGroup key={group.id} group={group} />)}
      </details>
    </>
  );
}
