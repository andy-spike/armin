export function safeRedirectPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/")) return undefined;
  const base = "http://localhost";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}
