export const convexUrl = process.env.ONE_PUBLIC_CONVEX_URL ?? "";
export const convexSiteUrl = process.env.ONE_PUBLIC_CONVEX_SITE_URL ?? "";
export const isBackendConfigured = Boolean(convexUrl && convexSiteUrl);

export function storagePrefixFor(url: string) {
  try {
    return `armin-${new URL(url).hostname}`;
  } catch {
    return "armin-local";
  }
}
