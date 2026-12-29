import "../styles/theme.css";
import "../styles/theme.web.css";
import { Head, SchemeProvider, Slot } from "one";
import favicon from "../assets/favicon.png";
import { ThemeRoot } from "../components/ThemeRoot";
import { AppProviders } from "../lib/convex";

export { ScreenError as ErrorBoundary } from "../components/ScreenError";

export default function Layout() {
  return (
    <SchemeProvider>
      <Head>
        <title>Armin</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" type="image/png" sizes="48x48" href={favicon} />
      </Head>
      <AppProviders>
        <ThemeRoot>
          <Slot />
        </ThemeRoot>
      </AppProviders>
    </SchemeProvider>
  );
}
