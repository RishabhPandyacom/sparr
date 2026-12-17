"""Phase 7: onboarding, public profile, calendar feed, referrals, cohorts."""

from datetime import datetime, timedelta, timezone

from conftest import USER_A, USER_B, AuthUser

USER_C = AuthUser(id="user-c", email="c@example.com", token="token-c")


def seed_profile(db, user, name):
    db.tables.setdefault("profiles", []).append({"id": user.id, "full_name": name})


def seed_job(db, user, status="applied", **extra):
    row = {"id": f"job-{len(db.tables.get('applications', []))}", "user_id": user.id, "company": "Tidewater", "role": "Analyst", "status": status, **extra}
    db.tables.setdefault("applications", []).append(row)
    return row


# ── onboarding ──────────────────────────────────────────────────────────────
def test_onboarding_sets_stamp_and_fields(client_for, db):
    seed_profile(db, USER_A, "")
    c = client_for(USER_A)
    assert c.get("/api/me").json()["onboarded_at"] is None
    res = c.put("/api/me/onboarding", json={"full_name": "  Maya  ", "search_stage": "applying", "target_role": "Data Analyst"})
    assert res.status_code == 200
    me = c.get("/api/me").json()
    assert me["full_name"] == "Maya" and me["search_stage"] == "applying" and me["onboarded_at"]


def test_onboarding_rejects_unknown_stage(client_for, db):
    seed_profile(db, USER_A, "")
    assert client_for(USER_A).put("/api/me/onboarding", json={"search_stage": "rich"}).status_code == 422


def test_skip_onboarding(client_for, db):
    seed_profile(db, USER_A, "Maya")
    c = client_for(USER_A)
    assert c.post("/api/me/onboarding/skip").json()["onboarded_at"]
    assert c.get("/api/me").json()["onboarded_at"]


# ── reminder prefs ──────────────────────────────────────────────────────────
def test_reminder_prefs_default_then_save_and_validate(client_for):
    c = client_for(USER_A)
    assert c.get("/api/reminders/prefs").json()["daily_digest"] is False
    assert c.put("/api/reminders/prefs", json={"daily_digest": True, "lead_days": 3, "include_followups": False}).status_code == 200
    saved = c.get("/api/reminders/prefs").json()
    assert saved["daily_digest"] is True and saved["lead_days"] == 3 and saved["include_followups"] is False
    assert c.put("/api/reminders/prefs", json={"lead_days": 30}).status_code == 422


# ── public profile ──────────────────────────────────────────────────────────
PROFILE = {"slug": "maya-okafor", "display_name": "Maya Okafor", "headline": "Analytics graduate", "skills": ["SQL", "sql", "Python"], "is_public": True}


def test_slug_rules(client_for):
    c = client_for(USER_A)
    for bad in ["a", "-maya", "maya-", "Maya Okafor", "x" * 41, "admin", "api"]:
        assert c.put("/api/public-profile", json={**PROFILE, "slug": bad}).status_code == 422, bad
    assert c.put("/api/public-profile", json={**PROFILE, "slug": "MAYA-Okafor"}).json()["slug"] == "maya-okafor"


def test_profile_dedupes_skills_and_rejects_bad_links(client_for):
    c = client_for(USER_A)
    assert c.put("/api/public-profile", json=PROFILE).json()["skills"] == ["SQL", "Python"]
    bad = {**PROFILE, "links": [{"label": "Site", "url": "javascript:alert(1)"}]}
    assert c.put("/api/public-profile", json=bad).status_code == 422


def test_slug_is_unique_across_users_but_stable_for_the_owner(client_for):
    a = client_for(USER_A)
    assert a.put("/api/public-profile", json=PROFILE).status_code == 200
    assert a.put("/api/public-profile", json={**PROFILE, "headline": "Updated"}).json()["headline"] == "Updated"
    b = client_for(USER_B)
    res = b.put("/api/public-profile", json=PROFILE)
    assert res.status_code == 409 and "taken" in res.json()["detail"]


def test_cannot_attach_someone_elses_resume(client_for, db):
    db.tables["resumes"] = [{"id": "r1", "user_id": USER_B.id, "is_public": True, "share_slug": "bs"}]
    res = client_for(USER_A).put("/api/public-profile", json={**PROFILE, "resume_id": "r1"})
    assert res.status_code == 404


def test_public_page_shows_only_published_profiles_and_no_user_id(client_for, db):
    c = client_for(USER_A)
    c.put("/api/public-profile", json={**PROFILE, "is_public": False})
    assert c.get("/api/public/profile/maya-okafor").status_code == 404
    c.put("/api/public-profile", json=PROFILE)
    body = c.get("/api/public/profile/MAYA-okafor").json()
    assert body["display_name"] == "Maya Okafor" and "user_id" not in body and "id" not in body
    assert body["indexable"] is False and body["resume_slug"] is None
    c.delete("/api/public-profile")
    assert c.get("/api/public/profile/maya-okafor").status_code == 404


def test_public_page_links_resume_only_when_that_resume_is_shared(client_for, db):
    db.tables["resumes"] = [
        {"id": "r1", "user_id": USER_A.id, "is_public": False, "share_slug": "secret"},
    ]
    c = client_for(USER_A)
    c.put("/api/public-profile", json={**PROFILE, "resume_id": "r1"})
    assert c.get("/api/public/profile/maya-okafor").json()["resume_slug"] is None
    db.tables["resumes"][0].update(is_public=True)
    assert c.get("/api/public/profile/maya-okafor").json()["resume_slug"] == "secret"


# ── calendar feed ───────────────────────────────────────────────────────────
def test_feed_token_create_rotate_delete(client_for):
    c = client_for(USER_A)
    assert c.get("/api/calendar/feed").json() == {"token": None}
    first = c.post("/api/calendar/feed").json()["token"]
    assert len(first) >= 24 and c.get("/api/calendar/feed").json()["token"] == first
    second = c.post("/api/calendar/feed").json()["token"]
    assert second != first
    assert c.get(f"/api/calendar/feed/{first}.ics").status_code == 404
    assert c.get(f"/api/calendar/feed/{second}.ics").status_code == 200
    c.delete("/api/calendar/feed")
    assert c.get(f"/api/calendar/feed/{second}.ics").status_code == 404


def test_feed_contains_only_the_owners_dates(client_for, db):
    soon = (datetime.now(timezone.utc) + timedelta(days=3)).replace(microsecond=0).isoformat()
    job_a = seed_job(db, USER_A, deadline="2027-01-20")
    job_b = seed_job(db, USER_B, company="Other Corp", role="Chef")
    db.tables["application_events"] = [
        {"id": "e1", "user_id": USER_A.id, "application_id": job_a["id"], "kind": "interview", "title": "Panel round", "occurs_at": soon},
        {"id": "e2", "user_id": USER_B.id, "application_id": job_b["id"], "kind": "interview", "title": "Chef trial", "occurs_at": soon},
    ]
    db.tables["application_tasks"] = [
        {"id": "t1", "user_id": USER_A.id, "application_id": job_a["id"], "title": "Send thank-you", "due_on": "2027-01-05", "done_at": None},
        {"id": "t2", "user_id": USER_A.id, "application_id": None, "title": "Done already", "due_on": "2027-01-06", "done_at": soon},
    ]
    db.tables["offers"] = [{"id": "o1", "user_id": USER_A.id, "company": "Tidewater", "decide_by": "2027-02-01", "status": "pending"}]
    db.tables["contacts"] = [{"id": "c1", "user_id": USER_A.id, "name": "Jordan Lee", "follow_up_on": "2027-01-10", "archived": False}]
    c = client_for(USER_A)
    token = c.post("/api/calendar/feed").json()["token"]
    res = c.get(f"/api/calendar/feed/{token}.ics")
    assert res.headers["content-type"].startswith("text/calendar")
    text = res.text
    assert text.startswith("BEGIN:VCALENDAR\r\n") and text.endswith("END:VCALENDAR\r\n")
    for expected in ["Panel round", "Application due", "Send thank-you", "Decide on offer", "Follow up with Jordan Lee"]:
        assert expected in text
    for hidden in ["Chef trial", "Other Corp", "Done already"]:
        assert hidden not in text


# ── referrals ───────────────────────────────────────────────────────────────
def test_referral_code_is_stable_and_readable(client_for):
    c = client_for(USER_A)
    first = c.get("/api/referrals").json()
    assert first["joined"] == 0 and len(first["code"]) == 8
    assert not set(first["code"]) & set("01OIL")
    assert c.get("/api/referrals").json()["code"] == first["code"]


def test_referral_claim_rules(client_for, db):
    code = client_for(USER_A).get("/api/referrals").json()["code"]
    assert client_for(USER_A).post("/api/referrals/claim", json={"code": code}).status_code == 400
    b = client_for(USER_B)
    assert b.post("/api/referrals/claim", json={"code": "ZZZZZZZZ"}).status_code == 404
    assert b.post("/api/referrals/claim", json={"code": code.lower()}).json() == {"claimed": True}
    assert b.post("/api/referrals/claim", json={"code": code}).json()["claimed"] is False
    assert client_for(USER_A).get("/api/referrals").json()["joined"] == 1
    assert b.post("/api/referrals/claim", json={"code": "bad code!"}).status_code == 422


# ── cohorts ─────────────────────────────────────────────────────────────────
def make_cohort(client_for, db):
    a = client_for(USER_A)
    cohort = a.post("/api/cohorts", json={"name": "Data Science 2027", "school": "State Uni"}).json()
    full = a.get("/api/cohorts").json()[0]
    return cohort["id"], full["invite_code"]


def test_create_makes_the_creator_admin_and_limits_how_many(client_for, db):
    a = client_for(USER_A)
    made = a.post("/api/cohorts", json={"name": "Class"}).json()
    assert made["role"] == "admin" and len(made["invite_code"]) == 8 and made["share_progress"] is False
    for i in range(4):
        assert a.post("/api/cohorts", json={"name": f"C{i}"}).status_code == 201
    assert a.post("/api/cohorts", json={"name": "Too many"}).status_code == 409


def test_join_by_code_is_idempotent_and_members_never_see_the_code(client_for, db):
    _, code = make_cohort(client_for, db)
    b = client_for(USER_B)
    joined = b.post("/api/cohorts/join", json={"code": code.lower()}).json()
    assert joined["role"] == "member" and "invite_code" not in joined
    assert b.post("/api/cohorts/join", json={"code": code}).json()["id"] == joined["id"]
    assert len(db.tables["cohort_members"]) == 2
    assert b.post("/api/cohorts/join", json={"code": "NOSUCHCODE"}).status_code == 404
    assert all("invite_code" not in c for c in b.get("/api/cohorts").json())


def test_only_admins_read_the_report_and_manage(client_for, db):
    cid, code = make_cohort(client_for, db)
    b = client_for(USER_B)
    b.post("/api/cohorts/join", json={"code": code})
    assert b.get(f"/api/cohorts/{cid}/report").status_code == 403
    assert b.patch(f"/api/cohorts/{cid}", json={"name": "Mine now"}).status_code == 403
    assert b.post(f"/api/cohorts/{cid}/rotate-code").status_code == 403
    assert b.delete(f"/api/cohorts/{cid}").status_code == 403
    c = client_for(USER_C)  # not a member at all
    assert c.get(f"/api/cohorts/{cid}/report").status_code == 404
    assert c.patch(f"/api/cohorts/{cid}/membership", json={"share_progress": True}).status_code == 404


def test_admin_sees_only_members_who_share_and_only_counts(client_for, db):
    seed_profile(db, USER_B, "Ben Ito")
    seed_profile(db, USER_C, "Cleo Park")
    cid, code = make_cohort(client_for, db)
    for user, jobs in ((USER_B, ["applied", "applied", "interviewing"]), (USER_C, ["wishlist"])):
        c = client_for(user)
        c.post("/api/cohorts/join", json={"code": code})
        for status in jobs:
            seed_job(db, user, status=status, notes="PRIVATE NOTE")
    client_for(USER_B).patch(f"/api/cohorts/{cid}/membership", json={"share_progress": True})

    report = client_for(USER_A).get(f"/api/cohorts/{cid}/report").json()
    assert report["member_count"] == 3 and report["sharing_count"] == 1
    assert len(report["snapshots"]) == 1
    snap = report["snapshots"][0]
    assert snap["display_name"] == "Ben Ito" and snap["applied"] == 2 and snap["interviewing"] == 1
    flat = str(report)
    assert "Cleo" not in flat and "PRIVATE NOTE" not in flat and "user-b" not in flat and "user-c" not in flat
    assert sum(1 for m in report["members"] if m["sharing"]) == 1


def test_turning_sharing_off_removes_the_snapshot(client_for, db):
    seed_profile(db, USER_B, "Ben Ito")
    cid, code = make_cohort(client_for, db)
    b = client_for(USER_B)
    b.post("/api/cohorts/join", json={"code": code})
    b.patch(f"/api/cohorts/{cid}/membership", json={"share_progress": True})
    assert b.get(f"/api/cohorts/{cid}/my-snapshot").json()["display_name"] == "Ben Ito"
    b.patch(f"/api/cohorts/{cid}/membership", json={"share_progress": False})
    assert b.get(f"/api/cohorts/{cid}/my-snapshot").json() is None
    assert db.tables["cohort_snapshots"] == []
    assert client_for(USER_A).get(f"/api/cohorts/{cid}/report").json()["snapshots"] == []


def test_sync_refreshes_snapshots_for_shared_cohorts_only(client_for, db):
    seed_profile(db, USER_B, "Ben Ito")
    cid, code = make_cohort(client_for, db)
    b = client_for(USER_B)
    b.post("/api/cohorts/join", json={"code": code})
    assert b.post("/api/cohorts/sync").json() == {"synced": 0}
    b.patch(f"/api/cohorts/{cid}/membership", json={"share_progress": True})
    seed_job(db, USER_B, status="offer")
    assert b.post("/api/cohorts/sync").json() == {"synced": 1}
    assert b.get(f"/api/cohorts/{cid}/my-snapshot").json()["offer"] == 1


def test_snapshot_counts_recent_activity_and_placements(client_for, db):
    from app.routers.cohorts import compute_snapshot
    import asyncio

    seed_profile(db, USER_B, "Ben Ito")
    now = datetime.now(timezone.utc)
    job = seed_job(db, USER_B, status="offer", updated_at=now.isoformat())
    db.tables["application_events"] = [
        {"id": "e1", "user_id": USER_B.id, "application_id": job["id"], "kind": "interview", "title": "x", "occurs_at": (now - timedelta(days=5)).isoformat(), "created_at": now.isoformat()},
        {"id": "e2", "user_id": USER_B.id, "application_id": job["id"], "kind": "interview", "title": "old", "occurs_at": (now - timedelta(days=90)).isoformat(), "created_at": (now - timedelta(days=90)).isoformat()},
    ]
    db.tables["practice_attempts"] = [{"id": "p1", "user_id": USER_B.id, "created_at": (now - timedelta(days=2)).isoformat()}]
    db.tables["offers"] = [{"id": "o1", "user_id": USER_B.id, "status": "accepted"}]
    snap = asyncio.run(compute_snapshot(db, USER_B))
    assert snap["interviews_30d"] == 1 and snap["practice_30d"] == 1 and snap["accepted"] == 1
    assert snap["last_active_on"] == now.date().isoformat()


def test_last_admin_cannot_leave_but_members_can(client_for, db):
    cid, code = make_cohort(client_for, db)
    b = client_for(USER_B)
    b.post("/api/cohorts/join", json={"code": code})
    assert b.delete(f"/api/cohorts/{cid}/membership").status_code == 204
    a = client_for(USER_A)
    assert a.delete(f"/api/cohorts/{cid}/membership").status_code == 409


def test_admin_removes_members_rotates_code_and_deletes(client_for, db):
    cid, code = make_cohort(client_for, db)
    client_for(USER_B).post("/api/cohorts/join", json={"code": code})
    a = client_for(USER_A)
    report = a.get(f"/api/cohorts/{cid}/report").json()
    member = next(m for m in report["members"] if m["role"] == "member")
    admin = next(m for m in report["members"] if m["role"] == "admin")
    assert a.delete(f"/api/cohorts/{cid}/members/{admin['id']}").status_code == 400
    assert a.delete(f"/api/cohorts/{cid}/members/{member['id']}").status_code == 204
    new = a.post(f"/api/cohorts/{cid}/rotate-code").json()["invite_code"]
    assert new != code
    assert client_for(USER_B).post("/api/cohorts/join", json={"code": code}).status_code == 404
    assert client_for(USER_A).delete(f"/api/cohorts/{cid}").status_code == 204


def test_export_includes_the_new_tables(client_for):
    from app.routers.account import USER_TABLES

    names = {t for t, _ in USER_TABLES}
    assert {"public_profiles", "calendar_feeds", "reminder_prefs", "referral_codes", "cohort_members", "cohort_snapshots"} <= names


# ── response headers ────────────────────────────────────────────────────────
def test_api_responses_carry_security_headers_and_are_not_cached(client_for):
    res = client_for(USER_A).get("/api/me")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["referrer-policy"] == "no-referrer"
    assert res.headers["cache-control"] == "no-store"


def test_the_calendar_feed_keeps_its_own_cache_policy(client_for):
    c = client_for(USER_A)
    token = c.post("/api/calendar/feed").json()["token"]
    assert c.get(f"/api/calendar/feed/{token}.ics").headers["cache-control"].startswith("private")
