#!/usr/bin/env bash
set -euo pipefail

# Global Installer for GEO-SEO Skill (Antigravity & OpenAI Codex)
# Usage:
#   ./install.sh [antigravity|codex|both] [--with-venv]

TARGET="${1:-antigravity}"
WITH_VENV=false
if [ "${2:-}" = "--with-venv" ] || [ "${1:-}" = "--with-venv" ]; then
    WITH_VENV=true
    [ "${1:-}" = "--with-venv" ] && TARGET="antigravity"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_SRC="${SCRIPT_DIR}/.agents/skills/geo-seo"
REQ_FILE="${SCRIPT_DIR}/requirements.txt"

install_target() {
    local dest_root="$1"
    local label="$2"
    local dest_skill="${dest_root}/geo-seo"

    echo "Installing geo-seo skill to ${label} (${dest_skill}) ..."
    mkdir -p "${dest_skill}"
    cp -r "${SKILL_SRC}/"* "${dest_skill}/"
    cp "${REQ_FILE}" "${dest_skill}/requirements.txt"

    if [ "${WITH_VENV}" = true ]; then
        echo "Creating Python virtual environment in ${dest_skill}/.venv ..."
        python3 -m venv "${dest_skill}/.venv"
        "${dest_skill}/.venv/bin/python3" -m pip install --upgrade pip
        "${dest_skill}/.venv/bin/python3" -m pip install -r "${REQ_FILE}"
    fi
    echo "Installed to ${label} successfully!"
}

case "${TARGET}" in
    antigravity)
        install_target "${HOME}/.gemini/config/skills" "Antigravity"
        ;;
    codex)
        install_target "${HOME}/.codex/skills" "OpenAI Codex"
        ;;
    both)
        install_target "${HOME}/.gemini/config/skills" "Antigravity"
        install_target "${HOME}/.codex/skills" "OpenAI Codex"
        ;;
    *)
        echo "Usage: ./install.sh [antigravity|codex|both] [--with-venv]"
        exit 1
        ;;
esac

echo ""
echo "Done! Restart Antigravity / Codex or open a new session to load 'geo-seo'."
