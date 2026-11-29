from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.chat.messages import DimKey, IssueCode


class ChatDimension(BaseModel):
    # Field lain dari klien (misalnya label atau reason) diabaikan, tidak dipakai
    model_config = ConfigDict(extra="ignore")

    key: DimKey
    score: Optional[int] = Field(default=None, ge=0, le=100)
    available: bool

    @model_validator(mode="after")
    def _availability_matches_score(self):
        if self.available != (self.score is not None):
            raise ValueError("available harus sama dengan (score tidak null)")
        return self


class ChatContext(BaseModel):
    model_config = ConfigDict(extra="ignore")

    issue_codes: list[IssueCode] = Field(default_factory=list, max_length=10)
    dimensions: list[ChatDimension] = Field(min_length=5, max_length=5)

    @model_validator(mode="after")
    def _unique_keys(self):
        keys = [d.key for d in self.dimensions]
        if len(set(keys)) != len(keys):
            raise ValueError("key dimensi tidak boleh ganda")
        return self


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    question: str = Field(min_length=1, max_length=500)
    context: ChatContext


class ChatResponse(BaseModel):
    answer: str
    source: Literal["rules"] = "rules"