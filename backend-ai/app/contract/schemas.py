from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

EMBEDDING_DIM = 1536

Verdict = Literal["sangat_cocok", "cocok", "cukup", "kurang_cocok"]
PublicKey = Literal[
    "structure",
    "language",
    "impact",
    "skill_relevance",
    "profile_completeness",
]
AdviceSource = Literal["gemini", "rules", "unavailable"]
MatchesStatus = Literal["ready_vector", "ready_local", "unavailable"]


class PublicDimension(BaseModel):
    key: PublicKey
    label: str
    score: Optional[int] = Field(default=None, ge=0, le=100)
    available: bool
    reason: Optional[str] = None

    @model_validator(mode="after")
    def _availability_matches_score(self):
        if self.available != (self.score is not None):
            raise ValueError("available harus sama dengan (score tidak null)")
        return self


class ReasonOut(BaseModel):
    text: str
    evidence: str = Field(min_length=1)


class Stage2Result(BaseModel):
    job_id: str
    match_score: int = Field(ge=0, le=100)
    verdict: Verdict
    reasons: list[ReasonOut]
    missing_skills: list[str]
    verified: bool


class Stage2Response(BaseModel):
    results: list[Stage2Result]


class AnalyzeResponse(BaseModel):
    ats: dict
    advice: dict | None = None
    advice_status: Literal["ok", "unavailable", "quota_exhausted"]
    advice_source: AdviceSource = "unavailable"
    advice_message: str | None = None
    cv_embedding: list[float] = Field(default_factory=list)
    matches_status: MatchesStatus = "unavailable"
    sanitized_text: str
    public_dimensions: list[PublicDimension] = Field(default_factory=list)
    profile: dict | None = None
    strengths: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def _embedding_matches_status(self):
        if self.matches_status == "ready_vector":
            if len(self.cv_embedding) != EMBEDDING_DIM:
                raise ValueError(
                    f"matches_status ready_vector butuh embedding {EMBEDDING_DIM} dimensi"
                )
        elif self.cv_embedding:
            raise ValueError(
                "cv_embedding harus kosong jika matches_status bukan ready_vector"
            )
        return self