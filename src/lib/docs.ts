import { siteConfig } from "../config/site";
import type { DocEntry, DocFrontmatter, DocPagination, NavGroup } from "../types/site";
import { stripBase } from "./url";

interface MdxPageModule {
  url?: string;
  frontmatter?: DocFrontmatter;
}

const toDocHref = (filePath: string, moduleUrl: string | undefined): string => {
  if (moduleUrl) {
    const clean = stripBase(moduleUrl);
    return clean === "/" ? "/" : `${clean}/`;
  }
  const route = filePath
    .replace(/^.*\/pages/, "")
    .replace(/\/index\.mdx$/, "")
    .replace(/\.mdx$/, "");
  return route ? `${route}/` : "/";
};

const docLoaders = import.meta.glob<MdxPageModule>("../pages/{handbook,docs/**}.mdx");

const sectionRank = (section: string): number => {
  const index = siteConfig.docs.sectionOrder.indexOf(section);
  return index === -1 ? siteConfig.docs.sectionOrder.length : index;
};

const compareDocs = (a: DocEntry, b: DocEntry): number => {
  const sectionDiff = sectionRank(a.section) - sectionRank(b.section);
  if (sectionDiff !== 0) return sectionDiff;
  const orderDiff = a.order - b.order;
  if (orderDiff !== 0) return orderDiff;
  return a.sidebarTitle.localeCompare(b.sidebarTitle);
};

let cachedEntries: Promise<readonly DocEntry[]> | null = null;

export const getDocEntries = (): Promise<readonly DocEntry[]> => {
  if (cachedEntries) return cachedEntries;

  cachedEntries = Promise.all(
    Object.entries(docLoaders).map(async ([filePath, load]) => {
      const mod = await load();
      const fm = mod?.frontmatter;
      if (!fm?.title) return null;

      return {
        href: toDocHref(filePath, mod.url),
        title: fm.title,
        sidebarTitle: fm.sidebarTitle ?? fm.title,
        section: fm.section ?? siteConfig.docs.defaultSection,
        order: fm.order ?? Number.MAX_SAFE_INTEGER,
        description: fm.description,
        hidden: Boolean(fm.hidden),
        prev: fm.prev,
        next: fm.next,
      } satisfies DocEntry;
    }),
  ).then((list) =>
    list
      .filter((entry): entry is DocEntry => entry !== null && !entry.hidden)
      .sort(compareDocs),
  );

  return cachedEntries;
};

export const getDocsSidebar = async (
  extraGroups: readonly NavGroup[],
): Promise<readonly NavGroup[]> => {
  const entries = await getDocEntries();
  const groupMap = new Map<string, NavGroup>();

  for (const entry of entries) {
    const existing = groupMap.get(entry.section);
    const link = { label: entry.sidebarTitle, href: entry.href };
    if (existing) {
      existing.items.push(link);
    } else {
      groupMap.set(entry.section, { title: entry.section, items: [link] });
    }
  }

  return [...groupMap.values(), ...siteConfig.docs.extraSidebar, ...extraGroups];
};

export const getDocPagination = async (
  currentPathname: string,
  frontmatter: DocFrontmatter,
): Promise<DocPagination> => {
  const entries = await getDocEntries();
  const normalizedCurrent = stripBase(currentPathname);
  const currentIndex = entries.findIndex(
    (entry) => stripBase(entry.href) === normalizedCurrent,
  );

  const autoPrev =
    currentIndex > 0
      ? { label: entries[currentIndex - 1].sidebarTitle, href: entries[currentIndex - 1].href }
      : undefined;
  const autoNext =
    currentIndex >= 0 && currentIndex < entries.length - 1
      ? { label: entries[currentIndex + 1].sidebarTitle, href: entries[currentIndex + 1].href }
      : undefined;

  const prev =
    frontmatter.prev === false ? undefined : (frontmatter.prev ?? autoPrev);
  const next =
    frontmatter.next === false ? undefined : (frontmatter.next ?? autoNext);

  return { prev, next };
};

export const isCurrentPath = (href: string, currentPathname: string): boolean => {
  if (href.startsWith("http") || href.includes("#")) return false;
  return stripBase(href) === stripBase(currentPathname);
};
