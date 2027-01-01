#!/bin/sh
set -eu
(cd frontend && VITE_STATIC=true npm run build)
python scripts/export.py
