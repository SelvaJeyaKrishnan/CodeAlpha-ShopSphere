---
name: "ShopSphere Design System"
description: "Editorial minimalist international e-commerce design system built on warm ivory surfaces, deep charcoal typography, and electric blue accents."
---

## Overview

ShopSphere is an international, curated e-commerce destination designed with editorial restraint and commercial clarity. The aesthetic pairs a warm ivory canvas (`#FAF9F6`) with crisp white product cards, deep charcoal typography (`#171717`), and disciplined electric blue accents (`#315CF5`). Rather than relying on heavy gradients or overly rounded containers, the system uses architectural proportions, hairline borders, and high-resolution lifestyle photography to keep focus on the products.

## Colors

The palette is anchored by **Warm Ivory** (`#FAF9F6`) as the primary page ground, **Deep Charcoal** (`#171717`) for high-contrast editorial typography, and **Electric Blue** (`#315CF5`) reserved strictly for primary actions, active navigation states, and key conversion moments. Dark charcoal-obsidian (`#141518`) grounds the announcement strip, seasonal campaign banner, and footer, paired with warm **Champagne Gold** (`#E6C27C`) for limited-time campaign highlights.

- **Primary (`#315CF5`):** Electric blue for primary CTAs, active tabs, and interactive focus rings.
- **Secondary (`#171717`):** Deep charcoal for primary headings, wordmark emphasis, and secondary dark surfaces.
- **Surface (`#FAF9F6`):** Warm ivory ground that reduces glare and frames studio product photography.
- **Surface Container Lowest (`#FFFFFF`):** Crisp white card surfaces for product and category tiles.
- **Semantic Status:** Green (`#15803D`) for trending discount tags and red (`#BA1A1A`) for urgent best-seller markdowns.

```yaml
colors:
  warm-ivory: "#FAF9F6"
  deep-charcoal: "#171717"
  electric-blue: "#315CF5"
  champagne-gold: "#E6C27C"
  on-champagne-gold: "#261900"
  surface-dark: "#141518"
  on-surface-dark: "#FAF9F6"
  light:
    primary: "#315CF5"
    on-primary: "#FFFFFF"
    primary-container: "#F0EFFF"
    on-primary-container: "#001355"
    secondary: "#171717"
    on-secondary: "#FFFFFF"
    surface: "#FAF9F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F1EE"
    surface-container: "#E3E2E0"
    on-surface: "#171717"
    on-surface-variant: "#5E5F5D"
    outline: "#777775"
    outline-variant: "#E3E2E0"
    success: "#15803D"
    on-success: "#FFFFFF"
    success-container: "#DCFCE7"
    on-success-container: "#14532D"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFEDEA"
    on-error-container: "#410002"
  dark:
    primary: "#93A6FF"
    on-primary: "#001355"
    surface: "#141518"
    on-surface: "#FAF9F6"
    on-surface-variant: "#ABABA9"
    outline-variant: "#2F312F"
```

## Typography

All type roles use **Inter** for clean geometric legibility, crisp tabular numerals (`tabular-nums`) on prices and review counts, and tight tracking on display headlines. Every display level above `32px` defines a corresponding `-mobile` token.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.4px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
```

## Layout & Spacing

Designed desktop-first for a `1440px` viewport with a `1344px` max-width inner grid and `48px` horizontal page margins on desktop (`16px` on mobile). Sections are separated by generous `48px` vertical rhythm, while internal card grids use `16px`–`24px` gutters on an `8px` base scale. On mobile viewports, multi-column product grids collapse from 4 columns to 2 columns or 1 column, and category tiles wrap cleanly into 2 or 3 columns.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 48px
```

## Elevation & Depth

Hierarchy is established primarily through surface contrast (`#FFFFFF` cards resting on `#FAF9F6` warm ivory) and crisp `1px` hairline borders (`#E3E2E0`). Interactive cards elevate slightly on hover with a refined, low-opacity ambient shadow rather than heavy drop shadows or blur effects.

## Shapes

To avoid generic, overly bubbly UI, cards and inputs use restrained architectural radii (`8px`–`12px`). Pill radii (`9999px`) are reserved exclusively for compact action buttons, discount badges, and search inputs.

```yaml
rounded:
  none: 0px
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate (`150ms` ease-out for hover states, border highlights, and add-to-cart feedback). Images inside product and category cards scale subtly (`scale-105`) on hover without shifting layout geometry.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is direct, international, and conversion-focused without hype or filler. Headlines use title case (`Discover More. Live Better.`), navigation and category labels stay concise (1–2 words), and product pricing pairs bold current prices with muted strikethrough list prices and clear percentage-off badges.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
