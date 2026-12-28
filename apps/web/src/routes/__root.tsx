/// <reference types="vite/client" />
import type { ReactNode } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useMatches,
  useRouteContext,
} from "@tanstack/react-router";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import themeInit from "@/theme/theme-init.js?raw";
import appCss from "@/styles/app.css?url";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import sourceSerifLatin from "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2?url";
import sofiaLatin from "@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-normal.woff2?url";
import condensedLatin from "@fontsource-variable/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-wght-normal.woff2?url";
import type { AuthSession } from "@/lib/auth-session";
import { ThemeProvider } from "@/theme/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import { KeybindingsProvider } from "@/keybindings/keybindings-provider";
import { SiteNotFound } from "@/components/site/not-found";
import { ConsentBanner } from "@/components/consent-banner";

const STATIC_ROUTES = ["/privacy", "/terms", "/docs/mcp", "/pricing"];

const APP_FONTS = [interLatin, sourceSerifLatin];
const SITE_FONTS = [sofiaLatin, condensedLatin];

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  convexQueryClient: ConvexQueryClient;
  authSession: AuthSession;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "color-scheme", content: "light dark" },
      { title: "Armin" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [{ children: themeInit }],
  }),
  beforeLoad: async ({ context: { authSession }, matches }) => {
    if (typeof window === "undefined") {
      const visiting = (routeId: string) => matches.some((match) => match.routeId === routeId);
      if (STATIC_ROUTES.some(visiting)) return { isAuthenticated: false };
      if (visiting("/_app")) return { isAuthenticated: authSession.assumeSignedIn() };
    }
    return { isAuthenticated: await authSession.confirmSignedIn() };
  },
  ssr: true,
  headers: () => ({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "frame-ancestors 'none'",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000",
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <>
      <title>Page not found · Armin</title>
      <SiteNotFound />
    </>
  ),
  component: RootComponent,
});

function RootComponent() {
  const context = useRouteContext({ from: Route.id });
  return (
    <QueryClientProvider client={context.queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <KeybindingsProvider>
            <Outlet />
            <ConsentBanner />
          </KeybindingsProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  const site = useMatches({
    select: (matches) =>
      matches.some(
        (match) =>
          match.staticData.site || (match.context as { landing?: boolean } | undefined)?.landing,
      ),
  });
  return (
    <html lang="en" data-theme="light" data-site={site || undefined} suppressHydrationWarning>
      <head>
        {(site ? SITE_FONTS : APP_FONTS).map((href) => (
          <link
            key={href}
            rel="preload"
            href={href}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
