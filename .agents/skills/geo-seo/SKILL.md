---
name: geo-seo
description: >-
  GEO-first (Generative Engine Optimization) and SEO analysis skill for websites.
  Audits and optimizes sites for AI search engines (ChatGPT, Claude, Perplexity,
  Google AI Overviews, Gemini, Bing Copilot) alongside traditional SEO. Use when
  the user asks for a GEO audit, SEO audit, AI visibility check, citability score,
  AI crawler / robots.txt audit, llms.txt generation, brand mention scan, schema
  markup validation/generation, E-E-A-T content review, client GEO report/PDF, or
  GEO agency prospect/proposal/compare CRM workflows.
---

# GEO-SEO Optimization Skill (Antigravity & Codex)

> **Philosophy:** GEO-first, SEO-supported. Optimize websites to be discovered, crawled, trusted, and cited by generative AI answer engines while preserving technical SEO foundations.

## When This Skill Applies

Activate this skill whenever the user supplies a URL, domain, or requests:
- Full or quick GEO/SEO site audits (`/geo audit <url>`, `/geo quick <url>`)
- Passage-level AI citability scoring (`/geo citability <url>`)
- AI crawler access & `robots.txt` checks (`/geo crawlers <url>`)
- `llms.txt` validation or generation (`/geo llmstxt <url>`)
- Brand authority & external mention scans (`/geo brands <url>`)
- Multi-platform AI search readiness (`/geo platforms <url>`)
- Schema.org JSON-LD audit & generation (`/geo schema <url>`)
- Technical SEO & SSR rendering checks (`/geo technical <url>`)
- Content quality & E-E-A-T evaluation (`/geo content <url>`)
- Client-ready Markdown or PDF reports (`/geo report <url>`, `/geo report-pdf <url>`)
- Agency CRM pipeline, proposals, and monthly progress tracking (`/geo prospect`, `/geo proposal`, `/geo compare`)

---

## Python Environment & Tooling

All deterministic helper scripts live in [scripts/](./scripts/). Prefer the local `.venv` interpreter if present (`./.venv/Scripts/python.exe` on Windows, `./.venv/bin/python3` on macOS/Linux), or fall back to `python` / `python3`.

| Task | Tool / Script | Why |
| :--- | :--- | :--- |
| Fetch raw HTML, `<head>`, JSON-LD, headers, `robots.txt`, `llms.txt`, `sitemap.xml` | [scripts/fetch_page.py](./scripts/fetch_page.py) | Preserves `<head>` and HTTP headers (unlike markdown-stripping web fetchers) and checks SSR vs CSR |
| Score page passages (0–100) for AI quotation | [scripts/citability_scorer.py](./scripts/citability_scorer.py) | Deterministic 5-dimension rubric (134–167 word optimal block detection) |
| Validate or generate `llms.txt` & `llms-full.txt` | [scripts/llmstxt_generator.py](./scripts/llmstxt_generator.py) | Deterministic format validator and sitemap-driven generator |
| Scan brand presence (Wikipedia API + platform URLs) | [scripts/brand_scanner.py](./scripts/brand_scanner.py) | Direct Wikipedia API check + structured scan framework for YouTube, Reddit, LinkedIn, G2, etc. |
| Visual JS-rendered verification (optional) | Antigravity `browser` subagent / Playwright | Use when comparing raw HTML against client-side JS-rendered DOM or capturing screenshots |
| Terminal / Web CRM dashboard | [scripts/crm_dashboard.py](./scripts/crm_dashboard.py), [scripts/webapp/app.py](./scripts/webapp/app.py) | Local agency prospect pipeline backed by `~/.geo-prospects/prospects.json` |

> **Sandbox note:** Scripts that fetch external URLs require network access. If sandboxed execution blocks DNS/HTTP requests, re-run the fetch command with appropriate network permission or inspect with web/browser tools as configured by the host environment.

---

## Command & Intent Routing

| Command / Intent | Workflow | Output File |
| :--- | :--- | :--- |
| **Full Audit** (`/geo audit <url>`) | Run 3-phase orchestration (below) | `GEO-AUDIT-REPORT.md` |
| **Quick Snapshot** (`/geo quick <url>`) | Run `fetch_page.py <url> full` + quick citability/schema/crawler summary | Terminal summary only |
| **Citability** (`/geo citability <url>`) | Run `citability_scorer.py <url>`, summarize top/bottom blocks + rewrites | `GEO-CITABILITY-SCORE.md` |
| **Crawlers** (`/geo crawlers <url>`) | Run `fetch_page.py <url> robots` + check [crawlers-and-llmstxt.md](./references/crawlers-and-llmstxt.md) | `GEO-CRAWLER-ACCESS.md` |
| **llms.txt** (`/geo llmstxt <url>`) | Run `llmstxt_generator.py <url> validate` or `generate` | `llms.txt` + `GEO-LLMSTXT-*.md` |
| **Brand Mentions** (`/geo brands <url>`) | Run `brand_scanner.py "<Brand>" <domain>` + live web/search verification | `GEO-BRAND-MENTIONS.md` |
| **Platform Readiness** (`/geo platforms <url>`) | Evaluate against 5 platform rubrics in [scoring-rubrics.md](./references/scoring-rubrics.md) | `GEO-PLATFORM-OPTIMIZATION.md` |
| **Schema** (`/geo schema <url>`) | Run `fetch_page.py <url> page`, validate JSON-LD, generate from [resources/schema/](./resources/schema/) | `GEO-SCHEMA-REPORT.md` |
| **Technical SEO** (`/geo technical <url>`) | Run `fetch_page.py <url> full`, audit 8 technical categories (SSR priority) | `GEO-TECHNICAL-AUDIT.md` |
| **Content & E-E-A-T** (`/geo content <url>`) | Audit E-E-A-T, freshness, topical depth & AI-slop signals | `GEO-CONTENT-ANALYSIS.md` |
| **Client Report** (`/geo report <url>`) | Aggregate `GEO-*.md` findings into executive business deliverable | `GEO-CLIENT-REPORT.md` |
| **PDF Report** (`/geo report-pdf <url>`) | Render `GEO-AUDIT-REPORT.md` via Pandoc + Headless Chrome/Edge | `GEO-REPORT.pdf` |
| **CRM / Proposal / Compare** | Follow [agency-crm-and-reports.md](./references/agency-crm-and-reports.md) | `~/.geo-prospects/*` |

---

## Full Audit Workflow (`/geo audit <url>`)

### Phase 1: Discovery & Reconnaissance (Sequential)
1. Run `python ./scripts/fetch_page.py <url> full` to capture homepage metadata, response headers, `robots.txt`, `llms.txt`, and up to 50 sitemap URLs.
2. **Detect Business Type** from homepage signals:
   - **SaaS:** Pricing, "Sign up"/"Free trial", `/app`, `/docs`, comparison tables
   - **Local Business:** Physical address, phone, Google Maps embed, service areas
   - **E-commerce:** Product grids, cart, prices, `Product` schema
   - **Publisher:** Blog/articles, author bylines, publication dates, RSS
   - **Agency/Services:** Case studies, portfolio, client logos, service pages
3. Respect crawl quality gates: max 50 pages, 30s timeout, respect `robots.txt` disallows, skip near-duplicate pages (>80% similarity).

### Phase 2: Parallel Analysis (5 Workstreams)
When running in **Antigravity** (via `invoke_subagent` with `research` or `self` subagents) or **Codex** (via parallel subagent/task calls), dispatch these 5 independent tracks concurrently—or execute them sequentially if running in single-agent mode. Load [scoring-rubrics.md](./references/scoring-rubrics.md) and [crawlers-and-llmstxt.md](./references/crawlers-and-llmstxt.md) as needed:

1. **AI Visibility (25% + 20% Brand):** Run `citability_scorer.py`, `llmstxt_generator.py`, `brand_scanner.py`, and crawler checks.
2. **Platform Optimization (10%):** Score Google AI Overviews, ChatGPT Search, Perplexity AI, Google Gemini, and Bing Copilot separately.
3. **Technical Foundations (15%):** Audit SSR vs CSR visibility, security headers, Core Web Vitals risks (LCP/INP/CLS), crawlability, indexability, mobile, URLs.
4. **Content Quality & E-E-A-T (20%):** Score Experience, Expertise, Authoritativeness, Trustworthiness (25 pts each), word count, Flesch readability, freshness, topical authority.
5. **Structured Data (10%):** Validate JSON-LD/Microdata/RDFa from raw `<head>`, audit `sameAs` links, flag deprecated schemas (`HowTo`, restricted `FAQPage`), and draft `@graph` templates from [resources/schema/](./resources/schema/).

### Phase 3: Synthesis & Action Plan (Sequential)
1. Compute the composite **GEO Score (0–100)**:
   `GEO_Score = (Citability * 0.25) + (Brand * 0.20) + (EEAT * 0.20) + (Technical * 0.15) + (Schema * 0.10) + (Platform * 0.10)`
2. Classify findings into **Critical / High / Medium / Low** severity.
3. Write `GEO-AUDIT-REPORT.md` containing:
   - Header metadata (`brand_name`, `Domain`, `Overall GEO Score: XX / 100`, `Audit Date`, `Business Type`, `CMS`) — formatted cleanly so `/geo report-pdf` can parse it
   - Weighted score breakdown table
   - Per-dimension deep dives & copy-pasteable fixes (`robots.txt`, `llms.txt`, JSON-LD)
   - Prioritized Quick Wins + 30-day / 90-day roadmap

---

## Validation Checklist

Before concluding any GEO task:
- [ ] Verify that all numeric scores come from actual script output or documented rubrics (never fabricate metrics or claim unverified page content).
- [ ] Ensure any generated `robots.txt`, `llms.txt`, or JSON-LD snippets are syntactically valid and contain real site URLs/metadata rather than unreplaced placeholders (unless clearly marked `YOUR_*` for user completion).
- [ ] Confirm output Markdown/PDF/JSON files exist on disk and report exact paths and key takeaways to the user.
