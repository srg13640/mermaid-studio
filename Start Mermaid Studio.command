#!/bin/zsh
set -u

STUDIO_ROOT="$(cd -- "$(dirname -- "$0")" && pwd)"
APP_ROOT="$STUDIO_ROOT/Studio Files"

if [ ! -d "$APP_ROOT" ]; then
  echo "Mermaid Studio's support folder is missing:"
  echo "$APP_ROOT"
  echo ""
  read -r "?Press Return to close."
  exit 1
fi

cd -- "$APP_ROOT"
clear

echo "Mermaid Studio"
echo "=============="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not available on this Mac."
  echo "Ask Codex to repair the Mermaid Studio launcher."
  echo ""
  read -r "?Press Return to close."
  exit 1
fi

if curl -fsS "http://127.0.0.1:4319/api/status" >/dev/null 2>&1; then
  echo "Mermaid Studio is already running."
  open "http://127.0.0.1:4319/"
  exit 0
fi

if ! curl -fsS "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
  if [ -d "/Applications/Ollama.app" ]; then
    echo "Starting the local AI..."
    open -gj -a "Ollama"
    for attempt in {1..30}; do
      if curl -fsS "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1; then
        break
      fi
      sleep 1
    done
  fi
fi

echo ""
if ! npm start; then
  echo ""
  echo "Mermaid Studio could not be started."
  read -r "?Press Return to close."
  exit 1
fi

echo ""
read -r "?Mermaid Studio stopped. Press Return to close."
