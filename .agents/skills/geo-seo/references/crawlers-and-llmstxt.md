# AI Crawlers & llms.txt Reference

Use this reference when executing `/geo crawlers` or `/geo llmstxt`.

---

## 1. The 14 AI Crawlers (3 Tiers)

### Tier 1: Critical for AI Search Visibility (RECOMMEND: ALLOW)
Blocking these directly removes the site from live AI search results and user-triggered AI browsing.

| Crawler | Operator | Purpose |
| :--- | :--- | :--- |
| `GPTBot` | OpenAI | ChatGPT web browsing, search & model improvement |
| `OAI-SearchBot` | OpenAI | Powers live ChatGPT Search results (not used for training) |
| `ChatGPT-User` | OpenAI | Fetches URLs on behalf of a live ChatGPT user prompt |
| `ClaudeBot` | Anthropic | Powers Claude web search, citations & URL analysis |
| `PerplexityBot` | Perplexity AI | Powers Perplexity cited search answers (high referral traffic) |

### Tier 2: Broader AI Ecosystem (RECOMMEND: ALLOW)
| Crawler | Operator | Purpose |
| :--- | :--- | :--- |
| `Google-Extended` | Google | Controls Gemini / AIO training usage (does **not** affect standard Google Search ranking) |
| `GoogleOther` | Google | Research, one-off crawls & experimental AI data collection |
| `Applebot-Extended` | Apple | Apple Intelligence / Siri AI improvements (separate from standard `Applebot`) |
| `Amazonbot` | Amazon | Alexa answers & Amazon AI features |
| `FacebookBot` | Meta | Meta AI assistant across Facebook, Instagram, WhatsApp |

### Tier 3: Training-Only Crawlers (ALLOW or BLOCK by Policy)
Blocking these does not harm live AI search visibility, though allowing them expands foundation-model representation.

| Crawler | Operator | Purpose |
| :--- | :--- | :--- |
| `CCBot` | Common Crawl | Open web crawl dataset used to train many foundation models |
| `anthropic-ai` | Anthropic | Legacy/bulk training crawler (distinct from `ClaudeBot`) |
| `Bytespider` | ByteDance | AI model training & TikTok/Doubao ecosystem |
| `cohere-ai` | Cohere | Enterprise LLM training |

---

## 2. Crawler Audit Checklist

1. Run `python ./scripts/fetch_page.py <url> robots`.
2. Inspect `User-agent: *` and bot-specific `Allow` / `Disallow` rules.
3. **Detect Cloudflare Managed `robots.txt`:** Look for Cloudflare-injected comment headers or prepended `Disallow: /` rules for AI bots (Cloudflare AI Crawl Control can silently prepend blocks before the origin's `robots.txt`). Flag this explicitly if detected.
4. Check sample pages for `<meta name="robots" content="noindex|nofollow|noarchive|nosnippet">` and HTTP `X-Robots-Tag` headers.
5. Check whether `/llms.txt` and `/.well-known/ai-plugin.json` exist.
6. Provide a ready-to-paste `robots.txt` block allowing Tier 1 + Tier 2 crawlers and referencing `Sitemap: https://<domain>/sitemap.xml`.

---

## 3. `llms.txt` Specification & Scoring

`llms.txt` is an emerging Markdown standard served at `https://<domain>/llms.txt` (with optional comprehensive sibling `/llms-full.txt`) that gives LLMs a clean, curated index of a site's most authoritative pages.

### Required Format Structure
```markdown
# Brand / Site Name
> Concise 1–2 sentence summary of what the organization/product does and who it serves.

## Core Documentation / Products
- [Page Title](https://example.com/path): 10–30 word factual description of what this page covers.

## Key Facts
- Founded / Location / Pricing model / Primary category

## Contact
- Website: https://example.com
- Email: contact@example.com
```

### Validation & Scoring
Run `python ./scripts/llmstxt_generator.py <url> validate` (or `generate` if absent):
- **Completeness (40%):** H1 title, blockquote summary, H2 sections, key business pages included
- **Accuracy (35%):** Absolute HTTPS URLs, live HTTP 200 status, accurate descriptions
- **Usefulness (25%):** Informative 10–30 word descriptions, logical grouping, contact/key facts present
