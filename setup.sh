#!/usr/bin/env bash
set -euo pipefail

echo "Creating Python virtual environment at ./.venv ..."
python3 -m venv .venv

echo "Installing dependencies from requirements.txt ..."
./.venv/bin/python3 -m pip install --upgrade pip
./.venv/bin/python3 -m pip install -r requirements.txt

echo ""
echo "Setup complete!"
echo "Optional (for JS-rendered browser screenshots): ./.venv/bin/python3 -m playwright install chromium"
echo "Skill path (auto-discovered by Antigravity & Codex): ./.agents/skills/geo-seo/SKILL.md"
