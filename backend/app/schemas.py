"""Request models. Validation lives here so the API rejects bad input with a
clear message before anything touches the database."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

_CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def _clean(value: str) -> str:
    return _CTRL.sub("", value).strip()


Currency = Literal["AUD", "USD", "GBP"]
Strategy = Literal["collaborative", "data_driven", "assertive", "flexible"]
Status = Literal["wishlist", "applied", "interviewing", "offer", "rejected"]


class ResumeInput(BaseModel):
    target_role: Annotated[str, Field(min_length=2, max_length=80)]
    key_skills: Annotated[str, Field(min_length=2, max_length=1200)]
    experience: Annotated[str, Field(min_length=20, max_length=4000)]
    years_experience: Annotated[int, Field(ge=0, le=40)] = 0
    job_description: Annotated[str, Field(max_length=8000)] | None = None

    @field_validator("target_role", "key_skills", "experience", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v

    @field_validator("job_description", mode="before")
    @classmethod
    def _strip_optional(cls, v):
        if isinstance(v, str):
            v = _clean(v)
            return v or None
        return v


class SalaryInput(BaseModel):
    current_offer: Annotated[float, Field(ge=0, le=5_000_000)] | None = None
    target_salary: Annotated[float, Field(gt=0, le=5_000_000)]
    location: Annotated[str, Field(min_length=2, max_length=80)]
    currency: Currency = "AUD"
    strategy: Strategy = "collaborative"

    @field_validator("location", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v


class PlanCreate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=80)] = "My career plan"


class EstimateRequest(BaseModel):
    role: Annotated[str, Field(min_length=2, max_length=80)]
    location: Annotated[str, Field(min_length=2, max_length=80)]
    experience_years: Annotated[int, Field(ge=0, le=40)] = 0
    currency: Currency = "AUD"
    current_offer: Annotated[float, Field(ge=0, le=5_000_000)] | None = None
    target_salary: Annotated[float, Field(gt=0, le=5_000_000)] | None = None
    strategy: Strategy = "collaborative"


class ReadinessRequest(BaseModel):
    target_role: Annotated[str, Field(min_length=2, max_length=80)]
    key_skills: Annotated[str, Field(max_length=1200)] = ""
    experience: Annotated[str, Field(max_length=4000)] = ""
    job_description: Annotated[str, Field(max_length=8000)] | None = None


WorkMode = Literal["onsite", "hybrid", "remote"]
Currency3 = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
DateStr = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]

_TAG = re.compile(r"^[\w][\w .+#&/-]{0,29}$")


class _ApplicationFields(BaseModel):
    """Shared validation for create and update."""

    job_url: Annotated[str, Field(max_length=500)] | None = None
    location: Annotated[str, Field(max_length=120)] | None = None
    notes: Annotated[str, Field(max_length=4000)] | None = None
    applied_on: DateStr | None = None
    job_description: Annotated[str, Field(max_length=20000)] | None = None
    work_mode: WorkMode | None = None
    source: Annotated[str, Field(max_length=60)] | None = None
    salary_min: Annotated[int, Field(ge=0, le=5_000_000)] | None = None
    salary_max: Annotated[int, Field(ge=0, le=5_000_000)] | None = None
    currency: Currency3 | None = None
    deadline: DateStr | None = None
    priority: Annotated[int, Field(ge=0, le=3)] | None = None
    tags: Annotated[list[str], Field(max_length=12)] | None = None
    resume_id: Annotated[str, Field(max_length=40)] | None = None
    cover_letter_id: Annotated[str, Field(max_length=40)] | None = None

    @field_validator("job_url")
    @classmethod
    def _url(cls, v):
        if v and not re.match(r"^https?://", v):
            raise ValueError("Job link must start with http:// or https://")
        return v

    @field_validator("location", "notes", "job_description", "source", mode="before")
    @classmethod
    def _strip_text(cls, v):
        return _clean(v) if isinstance(v, str) else v

    @field_validator("tags")
    @classmethod
    def _tags(cls, v):
        if v is None:
            return v
        out: list[str] = []
        for raw in v:
            tag = _clean(str(raw)).lower()
            if not tag:
                continue
            if not _TAG.match(tag):
                raise ValueError(f"Tags can use letters, numbers and - . + # & / (max 30): {tag[:30]!r}")
            if tag not in out:
                out.append(tag)
        return out

    def _check_salary(self):
        if self.salary_min is not None and self.salary_max is not None and self.salary_min > self.salary_max:
            raise ValueError("The salary minimum is higher than the maximum.")
        return self


class ApplicationCreate(_ApplicationFields):
    company: Annotated[str, Field(min_length=1, max_length=120)]
    role: Annotated[str, Field(min_length=1, max_length=120)]
    status: Status = "wishlist"

    @field_validator("company", "role", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v

    @model_validator(mode="after")
    def _salary(self):
        return self._check_salary()


class ApplicationUpdate(_ApplicationFields):
    company: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    role: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    status: Status | None = None

    @field_validator("company", "role", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v

    @model_validator(mode="after")
    def _salary(self):
        return self._check_salary()


EventKind = Literal["note", "interview"]


class EventCreate(BaseModel):
    """What a person can log by hand. Status, created and task events are written by the API."""

    kind: EventKind
    title: Annotated[str, Field(min_length=1, max_length=200)]
    body: Annotated[str, Field(max_length=4000)] | None = None
    occurs_at: Annotated[str, Field(max_length=40)] | None = None
    meta: dict | None = None

    @field_validator("title", "body", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v

    @field_validator("occurs_at")
    @classmethod
    def _iso(cls, v):
        if v is None:
            return v
        try:
            datetime.fromisoformat(v.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError("Use an ISO date and time, e.g. 2026-12-18T14:30:00Z") from exc
        return v

    @field_validator("meta")
    @classmethod
    def _meta(cls, v):
        if v is not None and len(str(v)) > 2000:
            raise ValueError("Too much detail attached to this entry.")
        return v


class EventUpdate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    body: Annotated[str, Field(max_length=4000)] | None = None
    occurs_at: Annotated[str, Field(max_length=40)] | None = None
    meta: dict | None = None

    _iso = field_validator("occurs_at")(EventCreate._iso.__func__)
    _metav = field_validator("meta")(EventCreate._meta.__func__)


class TaskCreate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=200)]
    due_on: DateStr | None = None
    application_id: Annotated[str, Field(max_length=40)] | None = None

    @field_validator("title", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v


class TaskUpdate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    due_on: DateStr | None = None
    done: bool | None = None


class ViewCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=60)]
    query: Annotated[str, Field(max_length=1000)]

    @field_validator("name", mode="before")
    @classmethod
    def _strip(cls, v):
        return _clean(v) if isinstance(v, str) else v


class DeleteAccountRequest(BaseModel):
    confirm: Literal["DELETE MY ACCOUNT"]


# ── Interview lab (phase 5) ─────────────────────────────────────────────────

CompetencyId = Literal[
    "motivation", "teamwork", "leadership", "conflict", "failure", "problem-solving",
    "initiative", "communication", "prioritisation", "adaptability", "customer",
]


def _clean_multiline(v):
    return _clean(v) if isinstance(v, str) else v


class StoryCreate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=120)]
    situation: Annotated[str, Field(max_length=2000)] = ""
    task: Annotated[str, Field(max_length=2000)] = ""
    action: Annotated[str, Field(max_length=4000)] = ""
    result: Annotated[str, Field(max_length=2000)] = ""
    competencies: Annotated[list[CompetencyId], Field(max_length=6)] = []
    application_id: Annotated[str, Field(max_length=40)] | None = None

    _strip = field_validator("title", "situation", "task", "action", "result", mode="before")(_clean_multiline)

    @field_validator("competencies")
    @classmethod
    def _dedupe(cls, v):
        return list(dict.fromkeys(v))


class StoryUpdate(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    situation: Annotated[str, Field(max_length=2000)] | None = None
    task: Annotated[str, Field(max_length=2000)] | None = None
    action: Annotated[str, Field(max_length=4000)] | None = None
    result: Annotated[str, Field(max_length=2000)] | None = None
    competencies: Annotated[list[CompetencyId], Field(max_length=6)] | None = None
    application_id: Annotated[str, Field(max_length=40)] | None = None

    _strip = field_validator("title", "situation", "task", "action", "result", mode="before")(_clean_multiline)

    @field_validator("competencies")
    @classmethod
    def _dedupe(cls, v):
        return list(dict.fromkeys(v)) if v is not None else v


class AttemptCreate(BaseModel):
    question_id: Annotated[str, Field(min_length=1, max_length=60)]
    question_text: Annotated[str, Field(min_length=1, max_length=400)]
    competency: CompetencyId | None = None
    mode: Literal["typed", "spoken"]
    answer_text: Annotated[str, Field(max_length=8000)] = ""
    duration_seconds: Annotated[int, Field(ge=0, le=1800)] | None = None
    score: Annotated[int, Field(ge=0, le=100)]
    metrics: dict = {}
    application_id: Annotated[str, Field(max_length=40)] | None = None
    story_id: Annotated[str, Field(max_length=40)] | None = None

    _strip = field_validator("answer_text", "question_text", mode="before")(_clean_multiline)

    @field_validator("metrics")
    @classmethod
    def _small(cls, v):
        import json

        if len(json.dumps(v)) > 4000:
            raise ValueError("Metrics are too large.")
        return v


# ── Network and offers (phase 6) ────────────────────────────────────────────

Relationship = Literal["recruiter", "hiring_manager", "referral", "alumni", "peer", "mentor", "other"]
TouchKind = Literal["message", "email", "call", "meeting", "coffee", "referral_ask", "note"]
LinkRole = Literal["referrer", "recruiter", "hiring_manager", "interviewer", "other"]
OfferStatus = Literal["pending", "negotiating", "accepted", "declined"]
RatingKey = Literal["growth", "team", "mission", "flexibility", "stability", "commute"]

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _optional_text(v):
    if isinstance(v, str):
        v = _clean(v)
        return v or None
    return v


class _ContactFields(BaseModel):
    company: Annotated[str, Field(max_length=120)] | None = None
    title: Annotated[str, Field(max_length=120)] | None = None
    email: Annotated[str, Field(max_length=200)] | None = None
    phone: Annotated[str, Field(max_length=40)] | None = None
    linkedin_url: Annotated[str, Field(max_length=300)] | None = None
    how_met: Annotated[str, Field(max_length=200)] | None = None
    cadence_days: Annotated[int, Field(ge=1, le=365)] | None = None
    follow_up_on: DateStr | None = None
    notes: Annotated[str, Field(max_length=4000)] | None = None
    tags: Annotated[list[str], Field(max_length=12)] | None = None

    _strip = field_validator("company", "title", "email", "phone", "linkedin_url", "how_met", "notes", mode="before")(
        _optional_text
    )

    @field_validator("email")
    @classmethod
    def _email(cls, v):
        if v and not _EMAIL.match(v):
            raise ValueError("That email address doesn't look right.")
        return v

    @field_validator("linkedin_url")
    @classmethod
    def _url(cls, v):
        if v and not re.match(r"^https?://", v):
            raise ValueError("Profile link must start with http:// or https://")
        return v

    @field_validator("tags")
    @classmethod
    def _tags(cls, v):
        return _ApplicationFields._tags(v)


class ContactCreate(_ContactFields):
    name: Annotated[str, Field(min_length=1, max_length=120)]
    relationship: Relationship = "other"

    _name = field_validator("name", mode="before")(_clean_multiline)


class ContactUpdate(_ContactFields):
    name: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    relationship: Relationship | None = None
    archived: bool | None = None

    _name = field_validator("name", mode="before")(_clean_multiline)


class TouchCreate(BaseModel):
    kind: TouchKind = "message"
    direction: Literal["out", "in"] | None = None
    summary: Annotated[str, Field(max_length=2000)] = ""
    occurs_on: DateStr | None = None
    application_id: Annotated[str, Field(max_length=40)] | None = None
    #: When set, also schedules the next follow-up (otherwise the cadence decides).
    follow_up_on: DateStr | None = None

    _strip = field_validator("summary", mode="before")(_clean_multiline)

    @model_validator(mode="after")
    def _note_has_no_direction(self):
        if self.kind == "note":
            self.direction = None
        elif self.direction is None:
            self.direction = "out"
        return self


class LinkCreate(BaseModel):
    contact_id: Annotated[str, Field(min_length=1, max_length=40)]
    role: LinkRole = "other"


Money = Annotated[int, Field(ge=0, le=5_000_000)]


class _OfferFields(BaseModel):
    currency: Currency3 | None = None
    base_salary: Money | None = None
    bonus: Money | None = None
    equity_total: Annotated[int, Field(ge=0, le=50_000_000)] | None = None
    vesting_years: Annotated[int, Field(ge=1, le=10)] | None = None
    sign_on: Money | None = None
    relocation: Money | None = None
    benefits_value: Money | None = None
    pto_days: Annotated[int, Field(ge=0, le=120)] | None = None
    work_mode: WorkMode | None = None
    start_on: DateStr | None = None
    decide_by: DateStr | None = None
    status: OfferStatus | None = None
    ratings: dict[RatingKey, Annotated[int, Field(ge=1, le=5)]] | None = None
    notes: Annotated[str, Field(max_length=4000)] | None = None

    _strip = field_validator("notes", mode="before")(_optional_text)


class OfferCreate(_OfferFields):
    #: Company and role default to the linked job's when it is given.
    company: Annotated[str, Field(max_length=120)] | None = None
    role: Annotated[str, Field(max_length=120)] | None = None
    application_id: Annotated[str, Field(max_length=40)] | None = None

    _names = field_validator("company", "role", mode="before")(_optional_text)

    @model_validator(mode="after")
    def _named(self):
        if not self.application_id and not (self.company and self.role):
            raise ValueError("Give the company and role, or pick the job this offer is for.")
        return self


class OfferUpdate(_OfferFields):
    company: Annotated[str, Field(min_length=1, max_length=120)] | None = None
    role: Annotated[str, Field(min_length=1, max_length=120)] | None = None

    _names = field_validator("company", "role", mode="before")(_clean_multiline)


# ── Phase 7: onboarding, public profile, reminders, referrals, cohorts ─────────

SearchStage = Literal["exploring", "applying", "interviewing", "deciding"]
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$")
RESERVED_SLUGS = frozenset(
    {"admin", "api", "app", "dashboard", "login", "signup", "sparr", "settings", "help", "support", "www", "tools", "pricing"}
)


class OnboardingInput(BaseModel):
    full_name: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    search_stage: SearchStage | None = None
    target_role: Annotated[str, Field(max_length=80)] | None = None

    _strip = field_validator("full_name", "target_role", mode="before")(_optional_text)


class ProfileLink(BaseModel):
    label: Annotated[str, Field(min_length=1, max_length=40)]
    url: Annotated[str, Field(min_length=8, max_length=300)]

    _strip = field_validator("label", "url", mode="before")(_clean_multiline)

    @field_validator("url")
    @classmethod
    def _https(cls, v):
        if not v.lower().startswith(("https://", "http://")) or " " in v:
            raise ValueError("Links must start with https://")
        return v


class PublicProfileInput(BaseModel):
    slug: str
    display_name: Annotated[str, Field(min_length=1, max_length=80)]
    headline: Annotated[str, Field(max_length=120)] | None = None
    about: Annotated[str, Field(max_length=1200)] | None = None
    location: Annotated[str, Field(max_length=80)] | None = None
    skills: Annotated[list[Annotated[str, Field(min_length=1, max_length=40)]], Field(max_length=20)] = []
    links: Annotated[list[ProfileLink], Field(max_length=6)] = []
    resume_id: Annotated[str, Field(max_length=40)] | None = None
    is_public: bool = False
    indexable: bool = False

    _strip = field_validator("display_name", "headline", "about", "location", "resume_id", mode="before")(
        _optional_text
    )

    @field_validator("slug", mode="before")
    @classmethod
    def _slug(cls, v):
        v = _clean(v).lower() if isinstance(v, str) else v
        if not isinstance(v, str) or not SLUG_RE.match(v):
            raise ValueError("Use 3 to 40 lowercase letters, numbers or hyphens, starting and ending with a letter or number.")
        if v in RESERVED_SLUGS:
            raise ValueError("That address is reserved. Try another.")
        return v

    @field_validator("skills", mode="before")
    @classmethod
    def _skills(cls, v):
        if not isinstance(v, list):
            return v
        seen: list[str] = []
        for item in v:
            item = _clean(item) if isinstance(item, str) else item
            if isinstance(item, str) and item and item.lower() not in (s.lower() for s in seen):
                seen.append(item)
        return seen


class ReminderPrefsInput(BaseModel):
    daily_digest: bool = False
    lead_days: Annotated[int, Field(ge=1, le=7)] = 2
    include_followups: bool = True


class ReferralClaim(BaseModel):
    code: Annotated[str, Field(min_length=6, max_length=12, pattern=r"^[A-Za-z0-9]+$")]

    @field_validator("code", mode="before")
    @classmethod
    def _upper(cls, v):
        return _clean(v).upper() if isinstance(v, str) else v


class CohortCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=80)]
    school: Annotated[str, Field(max_length=120)] | None = None

    _strip = field_validator("name", "school", mode="before")(_optional_text)


class CohortJoin(BaseModel):
    code: Annotated[str, Field(min_length=6, max_length=12, pattern=r"^[A-Za-z0-9]+$")]

    @field_validator("code", mode="before")
    @classmethod
    def _upper(cls, v):
        return _clean(v).upper() if isinstance(v, str) else v


class CohortRename(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    school: Annotated[str, Field(max_length=120)] | None = None

    _strip = field_validator("name", "school", mode="before")(_optional_text)


class ShareToggle(BaseModel):
    share_progress: bool
