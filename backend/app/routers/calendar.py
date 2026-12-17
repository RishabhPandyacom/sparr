"""A private calendar feed (iCalendar) the user subscribes to from any calendar app.

The feed URL carries a long random token and nothing else: calendar apps cannot
send a login. Anyone holding the URL can read the feed, so it can be rotated or
switched off at any time, and it holds only dates, titles and company names.
"""

from __future__ import annotations

import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db, get_service_db
from ..engines.ics import Calendar
from .applications import EVENTS, TABLE, TASKS
from .network import CONTACTS
from .offers import OFFERS
from .tools import RateLimiter, _client_key

FEEDS = "calendar_feeds"

router = APIRouter(prefix="/api/calendar", tags=["calendar"])
_feed_limiter = RateLimiter(limit=60, window_s=60)


def new_token() -> str:
    return secrets.token_urlsafe(32)


@router.get("/feed")
async def get_feed(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    rows = await db.select(FEEDS, filters={"user_id": user.id}, limit=1)
    return {"token": rows[0]["token"]} if rows else {"token": None}


@router.post("/feed")
async def create_or_rotate_feed(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    token = new_token()
    if await db.select(FEEDS, filters={"user_id": user.id}, limit=1):
        await db.update(FEEDS, {"user_id": user.id}, {"token": token})
    else:
        await db.insert(FEEDS, {"user_id": user.id, "token": token})
    return {"token": token}


@router.delete("/feed", status_code=204)
async def delete_feed(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    await db.delete(FEEDS, {"user_id": user.id})
    return Response(status_code=204)


async def build_calendar(db: Database, user_id: str) -> Calendar:
    cal = Calendar()
    apps = await db.select(TABLE, filters={"user_id": user_id}, limit=500)
    by_id = {a["id"]: a for a in apps}
    for e in await db.select(EVENTS, filters={"user_id": user_id, "kind": "interview"}, limit=500):
        cal.interview(e, by_id.get(e.get("application_id")))
    for a in apps:
        if a["status"] in ("wishlist", "applied"):
            cal.deadline(a)
    for t in await db.select(TASKS, filters={"user_id": user_id}, limit=500):
        cal.task(t, by_id.get(t.get("application_id")))
    for o in await db.select(OFFERS, filters={"user_id": user_id}, limit=100):
        cal.offer_decision(o)
    for c in await db.select(CONTACTS, filters={"user_id": user_id}, limit=1000):
        cal.follow_up(c)
    return cal


@router.get("/feed/{token}.ics", include_in_schema=False)
async def feed(token: str, request: Request, db: Database = Depends(get_service_db)):
    # Unauthenticated by design (the token is the credential), so it is
    # rate-limited and answers every unknown token with the same 404.
    if not _feed_limiter.allow(_client_key(request)):
        raise HTTPException(status_code=429, detail="Too many requests.")
    if len(token) < 24:
        raise HTTPException(status_code=404, detail="Not found.")
    rows = await db.select(FEEDS, filters={"token": token}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="Not found.")
    cal = await build_calendar(db, rows[0]["user_id"])
    return Response(
        content=cal.render(),
        media_type="text/calendar; charset=utf-8",
        headers={"Cache-Control": "private, max-age=900"},
    )
