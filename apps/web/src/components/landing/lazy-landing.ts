import { lazyRouteComponent } from "@tanstack/react-router";

export const LandingPage = lazyRouteComponent(() => import("./landing-page"), "LandingPage");

export const preloadRenderedLanding = () =>
  document.querySelector(".landing") ? LandingPage.preload?.() : undefined;
