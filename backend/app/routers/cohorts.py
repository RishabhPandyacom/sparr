"""Cohorts: a class, programme or careers team, and the placement report.

Privacy is the whole design. An admin never reads a member's applications,
notes or contacts. A member may choose to *share progress*; that stores a
snapshot of counts (how many jobs at each stage, recent activity) and the admin
sees only snapshots of members who are sharing right now. Switching sharing off
deletes the snapshot. Joining, creating and removing go through the service
role (a join code has to be looked up by someone who is not a member yet), so
every route checks the caller's role itself.
"""

from __future__ import annotations

import secrets
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db, get_service_db
from ..schemas import CohortCreate, CohortJoin, CohortRename, ShareToggle
from .applications import EVENTS, TABLE
from .offers import OFFERS
from .referrals import ALPHABET
from .tools import RateLimiter

COHORTS = "cohorts"
MEMBERS = "cohort_members"
SNAPSHOTS = "cohort_snapshots"
MAX_OWNED = 5
MAX_MEMBERS = 2000
STAGES = ("wishlist", "applied", "interviewing", "offer", "rejected")

router = APIRouter(prefix="/api/cohorts", tags=["cohorts"])
_join_limiter = RateLimiter(limit=10, window_s=60)


def new_invite() -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(8))


def _iso_day(value) -> date | None:
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).date() if value else None
    except ValueError:
        return None


async def compute_snapshot(db: Database, user: AuthUser, today: date | None = None) -> dict:
    """The counts a member shares. Built only from their own rows."""
    today = today or datetime.now(timezone.utc).date()
    since = today - timedelta(days=30)
    apps = await db.select(TABLE, filters={"user_id": user.id}, limit=1000)
    counts = {s: sum(1 for a in apps if a["status"] == s) for s in STAGES}
    events = await db.select(EVENTS, filters={"user_id": user.id}, limit=2000)
    practice = await db.select("practice_attempts", filters={"user_id": user.id}, limit=2000)
    offers = await db.select(OFFERS, filters={"user_id": user.id}, limit=100)

    interviews = [
        e for e in events
        if e["kind"] == "interview" and (d := _iso_day(e.get("occurs_at"))) and since <= d <= today
    ]
    recent_practice = [p for p in practice if (d := _iso_day(p.get("created_at"))) and d >= since]
    touched = [
        d for d in (
            [_iso_day(a.get("updated_at")) for a in apps]
            + [_iso_day(e.get("created_at")) for e in events]
            + [_iso_day(p.get("created_at")) for p in practice]
        ) if d
    ]
    profile = await db.select("profiles", filters={"id": user.id}, limit=1)
    name = ((profile[0].get("full_name") if profile else "") or "").strip() or "Member"
    return {
        "display_name": name,
        **counts,
        "accepted": sum(1 for o in offers if o.get("status") == "accepted"),
        "interviews_30d": len(interviews),
        "practice_30d": len(recent_practice),
        "last_active_on": max(touched).isoformat() if touched else None,
    }


async def _save_snapshot(db: Database, user: AuthUser, cohort_id: str) -> dict:
    snap = await compute_snapshot(db, user)
    key = {"cohort_id": cohort_id, "user_id": user.id}
    if await db.select(SNAPSHOTS, filters=key, limit=1):
        return (await db.update(SNAPSHOTS, key, snap))[0]
    return await db.insert(SNAPSHOTS, {**key, **snap})


async def _membership(db: Database, user: AuthUser, cohort_id: str) -> dict:
    rows = await db.select(MEMBERS, filters={"cohort_id": cohort_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That cohort was not found.")
    return rows[0]


async def _admin(db: Database, user: AuthUser, cohort_id: str) -> dict:
    m = await _membership(db, user, cohort_id)
    if m["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only a cohort admin can do that.")
    return m


def _public_cohort(c: dict, m: dict, *, admin_view: bool) -> dict:
    out = {
        "id": c["id"], "name": c["name"], "school": c.get("school"),
        "role": m["role"], "share_progress": bool(m.get("share_progress")), "joined_at": m.get("joined_at"),
    }
    if admin_view:
        out["invite_code"] = c["invite_code"]
    return out


@router.get("")
async def my_cohorts(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    out = []
    for m in await db.select(MEMBERS, filters={"user_id": user.id}, limit=50):
        rows = await db.select(COHORTS, filters={"id": m["cohort_id"]}, limit=1)
        if rows:
            out.append(_public_cohort(rows[0], m, admin_view=m["role"] == "admin"))
    return out


@router.post("", status_code=201)
async def create_cohort(
    body: CohortCreate,
    user: AuthUser = Depends(get_current_user),
    db: Database = Depends(get_service_db),
):
    if len(await db.select(COHORTS, filters={"created_by": user.id}, limit=MAX_OWNED + 1)) >= MAX_OWNED:
        raise HTTPException(status_code=409, detail=f"You can run up to {MAX_OWNED} cohorts.")
    cohort = None
    for _ in range(5):
        try:
            cohort = await db.insert(
                COHORTS, {"name": body.name, "school": body.school, "invite_code": new_invite(), "created_by": user.id}
            )
            break
        except HTTPException:
            continue
    if not cohort:
        raise HTTPException(status_code=502, detail="Could not create the cohort.")
    member = await db.insert(MEMBERS, {"cohort_id": cohort["id"], "user_id": user.id, "role": "admin", "share_progress": False})
    return _public_cohort(cohort, member, admin_view=True)


@router.post("/join")
async def join(body: CohortJoin, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_service_db)):
    if not _join_limiter.allow(user.id):
        raise HTTPException(status_code=429, detail="Too many attempts. Try again shortly.")
    rows = await db.select(COHORTS, filters={"invite_code": body.code}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That invite code was not found.")
    cohort = rows[0]
    existing = await db.select(MEMBERS, filters={"cohort_id": cohort["id"], "user_id": user.id}, limit=1)
    if existing:
        return _public_cohort(cohort, existing[0], admin_view=existing[0]["role"] == "admin")
    if len(await db.select(MEMBERS, filters={"cohort_id": cohort["id"]}, limit=MAX_MEMBERS + 1)) >= MAX_MEMBERS:
        raise HTTPException(status_code=409, detail="That cohort is full.")
    member = await db.insert(
        MEMBERS, {"cohort_id": cohort["id"], "user_id": user.id, "role": "member", "share_progress": False}
    )
    return _public_cohort(cohort, member, admin_view=False)


@router.post("/sync")
async def sync(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """Refresh the snapshots of every cohort the caller currently shares with."""
    done = 0
    for m in await db.select(MEMBERS, filters={"user_id": user.id, "share_progress": True}, limit=50):
        await _save_snapshot(db, user, m["cohort_id"])
        done += 1
    return {"synced": done}


@router.patch("/{cohort_id}/membership")
async def set_sharing(
    cohort_id: str, body: ShareToggle, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    m = await _membership(db, user, cohort_id)
    await db.update(MEMBERS, {"cohort_id": cohort_id, "user_id": user.id}, {"share_progress": body.share_progress})
    if body.share_progress:
        await _save_snapshot(db, user, cohort_id)
    else:
        await db.delete(SNAPSHOTS, {"cohort_id": cohort_id, "user_id": user.id})
    return {"share_progress": body.share_progress, "role": m["role"]}


@router.get("/{cohort_id}/my-snapshot")
async def my_snapshot(cohort_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """What this cohort's admin can see about you right now (so sharing is never a mystery)."""
    m = await _membership(db, user, cohort_id)
    if not m.get("share_progress"):
        return None
    rows = await db.select(SNAPSHOTS, filters={"cohort_id": cohort_id, "user_id": user.id}, limit=1)
    return rows[0] if rows else None


@router.delete("/{cohort_id}/membership", status_code=204)
async def leave(cohort_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_service_db)):
    m = await _membership(db, user, cohort_id)
    if m["role"] == "admin":
        admins = [x for x in await db.select(MEMBERS, filters={"cohort_id": cohort_id, "role": "admin"}, limit=50)]
        if len(admins) <= 1:
            raise HTTPException(
                status_code=409, detail="You are the only admin. Delete the cohort instead, or make someone else an admin first."
            )
    await db.delete(SNAPSHOTS, {"cohort_id": cohort_id, "user_id": user.id})
    await db.delete(MEMBERS, {"cohort_id": cohort_id, "user_id": user.id})
    return Response(status_code=204)


@router.get("/{cohort_id}/report")
async def report(cohort_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """Admin only. Names and counts of members who share; for everyone else, a head count."""
    await _admin(db, user, cohort_id)
    cohort = (await db.select(COHORTS, filters={"id": cohort_id}, limit=1))[0]
    members = await db.select(MEMBERS, filters={"cohort_id": cohort_id}, limit=MAX_MEMBERS)
    sharing_ids = {m["user_id"] for m in members if m.get("share_progress")}
    snapshots = [
        {k: v for k, v in s.items() if k not in ("user_id", "cohort_id")} | {"member_id": next(
            m["id"] for m in members if m["user_id"] == s["user_id"]
        )}
        for s in await db.select(SNAPSHOTS, filters={"cohort_id": cohort_id}, limit=MAX_MEMBERS)
        if s["user_id"] in sharing_ids
    ]
    return {
        "cohort": {"id": cohort["id"], "name": cohort["name"], "school": cohort.get("school"), "invite_code": cohort["invite_code"]},
        "member_count": len(members),
        "sharing_count": len(sharing_ids),
        "snapshots": snapshots,
        "members": [
            {"id": m["id"], "role": m["role"], "joined_at": m.get("joined_at"), "sharing": m["user_id"] in sharing_ids}
            for m in members
        ],
    }


@router.patch("/{cohort_id}")
async def rename(
    cohort_id: str, body: CohortRename, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    await _admin(db, user, cohort_id)
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    return (await db.update(COHORTS, {"id": cohort_id}, values))[0]


@router.post("/{cohort_id}/rotate-code")
async def rotate_code(cohort_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    await _admin(db, user, cohort_id)
    code = new_invite()
    await db.update(COHORTS, {"id": cohort_id}, {"invite_code": code})
    return {"invite_code": code}


@router.delete("/{cohort_id}/members/{member_id}", status_code=204)
async def remove_member(
    cohort_id: str, member_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_service_db)
):
    await _admin(db, user, cohort_id)
    rows = await db.select(MEMBERS, filters={"id": member_id, "cohort_id": cohort_id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That member was not found.")
    if rows[0]["user_id"] == user.id:
        raise HTTPException(status_code=400, detail="Use Leave to remove yourself.")
    await db.delete(SNAPSHOTS, {"cohort_id": cohort_id, "user_id": rows[0]["user_id"]})
    await db.delete(MEMBERS, {"id": member_id, "cohort_id": cohort_id})
    return Response(status_code=204)


@router.delete("/{cohort_id}", status_code=204)
async def delete_cohort(cohort_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    await _admin(db, user, cohort_id)
    await db.delete(COHORTS, {"id": cohort_id})
    return Response(status_code=204)
