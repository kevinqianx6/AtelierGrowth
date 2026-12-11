# GEO-SEO Workspace Instructions (Antigravity & Codex)

This workspace packages the **GEO-SEO (Generative Engine Optimization + SEO)** skill bundle adapted for **Antigravity** and **OpenAI Codex**.

## Skill Location
- Primary skill definition: `.agents/skills/geo-seo/SKILL.md`
- Detailed rubrics & references: `.agents/skills/geo-seo/references/`
- Python utilities & CRM web app: `.agents/skills/geo-seo/scripts/`
- Schema, PDF & white-label templates: `.agents/skills/geo-seo/resources/`

## Execution Rules
1. Whenever a user invokes `/geo <command>` or asks to audit, analyze, or optimize a website for AI search (ChatGPT, Claude, Perplexity, Google AI Overviews, Gemini, Bing Copilot), load and follow `.agents/skills/geo-seo/SKILL.md`.
2. Always use `.agents/skills/geo-seo/scripts/fetch_page.py` to inspect raw HTML, `<head>` tags, JSON-LD, HTTP security headers, `robots.txt`, and `llms.txt` instead of relying solely on markdown-converted fetches.
3. Use `.venv` Python if present (`.venv/Scripts/python.exe` on Windows; `.venv/bin/python3` on macOS/Linux).
4. Never fabricate scores, crawler rules, or brand mentions—cite exact outputs from scripts, HTTP checks, or search results.
