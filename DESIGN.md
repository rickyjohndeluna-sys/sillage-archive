# SILLAGE — Light Art Deco Design System

## Design Read
Reading this as: **SILLAGE Olfactory & Dupe Concordance** for fragrance collectors ("fragheads") comparing niche and designer icons against Middle Eastern clones, a **showcase + editorial archive** surface with a **Light Parisian Art Deco (1925 Lalique × Cartier Ivory, Malachite Emerald & Burnished Brass)** visual language, on **Vanilla HTML + CSS + ES Modules**. Dials: V7 M6 D6.

## Typography Routing (`typography-skills` Plugin)
- **Routed to:** `typeface-selection` + `hierarchy-and-scale` + `typography-accessibility` + `font-loading-and-performance`.
- **Display (`--font-display`):** `'Cormorant Garamond', 'Cormorant Fallback', Georgia, serif` (roman weights `400`, `500`, `600`; zero italic display headings).
- **Body & UI (`--font-body`):** `'Plus Jakarta Sans', 'Jakarta Fallback', sans-serif` (weights `400`, `500`, `600`, `700`, `tabular-nums` on percentages, prices, and wear hours).
- **Numeric Mono (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` (strictly for figures, percentages, and prices).
- **Webfont CLS Mitigation:** Metric-matched local `@font-face` fallbacks with `font-display: swap`.

## Color & Material System (Light Art Deco Default)
- **Light Ivory Deco (`:root`, default):**
  - `--bg-canvas: #f6f2e8` (champagne ivory)
  - `--bg-surface: #fcfaf5` (porcelain alabaster)
  - `--bg-elevated: #efe9dc` (recessed limestone plinth)
  - `--bg-bottle-stage: #fbf9f4` (gallery mat so authentic white-ground flacon photos integrate cleanly)
  - `--ink-primary: #171410`, `--ink-secondary: #413a31`, `--ink-muted: #63594c`
  - `--accent: #123c2f` (Parisian Malachite Emerald), `--accent-hover: #0c2b21`, `--accent-ink: #fcfaf5`
  - `--deco-gold: #9b7128` (ornamental brass rules, stepped brackets, sunburst dividers), `--deco-gold-ink: #765317` (AA-compliant antique gold ink)
  - `--deco-lacquer: #7a2328` (crimson lacquer accent)
- **Optional Midnight Deco (`[data-theme="noir"]`):** Deep obsidian `#0e0c0a` with warm brass `#c89b54` while keeping `.bottle-stage` on warm porcelain `#f6f2e8` so original retail bottle photos stay crisp in both modes.

```design-tokens
colors:
  ivory-deco:
    --bg-canvas: #f6f2e8
    --bg-surface: #fcfaf5
    --bg-elevated: #efe9dc
    --bg-subtle: #e5decb
    --border-subtle: #dcd2be
    --border-strong: #b99f6c
    --ink-primary: #171410
    --ink-secondary: #413a31
    --ink-muted: #63594c
    --accent: #123c2f
    --accent-hover: #0c2b21
    --accent-ink: #fcfaf5
    --deco-gold: #9b7128
    --deco-gold-ink: #765317
fonts:
  --font-display: "'Cormorant Garamond', 'Cormorant Fallback', Georgia, serif"
  --font-body: "'Plus Jakarta Sans', 'Jakarta Fallback', sans-serif"
  --font-mono: "'JetBrains Mono', ui-monospace, monospace"
radii:
  --radius-xs: 2px
  --radius-sm: 4px
  --radius-md: 6px
  --radius-lg: 8px
  --radius-pill: 9999px
```
