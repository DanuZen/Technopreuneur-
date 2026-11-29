import json
from pathlib import Path

from app.contract.public_dimensions import language_clarity, to_public_dimensions
from app.ingestion.dispatcher import extract
from app.jobs.normalizer import normalize_many
from app.jobs.schema import JobRecord
from app.matching.keywords import extract_skills
from app.pipeline import analyze_document
from scripts.benchmark_golden import run_benchmark
from tests.datasets.cv_builder import render_cv_file

DATASETS_DIR = Path(__file__).parent / "datasets"


def test_cv_corpus_40_extracts_and_scores_across_layouts(tmp_path):
    cvs = json.loads((DATASETS_DIR / "cv_corpus_40.json").read_text(encoding="utf-8"))
    assert 30 <= len(cvs) <= 50
    languages = {c["language"] for c in cvs}
    layouts = {c["layout"] for c in cvs}
    assert languages == {"id", "en"}
    assert len(layouts) == 5

    for cv in cvs:
        rendered = render_cv_file(cv, tmp_path)
        doc = extract(rendered)
        assert not doc.is_scanned, f"{cv['id']} salah terdeteksi scan"
        out = analyze_document(doc)
        assert 0 <= out.ats.overall_score <= 100
        dims = [{"name": d.name.value, "score": d.score} for d in out.ats.dimensions]
        pub = to_public_dimensions(dims, out.sanitized_text)
        assert len(pub) == 5


def test_jobs_corpus_120_meets_volume_and_normalizes():
    jobs = json.loads((DATASETS_DIR / "jobs_corpus_120.json").read_text(encoding="utf-8"))
    assert len(jobs) >= 100

    for j in jobs:
        rec = JobRecord(
            source=j["source"],
            external_id=j["external_id"],
            title=j["title"],
            company=j["company"],
            location=j["location"],
            remote=j["remote"],
            description=j["description"],
            posted_at=j["posted_at"],
        )
        assert rec.external_id == j["external_id"]

    jooble_payload = {
        "jobs": [
            {
                "id": j["external_id"],
                "title": j["title"],
                "location": j["location"],
                "snippet": j["description"],
                "company": j["company"],
                "link": f"https://jooble.org/desc/{j['external_id']}",
                "updated": j["posted_at"],
                "remote": j["remote"],
            }
            for j in jobs
            if j["source"] == "jooble"
        ]
    }
    normalized = normalize_many(jooble_payload)
    assert len(normalized) >= 50


def test_golden_dataset_20_calibration_benchmarks():
    report = run_benchmark()
    assert report["total_golden_cvs"] == 20
    assert report["avg_skill_recall"] >= 0.90
    assert report["score_in_range_count"] >= 18
    assert report["ranking_accuracy_count"] == 20
    assert report["monotonic_tier_order"] is True


def test_english_action_verbs_supported_in_language_clarity():
    english_cv = (
        "Experience\n"
        "• Built 4 scalable backend services with FastAPI\n"
        "• Reduced API latency by 35%\n"
        "• Automated deployment pipelines on AWS"
    )
    assert language_clarity(english_cv) == 100
