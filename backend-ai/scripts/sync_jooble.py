"""Skrip sinkronisasi berkala Jooble Publisher API -> Backend API."""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import app.config as config  # noqa: E402
from app.jobs.jooble_client import DEFAULT_INDONESIA_QUERIES, JoobleClientError  # noqa: E402
from app.jobs.sync import JobSyncError, sync_jooble_once  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Sinkronisasi lowongan Jooble ke Backend API")
    parser.add_argument(
        "--keywords",
        nargs="+",
        default=list(DEFAULT_INDONESIA_QUERIES),
        help="Daftar kata kunci pencarian lowongan",
    )
    parser.add_argument("--location", default="Indonesia", help="Lokasi target pencarian")
    parser.add_argument("--max-pages", type=int, default=1, help="Jumlah halaman per query")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Tarik dan normalisasi saja tanpa mengirim ke BACKEND_API_URL",
    )
    parser.add_argument(
        "--loop",
        action="store_true",
        help="Jalankan berulang sesuai interval JOOBLE_SYNC_INTERVAL_MINUTES",
    )
    parser.add_argument(
        "--interval-minutes",
        type=int,
        default=config.JOOBLE_SYNC_INTERVAL_MINUTES,
        help="Interval sinkronisasi dalam menit saat mode --loop",
    )
    args = parser.parse_args()

    while True:
        try:
            summary = sync_jooble_once(
                queries=args.keywords,
                location=args.location,
                max_pages=args.max_pages,
                push_to_backend=not args.dry_run,
            )
            brief = {k: v for k, v in summary.items() if k != "jobs"}
            print(json.dumps(brief, ensure_ascii=False))
        except (JoobleClientError, JobSyncError) as exc:
            print(f"[sync_jooble] ERROR: {exc}", file=sys.stderr)
            if not args.loop:
                return 1

        if not args.loop:
            return 0
        time.sleep(max(1, args.interval_minutes) * 60)


if __name__ == "__main__":
    raise SystemExit(main())
