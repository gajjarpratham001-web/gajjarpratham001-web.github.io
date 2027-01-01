"""Stage and verify a complete refresh. Does not push or publish."""

import json
import subprocess
import sys
import time
from datetime import UTC, datetime


def run():
    for cmd in [
        ["fetch.py", *sys.argv[1:]],
        ["etl.py"],
        ["forecast.py"],
        ["analytics.py"],
        ["reports.py"],
        ["-m", "pytest", "-q"],
    ]:
        start = time.monotonic()
        result = subprocess.run([sys.executable, *cmd], check=False)
        print(
            json.dumps(
                {
                    "step": cmd,
                    "exit": result.returncode,
                    "elapsed_seconds": round(time.monotonic() - start, 2),
                    "finished": datetime.now(UTC).isoformat(),
                }
            ),
            flush=True,
        )
        result.check_returncode()


if __name__ == "__main__":
    run()
