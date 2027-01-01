#!/bin/sh
set -eu
python -m pipelines.ingest --refresh
python -m pipelines.build
python -m pipelines.load
