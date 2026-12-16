"""Interview lab: the STAR story bank and practice attempts.

Scores are computed by the same rule-based rubric in the browser that shows
them; the API stores what the user saw. Links to a job or a story are checked
for ownership first, because foreign-key checks bypass row-level security.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db
from ..schemas import AttemptCreate, StoryCreate, StoryUpdate
from .applications import _own_application

STORIES = "stories"
ATTEMPTS = "practice_attempts"

router = APIRouter(prefix="/api/stories", tags=["interview lab"])
attempts_router = APIRouter(prefix="/api/practice-attempts", tags=["interview lab"])


async def _own_story(db: Database, user: AuthUser, story_id: str) -> dict:
    rows = await db.select(STORIES, filters={"id": story_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That story was not found.")
    return rows[0]


@router.get("")
async def list_stories(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(STORIES, filters={"user_id": user.id}, order="updated_at.desc", limit=200)


@router.post("", status_code=201)
async def create_story(body: StoryCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if body.application_id:
        await _own_application(db, user, body.application_id)
    existing = await db.select(STORIES, filters={"user_id": user.id}, limit=201)
    if len(existing) >= 200:
        raise HTTPException(status_code=409, detail="You have 200 stories. Delete one before adding another.")
    return await db.insert(STORIES, {"user_id": user.id, **body.model_dump(exclude_none=True)})


@router.patch("/{story_id}")
async def update_story(
    story_id: str, body: StoryUpdate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    await _own_story(db, user, story_id)
    if values.get("application_id"):
        await _own_application(db, user, values["application_id"])
    updated = await db.update(STORIES, {"id": story_id, "user_id": user.id}, values)
    return updated[0]


@router.delete("/{story_id}", status_code=204)
async def delete_story(story_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(STORIES, {"id": story_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That story was not found.")
    return Response(status_code=204)


@attempts_router.get("")
async def list_attempts(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    return await db.select(ATTEMPTS, filters={"user_id": user.id}, order="created_at.desc", limit=100)


@attempts_router.post("", status_code=201)
async def create_attempt(body: AttemptCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if body.application_id:
        await _own_application(db, user, body.application_id)
    if body.story_id:
        await _own_story(db, user, body.story_id)
    return await db.insert(ATTEMPTS, {"user_id": user.id, **body.model_dump(exclude_none=True)})


@attempts_router.delete("/{attempt_id}", status_code=204)
async def delete_attempt(attempt_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(ATTEMPTS, {"id": attempt_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That attempt was not found.")
    return Response(status_code=204)
