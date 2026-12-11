# GEO-SEO Skill for Antigravity & Codex

基于 [zubair-trabzada/geo-seo-claude](https://github.com/zubair-trabzada/geo-seo-claude)（MIT License）重构适配的 **Antigravity / OpenAI Codex 通用 Skill**。遵循 `.agents/skills/<name>/SKILL.md` 开放标准与渐进式披露（Progressive Disclosure）架构，无需修改即可同时被 Antigravity 与 Codex 自动识别加载。

---

## 目录结构

```text
GEO-SEO/
├── AGENTS.md                                  # Codex & Antigravity 全局工作区指令
├── requirements.txt                           # Python 依赖清单
├── setup.ps1 / setup.sh                       # Windows / macOS / Linux 一键环境初始化
└── .agents/skills/geo-seo/                    # 核心 Skill 目录（双端自动发现）
    ├── SKILL.md                               # 主技能入口（指令路由、3阶段编排、校验清单）
    ├── references/                            # 按需加载的深度参考手册（节省上下文）
    │   ├── scoring-rubrics.md                 # 0-100 加权评分公式、E-E-A-T、技术/Schema/5大平台细则
    │   ├── crawlers-and-llmstxt.md            # 14种AI爬虫分级、Cloudflare拦截检测、llms.txt规范
    │   └── agency-crm-and-reports.md          # 商业报告、跨平台PDF管线、CRM/提案/月度对比
    ├── scripts/                               # 确定性 Python 工具与本地 CRM Web 服务
    │   ├── fetch_page.py                      # 原始 HTML / <head> / JSON-LD / SSR / 安全头抓取
    │   ├── citability_scorer.py               # 段落级 AI 可引用度确定性打分器（134-167词模型）
    │   ├── brand_scanner.py                   # 品牌声量扫描（含 Wikipedia API 核验）
    │   ├── llmstxt_generator.py               # llms.txt 校验与自动生成
    │   ├── crm_dashboard.py                   # 终端富文本 CRM 看板
    │   └── webapp/                            # Flask + HTMX 本地 Web CRM (http://localhost:5050)
    └── resources/
        ├── schema/                            # 6 套 GEO 优化 JSON-LD 标准模板
        ├── templates/                         # Pandoc HTML + CSS PDF 报告模板
        └── white-label/                       # 代理商白标品牌与配色配置
```

---

## 快速安装

### 1. 项目级使用（推荐）
直接在当前目录运行对应平台脚本创建隔离 `.venv`：
- **Windows (PowerShell)**:
  ```powershell
  .\setup.ps1
  ```
- **macOS / Linux**:
  ```bash
  chmod +x setup.sh && ./setup.sh
  ```

### 2. 全局安装（跨项目复用）

克隆仓库后运行一键安装脚本，即可安装至 **Antigravity**（`~/.gemini/config/skills/geo-seo/`）或 **OpenAI Codex**（`~/.codex/skills/geo-seo/`）：

- **Windows (PowerShell)**：
  ```powershell
  # 安装到 Antigravity（加 -InstallVenv 可同时创建独立 Python 环境）
  .\install.ps1 -Target antigravity

  # 同时安装到 Antigravity 和 Codex
  .\install.ps1 -Target both -InstallVenv
  ```
- **macOS / Linux**：
  ```bash
  chmod +x install.sh
  ./install.sh antigravity        # 或 ./install.sh both --with-venv
  ```

或者通过 Skills CLI 直接安装：
```bash
npx skills add kevinqianx6/geo-seo-skill --skill geo-seo
```

*(可选)* 如需生成 PDF 客户端报告，请额外安装 `pandoc`（`winget install JohnMacFarlane.Pandoc` 或 `brew install pandoc`）并确保本地已安装 Chrome 或 Edge 浏览器。

---

## 支持的功能与指令

在 Antigravity 或 Codex 对话中直接输入 `/geo ...` 或自然语言需求即可触发：

- **综合与快速审计**：`/geo audit <url>`（5 维度并行深度审计）、`/geo quick <url>`（60 秒快照）
- **AI 可引用度与可见性**：`/geo citability <url>`、`/geo crawlers <url>`、`/geo llmstxt <url>`、`/geo brands <url>`、`/geo platforms <url>`
- **技术与内容诊断**：`/geo schema <url>`、`/geo technical <url>`、`/geo content <url>`
- **报告交付与代理商 CRM**：`/geo report <url>`、`/geo report-pdf <url>`、`/geo prospect <cmd>`、`/geo proposal <domain>`、`/geo compare <domain>`
