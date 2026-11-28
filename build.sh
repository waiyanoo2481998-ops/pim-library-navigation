#!/usr/bin/env bash
set -euo pipefail
rm -rf dist
mkdir -p dist
python3 - <<'PY'
from pathlib import Path
import shutil
src = Path('.')
out = Path('dist')
for item in src.iterdir():
    if item.name in {'.git', 'dist'}:
        continue
    target = out / item.name
    if item.is_dir():
        shutil.copytree(item, target)
    else:
        shutil.copy2(item, target)
PY
