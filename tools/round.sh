#!/usr/bin/env bash
# Prepares one blind round for a piece: capture ours from the running app, pair it with the bar.
# Usage: tools/round.sh <piece>   -> prints the round dir
set -euo pipefail
cd "$(dirname "$0")/.."
piece="$1"
declare -A BAR=([voorstellingen]=1 [alle-films]=2 [filter]=3 [stoelenkaart]=4 [achterin]=5 [vooraan]=6)
n=1; while [ -d "gauntlet/rounds/$piece-r$n" ]; do n=$((n+1)); done
dir="gauntlet/rounds/$piece-r$n"; mkdir -p "$dir"
node tools/capture.cjs "$piece" "$dir/ours.png" > "$dir/capture.json"
python3 tools/pair.py "gauntlet/bar/bar-${BAR[$piece]}.png" "$dir/ours.png" "$dir" > /dev/null
echo "$dir"
