const SVG_CACHE = new Map<string, string>();
const INFLIGHT_CACHE = new Map<string, Promise<string | undefined>>();

const normalizeSvgMarkup = (svgMarkup: string): string => {
  let normalized = svgMarkup.trim();

  if (normalized.startsWith("<?xml")) {
    normalized = normalized.replace(/^<\?xml[^>]*>\s*/i, "");
  }

  return normalized;
};

const isMaterialIconPath = (src: string | undefined): src is string =>
  typeof src === "string" && src.startsWith("/material-icons/icons/");

export const getCachedMaterialIconSvg = (src: string | undefined): string | undefined => {
  if (!isMaterialIconPath(src)) {
    return undefined;
  }

  return SVG_CACHE.get(src);
};

export const cacheMaterialIcon = async (
  src: string | undefined,
): Promise<string | undefined> => {
  if (!isMaterialIconPath(src)) {
    return undefined;
  }

  const cached = SVG_CACHE.get(src);
  if (cached) {
    return cached;
  }

  const pending = INFLIGHT_CACHE.get(src);
  if (pending) {
    return pending;
  }

  const fetchPromise = fetch(src, { cache: "force-cache" })
    .then(async (response) => {
      if (!response.ok) {
        return undefined;
      }

      const normalized = normalizeSvgMarkup(await response.text());
      SVG_CACHE.set(src, normalized);
      return normalized;
    })
    .catch(() => undefined)
    .finally(() => {
      INFLIGHT_CACHE.delete(src);
    });

  INFLIGHT_CACHE.set(src, fetchPromise);
  return fetchPromise;
};

export const primeMaterialIconPaths = (paths: Array<string | undefined>): void => {
  const uniquePaths = new Set<string>();

  for (const path of paths) {
    if (isMaterialIconPath(path)) {
      uniquePaths.add(path);
    }
  }

  for (const path of uniquePaths) {
    void cacheMaterialIcon(path);
  }
};
