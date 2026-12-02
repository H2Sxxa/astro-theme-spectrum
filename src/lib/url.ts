const EXTERNAL_PROTOCOL = /^(?:[a-z][a-z\d+\-.]*:|\/\/)/i;

const getNormalizedBase = (): string => {
  const raw = import.meta.env.BASE_URL || "/";
  return raw.endsWith("/") ? raw : `${raw}/`;
};

/**
 * Prepends Astro's configured `base` to root-relative paths so the site
 * works identically at `/` and subpaths like `https://user.github.io/repo/`.
 */
export const withBase = (href: string): string => {
  if (!href || href.startsWith("#") || EXTERNAL_PROTOCOL.test(href)) {
    return href;
  }

  const base = getNormalizedBase();
  if (base === "/") {
    return href.startsWith("/") ? href : `/${href}`;
  }

  if (href === base || href.startsWith(base)) {
    return href;
  }

  const cleanHref = href.startsWith("/") ? href.slice(1) : href;
  return `${base}${cleanHref}`;
};

/**
 * Removes Astro's configured `base` prefix from a pathname, returning a
 * canonical app-relative path (e.g. `/repo/handbook/` -> `/handbook`).
 */
export const stripBase = (pathname: string): string => {
  const base = getNormalizedBase();
  let result = pathname;

  if (base !== "/") {
    const baseNoTrail = base.slice(0, -1);
    if (result === baseNoTrail || result === base) {
      result = "/";
    } else if (result.startsWith(base)) {
      result = `/${result.slice(base.length)}`;
    }
  }

  const trimmed = result.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
};
