"""Stateless tools: salary estimate + script, and the résumé readiness check.

These never write to the database. They back the standalone Salary Negotiator,
the live readiness preview on the career-plan form, and (without sign-in) the
free salary calculator on the public /tools pages.
"""

from __future__ import annotations

import time
from collections import deque

from fastapi import APIRouter, Depends, HTTPException, Request

from ..auth import AuthUser, get_current_user
from ..engines.readiness import assess_readiness
from ..engines.salary import estimate_salary
from ..engines.script import STYLES, build_script
from ..schemas import EstimateRequest, ReadinessRequest

router = APIRouter(prefix="/api", tags=["tools"])
public_router = APIRouter(prefix="/api/public", tags=["public"])


def _estimate(body: EstimateRequest) -> dict:
    estimate = estimate_salary(
        role=body.role,
        location=body.location,
        experience_years=body.experience_years,
        currency=body.currency,
        current_offer=body.current_offer,
        target_salary=body.target_salary,
    )
    script = build_script(
        role=body.role, style=body.strategy, estimate=estimate, current_offer=body.current_offer
    )
    return {"estimate": estimate.to_dict(), "script": script.to_dict(), "styles": STYLES}


@router.post("/salary/estimate")
async def salary_estimate(body: EstimateRequest, _user: AuthUser = Depends(get_current_user)):
    return _estimate(body)


class RateLimiter:
    """Sliding-window limit per client. In memory, so it is per instance and
    resets on a cold start: a courtesy brake on scripted use of a free,
    stateless endpoint, not a security boundary."""

    def __init__(self, limit: int, window_s: float, max_clients: int = 5000):
        self.limit = limit
        self.window = window_s
        self.max_clients = max_clients
        self.hits: dict[str, deque[float]] = {}

    def allow(self, key: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        if len(self.hits) > self.max_clients:
            self.hits.clear()
        q = self.hits.setdefault(key, deque())
        while q and now - q[0] > self.window:
            q.popleft()
        if len(q) >= self.limit:
            return False
        q.append(now)
        return True


public_limiter = RateLimiter(limit=30, window_s=60)


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@public_router.post("/salary-estimate")
async def public_salary_estimate(body: EstimateRequest, request: Request):
    """The free calculator on the public site: same engine, no account, nothing stored."""
    if not public_limiter.allow(_client_key(request)):
        raise HTTPException(status_code=429, detail="Too many estimates in a minute. Try again shortly.")
    return _estimate(body)


@router.post("/resume/readiness")
async def resume_readiness(body: ReadinessRequest, _user: AuthUser = Depends(get_current_user)):
    return assess_readiness(
        target_role=body.target_role,
        key_skills=body.key_skills,
        experience=body.experience,
        job_description=body.job_description,
    ).to_dict()
