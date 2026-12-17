"""Referrals: one code per user, and a record of who joined with it.

Claims only record and count. No reward is promised or paid out here.
"""

from __future__ import annotations

import secrets

from fastapi import APIRouter, Depends, HTTPException

from ..auth import AuthUser, get_current_user
from ..db import Database, get_db, get_service_db
from ..schemas import ReferralClaim
from .tools import RateLimiter

CODES = "referral_codes"
CLAIMS = "referrals"
# No 0/O/1/I/L: codes get read aloud and typed from a phone.
ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

router = APIRouter(prefix="/api/referrals", tags=["referrals"])
_claim_limiter = RateLimiter(limit=10, window_s=60)


def new_code(n: int = 8) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(n))


@router.get("")
async def my_referrals(user: AuthUser = Depends(get_current_user), db: Database = Depends(get_db)):
    rows = await db.select(CODES, filters={"user_id": user.id}, limit=1)
    row = rows[0] if rows else None
    for _ in range(5):
        if row:
            break
        try:
            row = await db.insert(CODES, {"user_id": user.id, "code": new_code()})
        except HTTPException:  # a code collision: try another
            continue
    if not row:
        raise HTTPException(status_code=502, detail="Could not create a referral code.")
    joined = await db.select(CLAIMS, filters={"referrer_id": user.id}, limit=1000)
    return {"code": row["code"], "joined": len(joined)}


@router.post("/claim")
async def claim(
    body: ReferralClaim, user: AuthUser = Depends(get_current_user), db: Database = Depends(get_service_db)
):
    if not _claim_limiter.allow(user.id):
        raise HTTPException(status_code=429, detail="Too many attempts. Try again shortly.")
    if await db.select(CLAIMS, filters={"referred_id": user.id}, limit=1):
        return {"claimed": False, "reason": "already_claimed"}
    owner = await db.select(CODES, filters={"code": body.code}, limit=1)
    if not owner:
        raise HTTPException(status_code=404, detail="That referral code was not found.")
    if owner[0]["user_id"] == user.id:
        raise HTTPException(status_code=400, detail="You can't use your own referral code.")
    await db.insert(CLAIMS, {"referrer_id": owner[0]["user_id"], "referred_id": user.id, "code": body.code})
    return {"claimed": True}
