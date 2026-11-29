"""Benchmarking & kalibrasi akurasi AI menggunakan Golden Dataset (20 CV)."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.contract.public_dimensions import to_public_dimensions  # noqa: E402
from app.ingestion.dispatcher import extract  # noqa: E402
from app.matching.keywords import extract_skills  # noqa: E402
from app.matching.scorer import match_cv_to_job  # noqa: E402
from app.pipeline import analyze_document  # noqa: E402
from tests.datasets.cv_builder import render_cv_file  # noqa: E402

DATASETS_DIR = ROOT / "tests" / "datasets"


def run_benchmark() -> dict[str, Any]:
    cvs = {c["id"]: c for c in json.loads((DATASETS_DIR / "cv_corpus_40.json").read_text(encoding="utf-8"))}
    jobs = {j["id"]: j for j in json.loads((DATASETS_DIR / "jobs_corpus_120.json").read_text(encoding="utf-8"))}
    golden = json.loads((DATASETS_DIR / "golden_dataset_20.json").read_text(encoding="utf-8"))

    results: list[dict[str, Any]] = []
    recalls: list[float] = []
    ats_scores_by_tier: dict[str, list[int]] = {"high": [], "medium": [], "low": []}
    score_in_range_hits = 0
    ranking_hits = 0

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for item in golden:
            cv = cvs[item["cv_id"]]
            file_path = render_cv_file(cv, tmp_dir)
            doc = extract(file_path)
            analysis = analyze_document(doc)
            ats = analysis.ats

            detected_skills = extract_skills(analysis.sanitized_text)
            expected_skills = set(item["expected_skills"])
            matched_expected = detected_skills & expected_skills
            recall = len(matched_expected) / len(expected_skills) if expected_skills else 1.0
            recalls.append(recall)

            dims = [{"name": d.name.value, "score": d.score} for d in ats.dimensions]
            pub_dims = to_public_dimensions(dims, analysis.sanitized_text)

            best_scores = []
            for jid in item["expected_best_job_ids"]:
                job = jobs[jid]
                m = match_cv_to_job(
                    analysis.sanitized_text,
                    f"{job['title']} {job['description']}",
                    explicit_skills=job["required_skills"],
                )
                best_scores.append(m.score)

            worst_scores = []
            for jid in item["expected_irrelevant_job_ids"]:
                job = jobs[jid]
                m = match_cv_to_job(
                    analysis.sanitized_text,
                    f"{job['title']} {job['description']}",
                    explicit_skills=job["required_skills"],
                )
                worst_scores.append(m.score)

            in_range = item["expected_score_min"] <= ats.overall_score <= item["expected_score_max"]
            if in_range:
                score_in_range_hits += 1

            rank_ok = max(best_scores) > max(worst_scores)
            if rank_ok:
                ranking_hits += 1

            ats_scores_by_tier[item["expected_tier"]].append(ats.overall_score)
            results.append(
                {
                    "cv_id": item["cv_id"],
                    "layout": cv["layout"],
                    "tier": item["expected_tier"],
                    "overall_score": ats.overall_score,
                    "in_range": in_range,
                    "skill_recall": round(recall, 3),
                    "missing_expected_skills": sorted(expected_skills - detected_skills),
                    "best_match_max": max(best_scores),
                    "worst_match_max": max(worst_scores),
                    "rank_ok": rank_ok,
                    "public_dimensions": {d["key"]: d["score"] for d in pub_dims},
                }
            )

    tier_avgs = {
        tier: (round(sum(vals) / len(vals), 2) if vals else 0.0)
        for tier, vals in ats_scores_by_tier.items()
    }
    return {
        "total_golden_cvs": len(golden),
        "avg_skill_recall": round(sum(recalls) / len(recalls), 4) if recalls else 0.0,
        "score_in_range_count": score_in_range_hits,
        "ranking_accuracy_count": ranking_hits,
        "tier_avg_ats_scores": tier_avgs,
        "monotonic_tier_order": tier_avgs["high"] > tier_avgs["medium"] > tier_avgs["low"],
        "details": results,
    }


def main() -> int:
    report = run_benchmark()
    summary = {k: v for k, v in report.items() if k != "details"}
    print("=== GOLDEN DATASET BENCHMARK SUMMARY ===")
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    for row in report["details"]:
        if not row["in_range"] or not row["rank_ok"] or row["skill_recall"] < 1.0:
            print("NOTE:", json.dumps(row, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
