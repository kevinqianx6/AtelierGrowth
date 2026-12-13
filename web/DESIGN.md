# DESIGN.md — Atelier Growth Editorial System
Derived from `VoltAgent/awesome-design-md` (`anthropic` + `claude` + `vercel` editorial & precision tokens).

## Aesthetic Direction
A quiet, gallery-grade **Editorial Intelligence & Strategy Studio** on warm ivory paper (`#FAF9F5`), pairing expressive editorial serif headlines (`Newsreader` / `Noto Serif SC`) with crisp geometric UI sans (`Plus Jakarta Sans` / `Noto Sans SC`) and tabular monospace telemetry (`JetBrains Mono`), punctuated by Anthropic/Claude terracotta (`#CC785C`) and stark obsidian ink (`#141413`).

## Color Tokens
- `canvas`: `#FAF9F5` (Warm ivory paper)
- `surface-card`: `#FFFFFF`
- `surface-soft`: `#F5F4ED` (Oat paper fill)
- `surface-strong`: `#E8E6DC`
- `ink`: `#141413`
- `ink-body`: `#3D3D3A`
- `ink-muted`: `#5E5D59`
- `ink-subtle`: `#87867F`
- `hairline`: `#DEDCD1`
- `hairline-strong`: `#C2C0B6`
- `primary`: `#141413` (Obsidian CTA)
- `accent-terracotta`: `#CC785C` / `#B85D43`
- `accent-forest`: `#2A5B4C`

## Typography Scale
- **Display XL**: `Newsreader`, `Noto Serif SC`, Georgia, serif — `clamp(2.25rem, 4.4vw, 3.75rem)`, weight `500`, line-height `1.08`, letter-spacing `-0.03em`
- **Heading**: `Plus Jakarta Sans`, `Noto Sans SC`, sans-serif — weight `600`, letter-spacing `-0.02em`
- **Body**: `Plus Jakarta Sans`, `Noto Sans SC`, sans-serif — `15px`, line-height `1.65`, color `#3D3D3A`
- **Telemetry / Indices**: `JetBrains Mono`, monospace — `font-variant-numeric: tabular-nums`, `11px–13px`

## Layout & Component Rules
1. **Top Bar**: Minimal `56px` architectural bar with `1px` bottom hairline, serif brand mark, and clean underline-indicator navigation.
2. **Hero Command Stage**: Centered/editorial grid housing the brand-product-requirements brief card directly above the primary **「生成最佳方案」** trigger (no manual URL-paste clutter).
3. **Cards & Grids**: Crisp `1px solid #DEDCD1` borders, `16px` (`rounded-2xl`) radius, `24px` internal breathing room, zero heavy shadows at rest, crisp `#141413` hairline focus on hover.
4. **Restraint**: Max 1 accent highlight per card, tabular scores, and generous section rhythm (`space-y-16`).
