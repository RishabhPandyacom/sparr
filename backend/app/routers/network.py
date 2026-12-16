"""Network: contacts, the conversations logged with them, and who is on which job.

Follow-up dates and warmth are derived in the app from the touches stored
here (src/lib/network/contacts.ts). Every link to a job or a contact is
checked for ownership first, because foreign-key checks bypass RLS.
"""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db
from ..schemas import ContactCreate, ContactUpdate, LinkCreate, TouchCreate
from .applications import _own_application

CONTACTS = "contacts"
TOUCHES = "contact_touches"
LINKS = "application_contacts"
MAX_CONTACTS = 1000

router = APIRouter(prefix="/api/contacts", tags=["network"])
links_router = APIRouter(prefix="/api/applications", tags=["network"])


async def _own_contact(db: Database, user: AuthUser, contact_id: str) -> dict:
    rows = await db.select(CONTACTS, filters={"id": contact_id, "user_id": user.id}, limit=1)
    if not rows:
        raise HTTPException(status_code=404, detail="That contact was not found.")
    return rows[0]


@router.get("")
async def network(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    """Everything the network screens need in one round trip."""
    contacts = await db.select(CONTACTS, filters={"user_id": user.id}, order="name.asc", limit=MAX_CONTACTS)
    touches = await db.select(TOUCHES, filters={"user_id": user.id}, order="occurs_on.desc", limit=5000)
    links = await db.select(LINKS, filters={"user_id": user.id}, limit=5000)
    return {"contacts": contacts, "touches": touches, "links": links}


@router.post("", status_code=201)
async def create_contact(body: ContactCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    existing = await db.select(CONTACTS, filters={"user_id": user.id}, limit=MAX_CONTACTS + 1)
    if len(existing) >= MAX_CONTACTS:
        raise HTTPException(status_code=409, detail=f"You have {MAX_CONTACTS} contacts. Archive or delete one first.")
    return await db.insert(CONTACTS, {"user_id": user.id, **body.model_dump(exclude_none=True)})


@router.get("/{contact_id}")
async def get_contact(contact_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    contact = await _own_contact(db, user, contact_id)
    touches = await db.select(
        TOUCHES, filters={"contact_id": contact_id, "user_id": user.id}, order="occurs_on.desc", limit=500
    )
    links = await db.select(LINKS, filters={"contact_id": contact_id, "user_id": user.id})
    return {"contact": contact, "touches": touches, "links": links}


@router.patch("/{contact_id}")
async def update_contact(
    contact_id: str, body: ContactUpdate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    values = body.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="Nothing to update.")
    if values.get("name") is None and "name" in values:
        raise HTTPException(status_code=422, detail="A contact needs a name.")
    if "relationship" in values and values["relationship"] is None:
        values.pop("relationship")
    if "tags" in values and values["tags"] is None:
        values["tags"] = []
    await _own_contact(db, user, contact_id)
    updated = await db.update(CONTACTS, {"id": contact_id, "user_id": user.id}, values)
    return updated[0]


@router.delete("/{contact_id}", status_code=204)
async def delete_contact(contact_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    if not await db.delete(CONTACTS, {"id": contact_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That contact was not found.")
    # The database cascades; the in-memory test store does not, so be explicit.
    await db.delete(TOUCHES, {"contact_id": contact_id, "user_id": user.id})
    await db.delete(LINKS, {"contact_id": contact_id, "user_id": user.id})
    return Response(status_code=204)


@router.post("/{contact_id}/touches", status_code=201)
async def log_touch(
    contact_id: str, body: TouchCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    contact = await _own_contact(db, user, contact_id)
    if body.application_id:
        await _own_application(db, user, body.application_id)
    values = body.model_dump(exclude_none=True)
    follow_up_on = values.pop("follow_up_on", None)
    values["direction"] = body.direction
    values.setdefault("occurs_on", date.today().isoformat())
    touch = await db.insert(TOUCHES, {"user_id": user.id, "contact_id": contact_id, **values})

    # A conversation on or after the set follow-up date means it was done:
    # clear it so the cadence takes over, unless a new date was given.
    patch: dict = {}
    if follow_up_on:
        patch["follow_up_on"] = follow_up_on
    elif body.kind != "note" and contact.get("follow_up_on") and str(contact["follow_up_on"]) <= values["occurs_on"]:
        patch["follow_up_on"] = None
    if contact.get("archived") and body.kind != "note":
        patch["archived"] = False
    if patch:
        await db.update(CONTACTS, {"id": contact_id, "user_id": user.id}, patch)
    return touch


@router.delete("/{contact_id}/touches/{touch_id}", status_code=204)
async def delete_touch(
    contact_id: str, touch_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    if not await db.delete(TOUCHES, {"id": touch_id, "contact_id": contact_id, "user_id": user.id}):
        raise HTTPException(status_code=404, detail="That entry was not found.")
    return Response(status_code=204)


@links_router.get("/{application_id}/contacts")
async def job_contacts(application_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    await _own_application(db, user, application_id)
    links = await db.select(LINKS, filters={"application_id": application_id, "user_id": user.id})
    out = []
    for link in links:
        rows = await db.select(CONTACTS, filters={"id": link["contact_id"], "user_id": user.id}, limit=1)
        if rows:
            out.append({**link, "contact": rows[0]})
    return out


@links_router.post("/{application_id}/contacts", status_code=201)
async def link_contact(
    application_id: str, body: LinkCreate, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    await _own_application(db, user, application_id)
    await _own_contact(db, user, body.contact_id)
    key = {"application_id": application_id, "contact_id": body.contact_id, "user_id": user.id}
    if await db.select(LINKS, filters=key, limit=1):
        updated = await db.update(LINKS, key, {"role": body.role})
        return updated[0]
    return await db.insert(LINKS, {**key, "role": body.role})


@links_router.delete("/{application_id}/contacts/{contact_id}", status_code=204)
async def unlink_contact(
    application_id: str, contact_id: str, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)
):
    key = {"application_id": application_id, "contact_id": contact_id, "user_id": user.id}
    if not await db.delete(LINKS, key):
        raise HTTPException(status_code=404, detail="That contact is not on this job.")
    return Response(status_code=204)
