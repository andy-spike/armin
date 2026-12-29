export const DOCS_PATH = "/docs";

export function normalizeDocSlug(raw = "") {
  return raw
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/index$/, "");
}

export function docsPath(path = "") {
  const clean = normalizeDocSlug(path);
  return clean ? `${DOCS_PATH}/${clean}` : DOCS_PATH;
}
