import { Link } from "@tanstack/react-router";
import { ArminMark, ArminWordmark } from "@/components/brand";
import { GitHubMark } from "@/components/site-header";
import { DOCS_URL } from "@/lib/docs-site";
import { SOURCE_CODE_URL } from "@/lib/source-code";
import { AnkiBand } from "./anki-band";
import { AssistantsBand } from "./assistants-band";
import { CardTypesBand } from "./card-types-band";
import { Hero } from "./hero";
import { PlansBand } from "./plans-band";
import { PrerequisitesBand } from "./prerequisites-band";
import { RecallBand } from "./recall-band";
import { ThemeToggle } from "./theme-toggle";

export function LandingPage() {
  return (
    <div className="landing">
      <div className="lp-page">
        <header className="lp-top">
          <Link to="/" className="lp-logo">
            <ArminMark />
            <ArminWordmark />
          </Link>
          <nav aria-label="Main">
            <a href={DOCS_URL}>Docs</a>
            <Link to="/pricing">Pricing</Link>
            <a href={SOURCE_CODE_URL}>
              <GitHubMark />
              <span>GitHub</span>
            </a>
          </nav>
          <ThemeToggle />
        </header>
        <main>
          <Hero />
          <RecallBand />
          <PrerequisitesBand />
          <CardTypesBand />
          <AssistantsBand />
          <AnkiBand />
          <PlansBand />
        </main>
        <footer className="lp-footer">
          <p>Armin, open source under the MIT license</p>
          <nav aria-label="Footer">
            <a href={DOCS_URL}>Docs</a>
            <a href={SOURCE_CODE_URL}>GitHub</a>
            <a href={`${SOURCE_CODE_URL}/issues`}>Report an issue</a>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
