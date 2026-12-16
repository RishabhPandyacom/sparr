"""Job workspace: applications, their timeline (events) and saved views.

Every route is scoped to the signed-in user twice: by the filters here and by
Postgres RLS. The ownership checks matter on their own too: a foreign key check
bypasses RLS, so without `_own_application` a user could attach an event to
another user's application id.
"""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db
from ..schemas import ApplicationCreate, ApplicationUpdate, EventCreate, EventUpdate, ViewCreate

router = APIRouter(prefix="/api/applications", tags=["applications"])
views_router = APIRouter(prefix="/api/views", tags=["applications"])

TABLE = "applications"
EVENTS = "application_events"
TASKS = "application_tasks"
VIEWS = "application_views"

STATUS_LABEL = {
    "wishlist": "Wishlist",
    "applied": "Applied",
    "interviewing": "Interviewing",
    "offer": "Offer",
    "rejected": "Rejected",
}

# Fields whose change is worth a line in the timeline (status has its own entry).
TRACKED = {
    "role": "role",
    "company": "company",
    "deadline": "deadline",
    "salary_min": "salary",
    "salary_max": "salary",
    "job_description": "job description",
    "resume_id": "linked résumé",
    "cover_letter_id": "linked cover letter",
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _own_application(db: Database, user: AuthUser, application_id: str) -> dict[str, Any]:
    rows = await db.select(TABLE, filters={"id": application_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That application was not found.")
    return rows[0]


async def log_event(
    db: Database,
    user: AuthUser,
    application_id: str,
    kind: str,
    title: str,
    *,
    body: str | None = None,
    meta: dict | None = None,
    occurs_at: str | None = None,
) -> dict[str, Any]:
    return await db.insert(
        EVENTS,
        {
            "user_id": user.id,
            "application_id": application_id,
            "kind": kind,
            "title": title[:200],
            "body": body,
            "meta": meta or {},
            "occurs_at": occurs_at or _now(),
        },
    )


# --------------------------------------------------------------------- jobs


@router.get("")
async def list_applications(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(TABLE, filters={"user_id": user.id}, order="updated_at.desc", limit=500)


@router.post("", status_code=201)
async def create_application(
    body: ApplicationCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    row: dict[str, Any] = {"user_id": user.id, **body.model_dump(exclude_none=True)}
    if row.get("status") == "applied" and not row.get("applied_on"):
        row["applied_on"] = date.today().isoformat()
    created = await db.insert(TABLE, row)
    await log_event(
        db,
        user,
        created["id"],
        "created",
        f"Added to {STATUS_LABEL[created['status']]}",
        meta={"status": created["status"]},
    )
    return created


@router.get("/{application_id}")
async def get_application(
    application_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    app_row = await _own_application(db, user, application_id)
    events = await db.select(
        EVENTS, filters={"application_id": application_id, "user_id": user.id}, order="occurs_at.desc", limit=300
    )
    tasks = await db.select(
        TASKS, filters={"application_id": application_id, "user_id": user.id}, order="created_at.asc", limit=200
    )
    return {"application": app_row, "events": events, "tasks": tasks}


@router.patch("/{application_id}")
async def update_application(
    application_id: str,
    body: ApplicationUpdate,
    user: AuthUser = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    before = await _own_application(db, user, application_id)

    low = values.get("salary_min", before.get("salary_min"))
    high = values.get("salary_max", before.get("salary_max"))
    if low is not None and high is not None and low > high:
        raise HTTPException(status_code=422, detail="The salary minimum is higher than the maximum.")

    new_status = values.get("status")
    if new_status == "applied" and not before.get("applied_on") and "applied_on" not in values:
        values["applied_on"] = date.today().isoformat()

    updated = await db.update(TABLE, {"id": application_id, "user_id": user.id}, values)
    if not updated:
        raise HTTPException(status_code=404, detail="That application was not found.")

    if new_status and new_status != before.get("status"):
        await log_event(
            db,
            user,
            application_id,
            "status",
            f"Moved from {STATUS_LABEL.get(before.get('status'), before.get('status'))} to {STATUS_LABEL[new_status]}",
            meta={"from": before.get("status"), "to": new_status},
        )
    changed = sorted(
        {label for field, label in TRACKED.items() if field in values and values[field] != before.get(field)}
    )
    if changed:
        await log_event(db, user, application_id, "edit", f"Updated {', '.join(changed)}", meta={"fields": changed})
    return updated[0]


@router.delete("/{application_id}", status_code=204)
async def delete_application(
    application_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    deleted = await db.delete(TABLE, {"id": application_id, "user_id": user.id})
    if not deleted:
        raise HTTPException(status_code=404, detail="That application was not found.")
    return Response(status_code=204)


# ------------------------------------------------------------------- events


@router.post("/{application_id}/events", status_code=201)
async def add_event(
    application_id: str,
    body: EventCreate,
    user: AuthUser = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    await _own_application(db, user, application_id)
    return await log_event(
        db,
        user,
        application_id,
        body.kind,
        body.title,
        body=body.body or None,
        meta=body.meta,
        occurs_at=body.occurs_at,
    )


async def _own_manual_event(db: Database, user: AuthUser, application_id: str, event_id: str) -> dict:
    rows = await db.select(
        EVENTS, filters={"id": event_id, "application_id": application_id, "user_id": user.id}, limit=1
    )
    if not rows:
        raise HTTPException(status_code=404, detail="That entry was not found.")
    if rows[0]["kind"] not in ("note", "interview"):
        raise HTTPException(status_code=400, detail="Automatic history entries can't be changed.")
    return rows[0]


@router.patch("/{application_id}/events/{event_id}")
async def update_event(
    application_id: str,
    event_id: str,
    body: EventUpdate,
    user: AuthUser = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    await _own_manual_event(db, user, application_id, event_id)
    updated = await db.update(EVENTS, {"id": event_id, "user_id": user.id}, values)
    return updated[0]


@router.delete("/{application_id}/events/{event_id}", status_code=204)
async def delete_event(
    application_id: str,
    event_id: str,
    user: AuthUser = Depends(get_current_user),
    db: Database = Depends(get_db),
):
    await _own_manual_event(db, user, application_id, event_id)
    await db.delete(EVENTS, {"id": event_id, "user_id": user.id})
    return Response(status_code=204)


# -------------------------------------------------------------------- views


@views_router.get("")
async def list_views(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(VIEWS, filters={"user_id": user.id}, order="created_at.asc", limit=50)


@views_router.post("", status_code=201)
async def create_view(body: ViewCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    existing = await db.select(VIEWS, filters={"user_id": user.id}, limit=50)
    if len(existing) >= 20:
        raise HTTPException(status_code=400, detail="You can keep up to 20 saved views.")
    return await db.insert(VIEWS, {"user_id": user.id, "name": body.name, "query": body.query.lstrip("?")})


@views_router.delete("/{view_id}", status_code=204)
async def delete_view(view_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(VIEWS, {"id": view_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That view was not found.")
    return Response(status_code=204)
