import "./globals.css";
import Link from "next/link";
import { publicSiteUrl } from "../lib/siteConfig";

export const metadata = {
  metadataBase: new URL(publicSiteUrl()),
  title: "NewsLens Research Dashboard",
  description: "Public research dashboard for sentiment models and AI news analytics",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    title: "NewsLens Research Dashboard",
    description: "Public research dashboard for sentiment models and AI news analytics",
    url: "/",
    siteName: "NewsLens",
    type: "website"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="top-nav-wrap">
          <nav className="top-nav" aria-label="Main navigation">
            <Link href="/" className="top-nav-brand">
              <span className="top-nav-mark" aria-hidden="true">
                NL
              </span>
              <span className="top-nav-brand-copy">
                <strong>NewsLens</strong>
                <small>Compare the coverage</small>
              </span>
            </Link>
            <div className="top-nav-links">
              <Link href="/news/digest">Articles</Link>
              <Link href="/news">Explore</Link>
              <Link href="/about">About</Link>
              <Link href="/research">Research</Link>
            </div>
          </nav>
        </header>
        <div className="app-shell" id="main-content" tabIndex={-1}>
          <div className="app-shell-glow app-shell-glow-left" aria-hidden="true" />
          <div className="app-shell-glow app-shell-glow-right" aria-hidden="true" />
          {children}
        </div>
      </body>
    </html>
  );
}
