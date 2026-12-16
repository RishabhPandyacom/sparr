"""Tasks (optionally tied to a job) and the agenda that feeds Today and the calendar."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db
from ..schemas import TaskCreate, TaskUpdate
from .applications import EVENTS, TABLE, TASKS, _own_application, log_event

router = APIRouter(prefix="/api/tasks", tags=["tasks"])
agenda_router = APIRouter(prefix="/api/agenda", tags=["tasks"])


async def _own_task(db: Database, user: AuthUser, task_id: str) -> dict:
    rows = await db.select(TASKS, filters={"id": task_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That task was not found.")
    return rows[0]


@router.get("")
async def list_tasks(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(TASKS, filters={"user_id": user.id}, order="created_at.asc", limit=500)


@router.post("", status_code=201)
async def create_task(body: TaskCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if body.application_id:
        await _own_application(db, user, body.application_id)
    return await db.insert(TASKS, {"user_id": user.id, **body.model_dump(exclude_none=True)})


@router.patch("/{task_id}")
async def update_task(
    task_id: str, body: TaskUpdate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    before = await _own_task(db, user, task_id)
    done = values.pop("done", None)
    if done is not None:
        values["done_at"] = datetime.now(timezone.utc).isoformat() if done else None
    updated = await db.update(TASKS, {"id": task_id, "user_id": user.id}, values)
    if done and not before.get("done_at") and before.get("application_id"):
        await log_event(db, user, before["application_id"], "task", f"Done: {before['title']}", meta={"task_id": task_id})
    return updated[0]


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(TASKS, {"id": task_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That task was not found.")
    return Response(status_code=204)


@agenda_router.get("")
async def agenda(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """Interview rounds, open tasks and deadlines, each labelled with its job."""
    apps = await db.select(TABLE, filters={"user_id": user.id}, limit=500)
    by_id = {a["id"]: {"id": a["id"], "company": a["company"], "role": a["role"], "status": a["status"]} for a in apps}
    rounds = await db.select(EVENTS, filters={"user_id": user.id, "kind": "interview"}, order="occurs_at.asc", limit=500)
    tasks = await db.select(TASKS, filters={"user_id": user.id}, order="created_at.asc", limit=500)
    return {
        "interviews": [{**e, "job": by_id.get(e["application_id"])} for e in rounds],
        "tasks": [{**t, "job": by_id.get(t.get("application_id"))} for t in tasks if not t.get("done_at")],
        "deadlines": [
            {"date": a["deadline"], "job": by_id[a["id"]]}
            for a in apps
            if a.get("deadline") and a["status"] in ("wishlist", "applied")
        ],
    }
