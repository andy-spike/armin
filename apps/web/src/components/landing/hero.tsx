import { Link } from "@tanstack/react-router";
import { PLAN_LIMITS } from "@armin/core/plans";
import { Headline } from "@/components/site/site-page";
import { SpacingDemo } from "./spacing-demo";

const FREE_CARDS = new Intl.NumberFormat("en-US").format(PLAN_LIMITS.free.flashcards);

export function StartLinks() {
  return (
    <div className="site-start">
      <Link to="/sign-up" className="site-button">
        Create a free account
      </Link>
      <Link to="/sign-in" className="site-button site-button-quiet">
        Sign in
      </Link>
    </div>
  );
}

export function Hero() {
  return (
    <section className="site-split" aria-labelledby="landing-title">
      <div className="site-intro">
        <Headline id="landing-title" promise={["right before", "you forget them."]}>
          Flashcards that come back
        </Headline>
        <p>
          That's spaced repetition: every review at the right moment makes the memory last longer.
        </p>
        <StartLinks />
        <p className="site-small">Free for up to {FREE_CARDS} cards. Open source.</p>
      </div>
      <SpacingDemo />
    </section>
  );
}
