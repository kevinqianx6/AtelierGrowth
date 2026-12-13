---
name: awesome-design
description: Design system skill powered by VoltAgent/awesome-design-md (134 curated brand DESIGN.md specifications). Use when designing or redesigning web UIs, layouts, typography, color tokens, and components with world-class editorial or product design systems.
---

# Awesome Design System Skill (`awesome-design.md`)

This skill bundles the `VoltAgent/awesome-design-md` catalog of 134 production `DESIGN.md` specifications under `catalog/design-md/<brand>/DESIGN.md`.

## Workflow

1. **Select the Design System**:
   - Inspect `catalog/README.md` or `catalog/design-md/` to pick the `DESIGN.md` that matches the product's domain and desired aesthetic:
     - Editorial / AI Intelligence / Knowledge Studio: `anthropic`, `claude`, `openai`, `perplexity`, `sanity`, `wired`
     - Minimalist Developer / Precision SaaS: `vercel`, `linear.app`, `raycast`, `cursor`, `stripe`, `resend`
     - Expressive Brand / Product Marketing: `framer`, `clay`, `figma`, `notion`, `airbnb`
2. **Load the Reference Spec**:
   - Read `catalog/design-md/<brand>/DESIGN.md` for exact color tokens (`canvas`, `surface`, `ink`, `hairline`, `primary`), typography scale (`fontFamily`, `fontSize`, `lineHeight`, `letterSpacing`), border radius, spacing rhythm, and component specs.
3. **Create / Update Project `DESIGN.md`**:
   - Synthesize the chosen tokens into the project's `DESIGN.md` so all UI components share a coherent design grammar.
4. **Enforce Typography, Layout & Restraint Rules**:
   - Never fall back to generic dark-slate neon gradients or noisy pill clutter.
   - Maintain clear typographic contrast between Display Serif/Sans headlines, crisp UI Sans body, and tabular Monospace metrics.
   - Preserve generous negative space, crisp `1px` structural hairlines, and single-accent focus for primary actions.
