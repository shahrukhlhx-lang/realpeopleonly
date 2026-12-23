#!/bin/sh
# Points this clone's git hooks at scripts/hooks, so every commit runs scripts/check-public.mjs
# on what is staged. Run once after cloning:  sh scripts/install-hooks.sh
set -eu
cd "$(git rev-parse --show-toplevel)"
chmod +x scripts/hooks/*
git config core.hooksPath scripts/hooks
echo "hooks installed: core.hooksPath=scripts/hooks (pre-commit runs scripts/check-public.mjs --staged)"
