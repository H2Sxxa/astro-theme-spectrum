import type { SiteConfig } from "../types/site";

export const siteConfig: SiteConfig = {
  brand: "Spectrum",
  tagline: "The variable-font Astro theme for documentation and product stories.",
  nav: [
    { label: "Docs", href: "/handbook/" },
    { label: "Pricing", href: "/#pricing" },
    { label: "FAQ", href: "/#faq" },
  ],
  docs: {
    defaultSection: "Documentation",
    sectionOrder: ["Getting Started", "Building"],
    extraSidebar: [
      {
        title: "Resources",
        items: [
          { label: "Live Font Axes", href: "/#playground" },
          { label: "Astro Docs", href: "https://docs.astro.build", external: true },
        ],
      },
    ],
  },
  footer: {
    showWordmark: true,
    columns: [
      {
        title: "Product",
        items: [
          { label: "Overview", href: "/#overview" },
          { label: "Typography", href: "/#playground" },
          { label: "Pricing", href: "/#pricing" },
          { label: "FAQ", href: "/#faq" },
        ],
      },
      {
        title: "Colophon",
        items: [
          { label: "Allo Variable Font", href: "https://allo.joshpuckett.me", external: true },
          { label: "Astro", href: "https://astro.build", external: true },
          { label: "Tailwind CSS", href: "https://tailwindcss.com", external: true },
        ],
      },
    ],
  },
};
