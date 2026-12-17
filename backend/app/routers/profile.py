"""Onboarding, reminder preferences and the opt-in public profile.

A public profile is readable by anyone only while `is_public` is true. That is
enforced by a row-level policy in the database *and* checked again here, and the
public response never includes the owner's user id.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_anon_db, get_db
from ..schemas import OnboardingInput, PublicProfileInput, ReminderPrefsInput
from .tools import RateLimiter, _client_key

PROFILES = "profiles"
PUBLIC = "public_profiles"
PREFS = "reminder_prefs"

me_router = APIRouter(prefix="/api/me", tags=["profile"])
reminders_router = APIRouter(prefix="/api/reminders", tags=["profile"])
router = APIRouter(prefix="/api/public-profile", tags=["profile"])
public_router = APIRouter(prefix="/api/public", tags=["public"])

_page_limiter = RateLimiter(limit=120, window_s=60)

DEFAULT_PREFS = {"daily_digest": False, "lead_days": 2, "include_followups": True}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@me_router.get("")
async def me(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    rows = await db.select(PROFILES, filters={"id": user.id}, limit=1)
    p = rows[0] if rows else {}
    return {
        "id": user.id,
        "email": user.email,
        "full_name": p.get("full_name") or "",
        "target_role": p.get("target_role"),
        "headline": p.get("headline"),
        "onboarded_at": p.get("onboarded_at"),
        "search_stage": p.get("search_stage"),
    }


@me_router.put("/onboarding")
async def finish_onboarding(
    body: OnboardingInput, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = {k: v for k, v in body.model_dump(exclude_none=True).items()}
    values["onboarded_at"] = _now()
    if not await db.update(PROFILES, {"id": user.id}, values):
        raise HTTPException(status_code=404, detail="Profile not found.")
    return {"onboarded_at": values["onboarded_at"]}


@me_router.post("/onboarding/skip")
async def skip_onboarding(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    stamp = _now()
    await db.update(PROFILES, {"id": user.id}, {"onboarded_at": stamp})
    return {"onboarded_at": stamp}


# ── Reminder preferences ────────────────────────────────────────────────────
@reminders_router.get("/prefs")
async def get_prefs(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    rows = await db.select(PREFS, filters={"user_id": user.id}, limit=1)
    return rows[0] if rows else {**DEFAULT_PREFS, "user_id": user.id}


@reminders_router.put("/prefs")
async def put_prefs(
    body: ReminderPrefsInput, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump()
    if await db.select(PREFS, filters={"user_id": user.id}, limit=1):
        return (await db.update(PREFS, {"user_id": user.id}, values))[0]
    return await db.insert(PREFS, {"user_id": user.id, **values})


# ── Public profile (editor) ─────────────────────────────────────────────────
@router.get("")
async def get_profile(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    rows = await db.select(PUBLIC, filters={"user_id": user.id}, limit=1)
    return rows[0] if rows else None


@router.put("")
async def put_profile(
    body: PublicProfileInput, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump()
    values["links"] = [{"label": link["label"], "url": link["url"]} for link in values["links"]]
    if values["resume_id"]:
        # A foreign-key check would bypass RLS, so confirm the résumé is yours.
        if not await db.select("resumes", filters={"id": values["resume_id"], "user_id": user.id}, limit=1):
            raise HTTPException(status_code=404, detail="That résumé was not found.")
    taken = await db.select(PUBLIC, filters={"slug": values["slug"]}, limit=1)
    mine = await db.select(PUBLIC, filters={"user_id": user.id}, limit=1)
    if taken and (not mine or taken[0]["id"] != mine[0]["id"]):
        raise HTTPException(status_code=409, detail="That address is taken. Try another.")
    if mine:
        return (await db.update(PUBLIC, {"user_id": user.id}, values))[0]
    return await db.insert(PUBLIC, {"user_id": user.id, **values})


@router.delete("", status_code=204)
async def delete_profile(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    await db.delete(PUBLIC, {"user_id": user.id})
    return Response(status_code=204)


# ── Public profile (what /p/<slug> reads) ───────────────────────────────────
@public_router.get("/profile/{slug}")
async def public_profile(slug: str, request: Request, db: Database = Depends(get_anon_db)):
    if not _page_limiter.allow(_client_key(request)):
        raise HTTPException(status_code=429, detail="Too many requests. Try again shortly.")
    rows = await db.select(PUBLIC, filters={"slug": slug.lower()}, limit=1)
    if not rows or not rows[0].get("is_public"):
        raise HTTPException(status_code=404, detail="This profile is not available.")
    p = rows[0]
    resume_slug = None
    if p.get("resume_id"):
        res = await db.select("resumes", filters={"id": p["resume_id"]}, limit=1)
        if res and res[0].get("is_public") and res[0].get("share_slug"):
            resume_slug = res[0]["share_slug"]
    return {
        "slug": p["slug"],
        "display_name": p["display_name"],
        "headline": p.get("headline"),
        "about": p.get("about"),
        "location": p.get("location"),
        "skills": p.get("skills") or [],
        "links": p.get("links") or [],
        "resume_slug": resume_slug,
        "indexable": bool(p.get("indexable")),
    }
