import { Link } from "@tanstack/react-router";
import { PLAN_LIMITS } from "@armin/core/plans";
import { SpacingDemo } from "./spacing-demo";

const FREE_CARDS = new Intl.NumberFormat("en-US").format(PLAN_LIMITS.free.flashcards);

export function StartLinks() {
  return (
    <div className="lp-start">
      <Link to="/sign-up" className="lp-button">
        Create a free account
      </Link>
      <Link to="/sign-in" className="lp-button lp-button-quiet">
        Sign in
      </Link>
    </div>
  );
}

export function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="landing-title">
      <div className="lp-hero-copy">
        <h1 id="landing-title">
          Flashcards that come back{" "}
          <mark>
            <span>right before</span> <span>you forget them.</span>
          </mark>
        </h1>
        <p>
          That's spaced repetition: every review at the right moment makes the memory last longer.
        </p>
        <StartLinks />
        <p className="lp-small">Free for up to {FREE_CARDS} cards. Open source.</p>
      </div>
      <SpacingDemo />
    </section>
  );
}
