"""Offers to compare, and the raw rows the insights screen is computed from.

Comparison and analytics are pure functions in the app
(src/lib/offers/compare.ts, src/lib/insights/funnel.ts); the API stores and
returns the user's own rows only.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db
from ..schemas import OfferCreate, OfferUpdate
from .applications import EVENTS, STATUS_LABEL, TABLE, TASKS, _own_application, log_event

OFFERS = "offers"
MAX_OFFERS = 50

router = APIRouter(prefix="/api/offers", tags=["offers"])
insights_router = APIRouter(prefix="/api/insights", tags=["insights"])


async def _own_offer(db: Database, user: AuthUser, offer_id: str) -> dict:
    rows = await db.select(OFFERS, filters={"id": offer_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That offer was not found.")
    return rows[0]


@router.get("")
async def list_offers(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(OFFERS, filters={"user_id": user.id}, order="created_at.asc", limit=MAX_OFFERS)


@router.post("", status_code=201)
async def create_offer(body: OfferCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    existing = await db.select(OFFERS, filters={"user_id": user.id}, limit=MAX_OFFERS + 1)
    if len(existing) >= MAX_OFFERS:
        raise HTTPException(status_code=409, detail=f"You have {MAX_OFFERS} offers. Delete one first.")
    values = body.model_dump(exclude_none=True)
    job = None
    if body.application_id:
        job = await _own_application(db, user, body.application_id)
        values.setdefault("company", job["company"])
        values.setdefault("role", job["role"])
        if job.get("currency"):
            values.setdefault("currency", job["currency"])
        if job.get("work_mode"):
            values.setdefault("work_mode", job["work_mode"])
    values.setdefault("currency", "AUD")
    values.setdefault("status", "pending")
    values.setdefault("ratings", {})
    offer = await db.insert(OFFERS, {"user_id": user.id, **values})
    if job:
        await log_event(db, user, job["id"], "edit", "Offer details added", meta={"offer_id": offer["id"]})
        if job.get("status") != "offer":
            await db.update(TABLE, {"id": job["id"], "user_id": user.id}, {"status": "offer"})
            await log_event(
                db,
                user,
                job["id"],
                "status",
                f"Moved from {STATUS_LABEL.get(job.get('status'), job.get('status'))} to Offer",
                meta={"from": job.get("status"), "to": "offer"},
            )
    return offer


@router.patch("/{offer_id}")
async def update_offer(
    offer_id: str, body: OfferUpdate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    for required in ("company", "role", "currency", "status", "ratings"):
        if required in values and values[required] is None:
            raise HTTPException(status_code=422, detail=f"{required.capitalize()} can't be empty.")
    await _own_offer(db, user, offer_id)
    updated = await db.update(OFFERS, {"id": offer_id, "user_id": user.id}, values)
    return updated[0]


@router.delete("/{offer_id}", status_code=204)
async def delete_offer(offer_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(OFFERS, {"id": offer_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That offer was not found.")
    return Response(status_code=204)


@insights_router.get("")
async def insights(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """The caller's own rows, trimmed to what the funnel and weekly review read."""
    apps = await db.select(TABLE, filters={"user_id": user.id}, order="created_at.asc", limit=2000)
    events = await db.select(EVENTS, filters={"user_id": user.id}, order="occurs_at.asc", limit=10000)
    touches = await db.select("contact_touches", filters={"user_id": user.id}, limit=5000)
    attempts = await db.select("practice_attempts", filters={"user_id": user.id}, limit=2000)
    tasks = await db.select(TASKS, filters={"user_id": user.id}, limit=1000)
    return {
        "applications": [
            {k: a.get(k) for k in ("id", "company", "role", "status", "source", "applied_on", "created_at", "updated_at")}
            for a in apps
        ],
        "events": [
            {k: e.get(k) for k in ("application_id", "kind", "occurs_at", "meta")}
            for e in events
            if e.get("kind") in ("status", "interview")
        ],
        "touches": [{"occurs_on": t.get("occurs_on"), "kind": t.get("kind")} for t in touches],
        "practice": [a.get("created_at") for a in attempts],
        "open_tasks": [{"due_on": t.get("due_on")} for t in tasks if not t.get("done_at")],
    }
