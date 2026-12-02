export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavLink[];
}

export interface DocFrontmatter {
  title: string;
  description?: string;
  section?: string;
  order?: number;
  sidebarTitle?: string;
  hidden?: boolean;
  prev?: NavLink | false;
  next?: NavLink | false;
}

export interface DocEntry {
  href: string;
  title: string;
  sidebarTitle: string;
  section: string;
  order: number;
  description?: string;
  hidden: boolean;
  prev?: NavLink | false;
  next?: NavLink | false;
}

export interface DocPagination {
  prev?: NavLink;
  next?: NavLink;
}

export interface DocsConfig {
  defaultSection: string;
  sectionOrder: readonly string[];
  extraSidebar: readonly NavGroup[];
}

export interface FooterConfig {
  columns: readonly NavGroup[];
  showWordmark: boolean;
}

export interface SiteConfig {
  brand: string;
  tagline: string;
  nav: readonly NavLink[];
  docs: DocsConfig;
  footer: FooterConfig;
}
