# Agency CRM, Proposals, Monthly Compare & PDF Reports

Use this reference for `/geo report`, `/geo report-pdf`, `/geo prospect`, `/geo proposal`, and `/geo compare`.

---

## 1. Client-Ready Markdown Report (`/geo report <url>`)

Translate technical findings into business impact for executives and marketing leaders (target 3,000–6,000 words). Output: `GEO-CLIENT-REPORT.md`.

Include 12 sections:
1. Executive Summary (GEO Readiness Score + top business impact)
2. Overall Score Dashboard
3. AI Platform Visibility Dashboard (AIO, ChatGPT, Perplexity, Gemini, Copilot)
4. AI Crawler Access Summary Table
5. Brand Authority & Off-Site Signals
6. Content Citability Analysis (top 5 & bottom 5 pages/blocks)
7. Technical Health & SSR Summary
8. Schema & Entity Linking Status
9. `llms.txt` Readiness
10. Prioritized Action Plan (Quick Wins / 30-Day / 90-Day Strategic) with effort & platform impact
11. Competitor Comparison (if competitors were analyzed)
12. GEO Terminology Glossary Appendix

---

## 2. Cross-Platform PDF Report (`/geo report-pdf <url>`)

Requires **Pandoc** and a **Chromium-based browser** (Google Chrome or Microsoft Edge) installed locally.

### Step 1: Ensure `GEO-AUDIT-REPORT.md` Exists
If absent in the working directory, run `/geo audit <url>` first. Ensure the top of `GEO-AUDIT-REPORT.md` includes:
- `# GEO Audit Report: <brand_name>`
- `**Domain:** <domain>`
- `## Overall GEO Score: <XX> / 100 <label>`
- `**Audit Date:** <YYYY-MM-DD>`
- `**Business Type:** <type>`
- `**CMS:** <platform>`

### Step 2: Build HTML with Pandoc
Use the bundled templates in [resources/templates/](../resources/templates/):
```bash
pandoc GEO-AUDIT-REPORT.md \
  --to html5 --standalone --embed-resources \
  --template .agents/skills/geo-seo/resources/templates/geo-report-template.html \
  --css .agents/skills/geo-seo/resources/templates/geo-report-style.css \
  --metadata title="GEO Audit Report — <brand_name>" \
  --metadata brand_name="<brand_name>" \
  --metadata domain="<domain>" \
  --metadata geo_score="<geo_score>" \
  --metadata score_label="<score_label>" \
  --metadata date="<date>" \
  --metadata business_type="<business_type>" \
  --metadata platform="<platform>" \
  -o GEO-REPORT.html
```

### Step 3: Print HTML to PDF (OS-Specific Browser Command)
- **Windows (PowerShell):**
  ```powershell
  $chrome = @("C:\Program Files\Google\Chrome\Application\chrome.exe", "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe", "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  & $chrome --headless=new --disable-gpu --no-sandbox --print-to-pdf="$PWD\GEO-REPORT.pdf" --print-to-pdf-no-header --no-pdf-header-footer --virtual-time-budget=5000 "file:///$($PWD.Path -replace '\\','/')/GEO-REPORT.html"
  ```
- **macOS:**
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-sandbox --print-to-pdf="$(pwd)/GEO-REPORT.pdf" --print-to-pdf-no-header --no-pdf-header-footer --virtual-time-budget=5000 "file://$(pwd)/GEO-REPORT.html"
  ```
- **Linux:**
  ```bash
  google-chrome --headless=new --disable-gpu --no-sandbox --print-to-pdf="$(pwd)/GEO-REPORT.pdf" --print-to-pdf-no-header --no-pdf-header-footer --virtual-time-budget=5000 "file://$(pwd)/GEO-REPORT.html"
  ```

For agency white-labeling (custom agency name, contact info, brand colors), see [resources/white-label/brand_config.py](../resources/white-label/brand_config.py) and `brand.example.json`.

---

## 3. Prospect CRM (`/geo prospect <cmd>`)

Persistent local storage at `~/.geo-prospects/`:
- `~/.geo-prospects/prospects.json` — Lead pipeline (`lead`, `qualified`, `proposal`, `won`, `lost`)
- `~/.geo-prospects/audits/<domain>-<YYYY-MM-DD>.md` — Audit snapshots
- `~/.geo-prospects/proposals/<domain>-proposal-<YYYY-MM-DD>.md` — Proposals
- `~/.geo-prospects/reports/<domain>-monthly-<YYYY-MM>.md` — Monthly delta reports

Supported subcommands:
- `new <domain>` — Create sequential record (`PRO-001`, `PRO-002`, ...)
- `list [<status>]` — Filter or list pipeline
- `show <id-or-domain>` — Full history & notes
- `audit <id-or-domain>` — Run `/geo quick`, store score & snapshot
- `note <id-or-domain> "<text>"` — Append timestamped note
- `status <id-or-domain> <new-status>` — Transition stage
- `won <id-or-domain> <monthly-value>` / `lost <id-or-domain> "<reason>"`
- `pipeline` — Render MRR & pipeline forecast (or run `python ./scripts/crm_dashboard.py` / `python ./scripts/webapp/app.py` at `http://localhost:5050`)

---

## 4. Client Proposal (`/geo proposal <domain>`)

Auto-selects service package tier based on latest GEO score:
- **0–40:** Premium Tier (€9,500/mo) — Full remediation, technical SSR/Schema overhaul, content rewrites, brand authority campaign
- **41–60:** Standard Tier (€5,000/mo) — Platform optimization, schema & `llms.txt`, high-impact page rewrites
- **61–75:** Basic Tier (€2,500/mo) — Monitoring, quick wins, monthly citability tuning

Generates a 12-section Markdown proposal in `~/.geo-prospects/proposals/` and updates prospect status to `proposal`.

---

## 5. Monthly Progress Delta (`/geo compare <domain>`)

Compares oldest baseline audit vs newest audit in `~/.geo-prospects/audits/` (or two explicit file paths):
- Calculates deltas across overall GEO score, 6 weighted categories, 5 AI platforms, and AI crawler coverage
- Uses trend indicators (`▲▲` strong gain, `▲` gain, `──` flat, `▼` drop, `▼▼` sharp drop)
- Audits quick-win completion rate, new issues discovered, and 6-month trajectory
- Saves report to `~/.geo-prospects/reports/<domain>-monthly-<YYYY-MM>.md`
