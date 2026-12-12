---
name: "ChopBox Kitchen"
description: "Warm, appetizing mobile-first food delivery storefront design system with cream surfaces, crisp white cards, deep charcoal type, and vibrant warm orange accents."
---

## Overview

ChopBox Kitchen is a modern, mobile-first food delivery storefront built around warmth, appetite appeal, and effortless one-handed ordering. The visual language pairs a soft cream canvas (`#FAF8F5`) with crisp white product cards, deep charcoal typography (`#1C1917`), and vibrant warm orange (`#F97316`) for primary actions and active states.

The design style is **Warm Minimalist**: generous breathing room, tactile rounded corners (`rounded-2xl` cards and `rounded-full` pills), subtle ambient shadows, and high-contrast, scannable food photography.

## Colors

The palette preserves ChopBox Kitchen's exact brand colors while deriving accessible neutral and status companions from the tonal spread.

- **Warm Orange (`warm-orange` / `primary`):** `#F97316` for primary CTAs, quick-add buttons, and active category highlights, paired with `#1C1917` (`on-primary`) for crisp 6.3:1 contrast.
- **Cream Canvas (`surface`):** `#FAF8F5` soft off-white background that frames crisp white (`#FFFFFF`) food cards.
- **Warm Apricot (`apricot`):** `#FFEDD5` for promotional banner surfaces with deep charcoal text.
- **Deep Charcoal (`on-surface`):** `#1C1917` for primary headings, meal titles, and prices, with `#625D5B` (`on-surface-variant`) for secondary descriptions.
- **Open Green (`status-open`):** `#16A34A` / `#006E2D` for live kitchen status indicators.

```yaml
colors:
  warm-orange: "#F97316"
  apricot: "#FFEDD5"
  cream-canvas: "#FAF8F5"
  charcoal: "#1C1917"
  status-open: "#16A34A"
  status-open-container: "#C5FFC8"
  on-status-open-container: "#002109"
  light:
    primary: "#F97316"
    on-primary: "#1C1917"
    primary-container: "#FFEDD5"
    on-primary-container: "#341100"
    secondary: "#504534"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFEED9"
    on-secondary-container: "#231A0C"
    surface: "#FAF8F5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7EFEB"
    surface-container: "#E9E1DD"
    surface-container-high: "#CCC5C2"
    on-surface: "#1C1917"
    on-surface-variant: "#625D5B"
    outline: "#7B7673"
    outline-variant: "#E9E1DD"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
```

## Typography

**Alata** brings a friendly, slightly rounded geometric character to shop names, promo headlines, and meal titles, while **Instrument Sans** keeps prices, descriptions, and form inputs crisp and legible on mobile screens. **Spline Sans Mono** handles tabular order codes and timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 19px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 17px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

A mobile-first fluid grid (`max-w-md` centered container on larger viewports) using a strict `4px` / `8px` spacing scale. Page margins are `16px`, grid gutters between the 2-column menu cards are `12px`, and vertical section gaps are `16px` to `20px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on tonal contrast between the `#FAF8F5` cream canvas and crisp `#FFFFFF` cards, reinforced by soft, warm-tinted ambient shadows (`0 4px 16px rgba(28, 25, 23, 0.06)`) rather than heavy borders. Bottom sheets and sticky checkout bars use a slightly deeper ambient shadow to float cleanly above the scrolling menu.

## Shapes

Generous, friendly curvature defines the storefront: `rounded-2xl` (`16px`) for product cards and the promo banner, `rounded-3xl` (`24px`) for top corners of bottom sheets, and `rounded-full` (`9999px`) for the search bar, category chips, quick-add buttons, and the sticky checkout pill.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 16px
  3xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel snappy and tactile: button presses and chip selections respond in `120ms`, while bottom sheets slide up smoothly in `260ms` with a decelerating curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is warm, direct, and appetizing. Menu titles use Title Case (`Smoky Party Jollof & Chicken`), prices always use `GHS` with two decimals (`GHS 45.00`) in `tabular-nums`, and action buttons use clear verb phrases (`Order Now`, `Add to Cart`, `Go to Checkout`, `Place Order`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Drawer** → `@components/drawer.html` — `drawer-left`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
