# GEO Scoring Rubrics & Platform Checklists

Use this reference when running `/geo audit`, `/geo platforms`, `/geo technical`, `/geo content`, or `/geo schema`.

---

## 1. Composite GEO Score Formula (0–100)

```text
GEO_Score = (Citability_Visibility * 0.25)
          + (Brand_Authority       * 0.20)
          + (Content_EEAT          * 0.20)
          + (Technical_Foundations * 0.15)
          + (Structured_Data       * 0.10)
          + (Platform_Optimization * 0.10)
```

| Score Range | Rating | Meaning |
| :--- | :--- | :--- |
| 90–100 | Excellent | Highly likely to be cited and recommended by AI systems |
| 75–89 | Good | Strong foundation with targeted optimization opportunities |
| 60–74 | Fair | Moderate presence; meaningful visibility gaps |
| 40–59 | Poor | Weak signals; AI engines struggle to extract or trust content |
| 0–39 | Critical | Largely invisible to generative AI search |

---

## 2. AI Citability & Visibility (25%)

Sub-score composition:
- **Citability Score (35%)** — Computed deterministically by `scripts/citability_scorer.py`:
  - Answer Block Quality (30 pts): Direct definition in first 60 words, question-based heading, short sentences (5–25 words), attributed claims
  - Self-Containment (25 pts): **134–167 words** optimal passage length (10 pts), pronoun density < 2% (8 pts), 3+ proper nouns (7 pts)
  - Structural Readability (20 pts): Avg sentence length 10–20 words, transition words, numbered steps, clean breaks
  - Statistical Density (15 pts): Percentages, currency figures, unit-contextualized numbers, years, named sources
  - Uniqueness Signals (10 pts): Original research language, case studies, specific tool/product names
- **Brand Mention Score (30%)** — See Brand Authority below
- **Crawler Access Score (25%)** — Starts at 100; -15 per Tier 1 crawler blocked, -5 per Tier 2 blocked, -10 if no sitemap in `robots.txt`
- **llms.txt Score (10%)** — 0 (absent), 30 (malformed), 50 (minimal), 70 (solid coverage), 90–100 (comprehensive + `llms-full.txt`)

---

## 3. Brand Authority Signals (20%)

Brand mentions correlate **3x more strongly** with AI citations than backlinks (Ahrefs Dec 2025 study of 75,000 brands; YouTube correlation 0.737 vs Domain Rating 0.266).

| Platform | Weight | Evaluation Signals |
| :--- | :--- | :--- |
| **YouTube** | 25% | Official channel, tutorials/demos, third-party creator reviews, transcripts/chapters |
| **Reddit** | 25% | Subreddit presence, authentic discussions in niche subreddits, recency (< 6 mo), sentiment |
| **Wikipedia / Wikidata** | 20% | Verified via Wikipedia API (`en.wikipedia.org/w/api.php`), Wikidata Q-item, article quality |
| **LinkedIn** | 15% | Company page, follower scale, thought-leadership cadence |
| **Industry & Review Platforms** | 15% | G2, Trustpilot, Capterra, Quora, Stack Overflow, GitHub, Hacker News, Crunchbase, press |

---

## 4. Content Quality & E-E-A-T (20%)

Each E-E-A-T pillar is scored **0–25** (combined 60% of content score):
- **Experience (0–25):** Original data/experiments, case studies with measurable outcomes, first-hand walkthroughs, screenshots, before/after metrics, candid failure lessons.
- **Expertise (0–25):** Named author byline, credentials/certifications, linked bio page, technical depth, methodology transparency, `Person` schema.
- **Authoritativeness (0–25):** Comprehensive About page, authoritative outbound/inbound citations, industry awards/press, `sameAs` entity linking.
- **Trustworthiness (0–25):** HTTPS, visible physical contact info, privacy/terms policies, editorial/correction standards, transparent sourcing, visible publish & update dates.

Additional Content Modifiers (40% of content score):
- **Content Metrics (15%):** Word count depth (flag < 300 words as thin; prefer 1,500–3,000+ for pillar guides), approximate Flesch readability, clean heading hierarchy.
- **AI Content Assessment (10%):** Flag generic filler/hedging overload; reward specific voice & proprietary insights.
- **Topical Authority (10%):** +10 pts for 20+ well-clustered pages down to -5 pts for < 5 isolated pages.
- **Content Freshness (5%):** Visible `datePublished` / `dateModified` recency.

---

## 5. Technical Foundations (15%)

| Component | Weight | Critical Checks |
| :--- | :--- | :--- |
| **SSR / JS Dependency** | 25% | Compare raw `fetch_page.py` HTML vs browser-rendered DOM. AI crawlers generally do **not** execute JS; empty SPA shells fail critically. |
| **Meta Tags & Indexability** | 15% | `<title>` (50–60 chars), meta description (150–160 chars), self-referencing canonical, `noindex` traps, Open Graph, `hreflang` |
| **Crawlability** | 15% | `robots.txt` validity, AI crawler rules, XML sitemap `<lastmod>` accuracy |
| **Security Headers** | 10% | HTTPS (-30 if missing), HSTS (-10), CSP (-10), `X-Frame-Options` (-5), `X-Content-Type-Options` (-5), `Referrer-Policy` (-5), `Permissions-Policy` (-3) |
| **Core Web Vitals Risk** | 10% | Static HTML risk indicators for LCP (< 2.5s), **INP** (< 200ms, replaced FID), CLS (< 0.1); note that field truth requires CrUX / PageSpeed Insights |
| **Mobile Optimization** | 10% | Viewport meta, responsive images (`srcset`), >= 16px base font, >= 44px touch targets |
| **URL Structure** | 5% | Lowercase, hyphenated, <= 100 chars, shallow hierarchy, no session IDs |
| **Response Headers & Status** | 5% | HTTP 200 vs redirect chains, `gzip`/`br` compression, caching (`Cache-Control`, `ETag`), `Link` headers (RFC 8288) |
| **Additional Checks** | 5% | Clean HTML semantics, no broken internal navigation |

---

## 6. Structured Data / Schema (10%)

Score 0–100 across 10 checks (must be **server-rendered JSON-LD**, not JS-injected):
1. `Organization` / `LocalBusiness` (20 pts; full 20 pts requires 3+ `sameAs` links)
2. `Article` / `BlogPosting` / `NewsArticle` (15 pts; `author` as `Person` + `dateModified`)
3. `Person` author schema (15 pts; `sameAs`, `jobTitle`, `knowsAbout`)
4. `sameAs` completeness (15 pts; 5+ platforms including Wikipedia/Wikidata = 15 pts)
5. `speakable` property (10 pts)
6. `BreadcrumbList` (5 pts)
7. `WebSite` + `SearchAction` (5 pts)
8. No deprecated schemas (5 pts) — Flag `HowTo` (removed Sep 2023), `SpecialAnnouncement` (deprecated), and `FAQPage` misuse (restricted to gov/health since Aug 2023)
9. JSON-LD format preferred over Microdata/RDFa (5 pts)
10. Syntax & property validation without errors (5 pts)

---

## 7. Platform-Specific Optimization (10%)

Because only ~11% of domains are cited by both ChatGPT and Google AI Overviews for the same query, score each platform 0–100 independently:

| Platform | Key Scoring Factors |
| :--- | :--- |
| **Google AI Overviews** | Content structure (40): Q&A headings + 40–60 word direct answers + tables; Source authority (30): top-10 organic potential & outbound citations; Technical (30): semantic HTML, schema, speed |
| **ChatGPT Web Search** | Entity recognition (35): Wikipedia/Wikidata + `sameAs`; Content preferences (40): quotable facts + stats + dates; Crawler access (25): `OAI-SearchBot`, `ChatGPT-User`, `GPTBot` allowed |
| **Perplexity AI** | Community validation (30): Reddit/Quora/Stack Overflow mentions; Source directness (30): primary data/docs; Freshness (20); Technical access (20): `PerplexityBot` allowed + SSR |
| **Google Gemini** | Google ecosystem (35): YouTube, Google Business Profile, Google Scholar/News; Knowledge Graph (30): Knowledge Panel & `sameAs`; Content quality (35): long-form topical clusters |
| **Bing Copilot** | IndexNow protocol + `msvalidate.01`, Bing Webmaster signals, structured professional tone, Microsoft ecosystem (LinkedIn company page, GitHub for tech), fast load speed |
