import Link from "next/link";
import NewsVisualGuide from "../components/news/NewsVisualGuide";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const workspaces = [
    {
      href: "/evaluation",
      title: "Model Evaluation",
      description: "Compare sentiment models across datasets."
    },
    {
      href: "/text",
      title: "Text Analysis",
      description: "Try sentiment analysis on a passage of your own."
    },
    {
      href: "/about",
      title: "About",
      description: "Learn how the project works."
    },
    {
      href: "/research",
      title: "Poster and Paper",
      description: "Read the research and explore the figures."
    }
  ];

  return (
    <main className="home-page">
      <section className="home-hero">
        <p className="home-kicker">NewsLens</p>
        <h1>A closer look at the news.</h1>
        <p className="muted">
          Read the articles, explore the patterns, and compare how different sources tell a story.
        </p>
        <div className="home-hero-actions">
          <Link href="/news/digest" className="news-nav-link active-link">
            Browse articles
          </Link>
          <Link href="#discovery-heading" className="news-nav-link">
            Explore the visuals
          </Link>
        </div>
      </section>

      <NewsVisualGuide showDate />

      <section className="discovery-about" aria-labelledby="reading-lenses-heading">
        <div>
          <h2 id="reading-lenses-heading">What is a lens?</h2>
          <p className="muted">A lens asks one question about an article: who gets a voice, who is treated as an authority, or how emotion shapes the story. The charts organize these AI-generated annotations so you can compare readings and return to the articles.</p>
        </div>
        <nav className="discovery-research-links" aria-label="About and research tools">
          {workspaces.map((workspace) => <Link key={workspace.href} href={workspace.href} title={workspace.description}>{workspace.title}</Link>)}
        </nav>
      </section>
    </main>
  );
}
