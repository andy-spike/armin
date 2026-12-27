import "../styles/theme.css";
import "../styles/theme.web.css";
import { Head, Slot } from "one";
import { AppProviders } from "../lib/convex";

export default function Layout() {
  return (
    <>
      <Head>
        <title>Armin</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <AppProviders>
        <Slot />
      </AppProviders>
    </>
  );
}
