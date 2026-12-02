# Spectrum

> A flat Constructivist Astro theme for technical documentation and product stories—built with **Allo** variable typography, **Tailwind CSS 4**, **MDX**, and a zero-dependency **WebGL holographic foil** engine.

![Astro 7](https://img.shields.io/badge/Astro-7-0c0d10?style=flat-square&logo=astro&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0c0d10?style=flat-square&logo=tailwindcss&logoColor=white)
![MDX](https://img.shields.io/badge/MDX-enabled-0c0d10?style=flat-square&logo=mdx&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0c0d10?style=flat-square&logo=typescript&logoColor=white)

## Preview

| Light (Pearl Guilloché Foil) | Dark (Obsidian Guilloché Foil) |
| --- | --- |
| ![Spectrum Home Light](.github/assets/home-light.png) | ![Spectrum Home Dark](.github/assets/home-dark.png) |

![Spectrum Docs](.github/assets/docs-light.png)

---

## Highlights

- **Flat Constructivist Aesthetic** — Pure `#FFFFFF` / `#0C0D10` planes, `0px` sharp geometry, `1px` structural dividers, and zero drop shadows.
- **WebGL Holographic Foil Engine** — Zero-dependency 45° wavy guilloché micro-grating & pearlescent dot-lattice shader (`src/lib/foilEngine.ts`) with pointer tilt, physically-based concave press interaction, off-screen `IntersectionObserver` pause, DPR clamping, `prefers-reduced-motion` support, and automatic pure-CSS fallback.
- **Composable Homepage Primitives** — Modular Astro sections under `src/components/home/` (`HomeHero`, `FeatureGrid`, `SplitShowcase`, `PricingSection`, `FaqSection`, `CtaBanner`) designed for both quick data props and full Astro `<slot />` overrides.
- **Auto-Generated MDX Documentation** — Drop a `.mdx` file into `src/pages/docs/` with `section` and `order` frontmatter; the sidebar, mobile navigation drawer, table of contents, footer docs list, and `Previous / Next` pagination update automatically.
- **Tailwind Typography + Dual-Theme Shiki** — Clean `prose` rendering mapped directly to theme tokens, paired with Shiki `github-light` / `github-dark-default` syntax highlighting.
- **Synchronized Radial Theme Transition** — View Transitions API circular reveal anchored at the toggle button, frame-locked with the WebGL canvas to eliminate flicker.
- **GitHub Pages & Subpath Ready** — Full `BASE_PATH` support (`https://<user>.github.io/<repo>/`) via `withBase()` and a ready-to-use `.github/workflows/page.yaml`.

---

## Quick Start

```bash
pnpm install
pnpm dev
```

| Command | Action |
| --- | --- |
| `pnpm dev` | Start local dev server (`localhost:4321`) |
| `pnpm build` | Build static site into `dist/` |
| `pnpm preview` | Preview the production build locally |

---

## Project Structure

```text
.
├── .github/workflows/
│   └── page.yaml                 # GitHub Pages auto-deploy workflow
├── public/
│   └── favicon.svg
└── src/
    ├── components/
    │   ├── home/                 # Composable homepage sections
    │   │   ├── HomeHero.astro
    │   │   ├── SectionShell.astro
    │   │   ├── SlashEyebrow.astro
    │   │   ├── FeatureGrid.astro
    │   │   ├── SplitShowcase.astro
    │   │   ├── PricingSection.astro
    │   │   ├── PricingTier.astro
    │   │   ├── FaqSection.astro
    │   │   └── CtaBanner.astro
    │   ├── HolographicFoilBackground.astro
    │   ├── OverlayScrollbar.astro
    │   ├── SiteFooter.astro
    │   ├── VariablePlayground.astro
    │   └── Callout.astro
    ├── config/
    │   └── site.ts               # Centralized brand, nav, footer & docs config
    ├── layouts/
    │   ├── BaseLayout.astro      # Site shell, header & radial theme transition
    │   └── DocsLayout.astro      # 3-column responsive docs layout + TOC
    ├── lib/
    │   ├── foilEngine.ts         # Framework-agnostic WebGL optical shader
    │   ├── docs.ts               # Auto-discovered docs sidebar & pagination
    │   └── url.ts                # Subpath-safe withBase() / stripBase()
    ├── pages/
    │   ├── index.astro           # Homepage composition
    │   ├── handbook.mdx          # Docs entry page
    │   └── docs/                 # Additional MDX documentation pages
    ├── styles/
    │   └── global.css            # Tailwind v4 tokens, prose & scrollbar rules
    ├── types/
    │   └── site.ts               # Shared TypeScript interfaces
    └── env.d.ts
```

---

## Customization

### 1. Site Configuration

Edit [`src/config/site.ts`](src/config/site.ts) to update brand name, tagline, top navigation, footer columns, documentation section ordering, and extra sidebar links:

```ts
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
        items: [{ label: "Astro Docs", href: "https://docs.astro.build", external: true }],
      },
    ],
  },
  // ...
};
```

### 2. Adding Documentation Pages

Create any `.mdx` file under `src/pages/docs/` using `DocsLayout.astro`:

```mdx
---
layout: ../../layouts/DocsLayout.astro
section: Building
order: 4
title: Deployment
description: Deploying Spectrum to GitHub Pages, Cloudflare, or Vercel.
---

Your documentation content here.
```

The sidebar, mobile drawer, footer documentation list, and `Previous / Next` links are generated automatically.

### 3. Holographic Foil Background

Mount `HolographicFoilBackground` inside any `relative overflow-hidden` container:

```astro
---
import HolographicFoilBackground from "../components/HolographicFoilBackground.astro";
---

<section class="relative overflow-hidden border border-line p-10">
  <HolographicFoilBackground
    renderMode="webgl"
    stripeDensity={155}
    waveFrequency={1.65}
    iridescenceStrength={0.72}
    fadeTop={0.82}
  />
  <div class="relative z-10">Content</div>
</section>
```

Set `renderMode="css"` if you need dozens of foil cards on a single page without allocating extra WebGL contexts.

### 4. Typography & Theme Tokens

- **Font**: `allo-font` is imported once in `src/layouts/BaseLayout.astro` (supports `wght` 100–900, `ROND` 0–100, `opsz` 9–32). Swap `--font-sans` in `src/styles/global.css` to use any other variable typeface.
- **Colors**: Light (`:root`) and dark (`.dark`) tokens (`--paper`, `--surface`, `--tint`, `--ink`, `--muted`, `--line`) are defined in `src/styles/global.css` and mapped via Tailwind v4 `@theme inline`.

---

## Deployment (GitHub Pages)

This repository includes [`.github/workflows/page.yaml`](.github/workflows/page.yaml) using `actions/configure-pages@v5`, which automatically resolves `SITE_URL` and `BASE_PATH` for root domains, project subpaths (`https://<user>.github.io/<repo>/`), and custom domains.

1. Push to `main`.
2. In your GitHub repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

To build for a subpath locally:

```bash
SITE_URL=https://username.github.io BASE_PATH=/astro-theme-spectrum pnpm run build
```

---

## Credits

- Built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com)
- Variable typeface: [Allo](https://allo.joshpuckett.me) (SIL OFL 1.1)
