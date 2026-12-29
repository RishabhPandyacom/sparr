"""Data rights: export everything we hold about you, or delete your account.

These exist because the product collects career and salary data. A production
Australian service should let people see, correct and erase it (Privacy Act 1988,
Australian Privacy Principles 12 and 13 and the retention duties in APP 11).
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import AuthUser, get_current_user
from ..config import Settings, get_settings
from ..db import Database, get_db, get_service_db
from ..schemas import DeleteAccountRequest

router = APIRouter(prefix="/api/me", tags=["account"])

# Tables holding rows owned by the user, and the column that identifies them.
USER_TABLES: list[tuple[str, str]] = [
    ("profiles", "id"),
    ("career_plans", "user_id"),
    ("applications", "user_id"),
    ("application_events", "user_id"),
    ("application_tasks", "user_id"),
    ("application_views", "user_id"),
    ("stories", "user_id"),
    ("practice_attempts", "user_id"),
    ("contacts", "user_id"),
    ("contact_touches", "user_id"),
    ("application_contacts", "user_id"),
    ("offers", "user_id"),
    ("public_profiles", "user_id"),
    ("calendar_feeds", "user_id"),
    ("reminder_prefs", "user_id"),
    ("referral_codes", "user_id"),
    ("referrals", "referrer_id"),
    ("referrals", "referred_id"),
    ("cohorts", "created_by"),
    ("cohort_members", "user_id"),
    ("cohort_snapshots", "user_id"),
    ("resumes", "user_id"),
    ("cover_letters", "user_id"),
    ("interview_sessions", "user_id"),
    ("notifications", "user_id"),
    ("user_subscriptions", "user_id"),
    ("usage_credits", "user_id"),
    ("resume_versions", "user_id"),
    ("bullet_library", "user_id"),
    ("waitlist_signups", "user_id"),
]

# Rows owned through a mock interview session rather than a user column.
SESSION_TABLES = ("interview_questions", "interview_answers", "coding_submissions")


@router.get("/export")
async def export_my_data(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    bundle: dict = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "account": {"id": user.id, "email": user.email},
        "note": "Everything Sparr stores about you, as JSON.",
    }
    for table, column in USER_TABLES:
        bundle.setdefault(table, []).extend(await db.select(table, filters={column: user.id}))
    for table in SESSION_TABLES:
        bundle[table] = [
            row
            for session in bundle["interview_sessions"]
            for row in await db.select(table, filters={"session_id": session["id"]})
        ]
    body = json.dumps(bundle, indent=2, default=str)
    return Response(
        content=body,
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="sparr-my-data.json"'},
    )


@router.delete("", status_code=204)
async def delete_my_account(
    body: DeleteAccountRequest,
    user: AuthUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: Database = Depends(get_service_db),
):
    """Permanently delete the signed-in user. Database rows cascade from auth.users."""
    # Deleting the account only unlinks a waitlist entry, leaving the name and email,
    # so remove it first. Matched on the account id alone: sign-up does not verify
    # email addresses, so matching on email could remove someone else's entry.
    await service.delete("waitlist_signups", {"user_id": user.id})
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.delete(
                f"{settings.supabase_url}/auth/v1/admin/users/{user.id}",
                headers={
                    "apikey": settings.supabase_service_role_key,
                    "Authorization": f"Bearer {settings.supabase_service_role_key}",
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Could not reach the auth service.") from exc
    if res.status_code >= 400:
        raise HTTPException(status_code=502, detail="Could not delete the account. Please try again.")
    return Response(status_code=204)
