"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getNewsPage, NEWS_PAGE_GROUPS, newsPageHeading, newsPageLabel } from "../../lib/newsPages";

const QUICK_LINKS = ["digest", "tags", "lens-matrix", "group-latent-space", "trends"];

export default function NewsNavigation() {
  const pathname = usePathname();
  if (pathname === "/news") return null;

  function pageLink(slug, closeMenu = false) {
    const page = getNewsPage(slug);
    const path = `/news/${slug}`;
    const href = !closeMenu && slug === "group-latent-space" ? `${path}?group_type=tag#topic-map` : path;
    return (
      <Link
        key={slug}
        href={href}
        prefetch={false}
        aria-label={newsPageHeading(page)}
        aria-current={pathname === path ? "page" : undefined}
        onClick={closeMenu ? (event) => event.currentTarget.closest("details").removeAttribute("open") : undefined}
      >
        {newsPageLabel(page)}
      </Link>
    );
  }

  return (
    <nav className="news-navigation" aria-label="News navigation">
      <div className="news-quick-links">
        <Link href="/news" aria-current={pathname === "/news" ? "page" : undefined}>
          Explore
        </Link>
        {QUICK_LINKS.map((slug) => pageLink(slug))}
      </div>
      <details className="news-browse-menu" key={pathname}>
        <summary>All views</summary>
        <div className="news-browse-groups">
          {NEWS_PAGE_GROUPS.map((group) => (
            <section key={group.id} aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.slugs.map((slug) => pageLink(slug, true))}
            </section>
          ))}
        </div>
      </details>
    </nav>
  );
}
