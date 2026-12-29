import re
from pathlib import Path

import httpx
from conftest import USER_A, USER_B

from app.config import Settings, get_settings
from app.main import app
from app.routers.account import SESSION_TABLES, USER_TABLES

RESUME = {
    "target_role": "Data Analyst",
    "key_skills": "Python, SQL, Excel, Tableau",
    "experience": "Built dashboards in Tableau that cut reporting time by 40% for a team of 12 analysts.",
    "years_experience": 2,
}
SALARY = {"current_offer": 85000, "target_salary": 95000, "location": "Melbourne", "currency": "AUD", "strategy": "data_driven"}


def test_health_is_public(client_for):
    res = client_for(USER_A).get("/api/health")
    assert res.status_code == 200 and res.json()["status"] == "ok"


def test_unauthenticated_requests_are_rejected():
    from fastapi.testclient import TestClient
    from app.main import app

    app.dependency_overrides.clear()
    res = TestClient(app).get("/api/career-plans")
    assert res.status_code == 401


def test_full_journey_saves_each_step_then_generates(client_for, db):
    c = client_for(USER_A)
    plan = c.post("/api/career-plans", json={"title": "Grad plan"}).json()
    assert plan["status"] == "draft" and plan["current_step"] == 1

    r1 = c.put(f"/api/career-plans/{plan['id']}/resume", json=RESUME)
    assert r1.status_code == 200 and r1.json()["current_step"] == 2
    assert db.tables["career_plans"][0]["resume_data"]["target_role"] == "Data Analyst"

    r2 = c.put(f"/api/career-plans/{plan['id']}/salary", json=SALARY)
    assert r2.status_code == 200 and r2.json()["current_step"] == 3

    done = c.post(f"/api/career-plans/{plan['id']}/generate").json()
    assert done["status"] == "complete"
    assert 0 <= done["readiness_score"] <= 100
    assert done["plan"]["method"] == "rule-based"
    assert done["plan"]["steps"] and done["plan"]["disclaimer"]
    assert len(done["plan"]["script"]["lines"]) == 6

    latest = c.get("/api/career-plans/latest").json()
    assert latest["id"] == plan["id"]


def test_salary_step_requires_resume_first(client_for):
    c = client_for(USER_A)
    plan = c.post("/api/career-plans", json={}).json()
    res = c.put(f"/api/career-plans/{plan['id']}/salary", json=SALARY)
    assert res.status_code == 409


def test_generate_requires_both_steps(client_for):
    c = client_for(USER_A)
    plan = c.post("/api/career-plans", json={}).json()
    res = c.post(f"/api/career-plans/{plan['id']}/generate")
    assert res.status_code == 409 and "résumé" in res.json()["detail"]


def test_editing_an_earlier_step_invalidates_the_generated_plan(client_for):
    c = client_for(USER_A)
    plan = c.post("/api/career-plans", json={}).json()
    c.put(f"/api/career-plans/{plan['id']}/resume", json=RESUME)
    c.put(f"/api/career-plans/{plan['id']}/salary", json=SALARY)
    c.post(f"/api/career-plans/{plan['id']}/generate")
    edited = c.put(f"/api/career-plans/{plan['id']}/resume", json={**RESUME, "years_experience": 5}).json()
    assert edited["plan"] is None and edited["status"] == "draft"


def test_users_cannot_read_or_change_each_others_plans(client_for):
    a = client_for(USER_A)
    plan = a.post("/api/career-plans", json={}).json()
    b = client_for(USER_B)
    assert b.get(f"/api/career-plans/{plan['id']}").status_code == 404
    assert b.put(f"/api/career-plans/{plan['id']}/resume", json=RESUME).status_code == 404
    assert b.delete(f"/api/career-plans/{plan['id']}").status_code == 404
    assert b.get("/api/career-plans").json() == []


def test_validation_returns_a_friendly_message(client_for):
    c = client_for(USER_A)
    plan = c.post("/api/career-plans", json={}).json()
    res = c.put(f"/api/career-plans/{plan['id']}/resume", json={**RESUME, "experience": "too short"})
    body = res.json()
    assert res.status_code == 422
    assert "experience" in body["fields"] and body["detail"]


def test_stateless_tools(client_for):
    c = client_for(USER_A)
    est = c.post("/api/salary/estimate", json={"role": "UX Designer", "location": "Sydney", "experience_years": 2, "currency": "AUD", "target_salary": 90000}).json()
    assert est["estimate"]["low"] < est["estimate"]["high"]
    assert len(est["script"]["lines"]) == 6
    ready = c.post("/api/resume/readiness", json={"target_role": "Data Analyst", "key_skills": "SQL"}).json()
    assert 0 <= ready["score"] <= 100


def test_applications_crud_and_isolation(client_for):
    a = client_for(USER_A)
    created = a.post("/api/applications", json={"company": "Atlassian", "role": "Data Analyst", "status": "applied"}).json()
    assert a.patch(f"/api/applications/{created['id']}", json={"status": "interviewing"}).json()["status"] == "interviewing"
    assert len(a.get("/api/applications").json()) == 1
    b = client_for(USER_B)
    assert b.patch(f"/api/applications/{created['id']}", json={"status": "offer"}).status_code == 404
    assert b.delete(f"/api/applications/{created['id']}").status_code == 404
    a = client_for(USER_A)  # overrides are per-app, so switch back to user A explicitly
    assert a.delete(f"/api/applications/{created['id']}").status_code == 204
    assert a.get("/api/applications").json() == []


def test_application_rejects_bad_link(client_for):
    res = client_for(USER_A).post("/api/applications", json={"company": "X", "role": "Y", "job_url": "javascript:alert(1)"})
    assert res.status_code == 422


def test_export_contains_only_the_users_rows(client_for):
    a = client_for(USER_A)
    a.post("/api/career-plans", json={"title": "A plan"})
    b = client_for(USER_B)
    b.post("/api/career-plans", json={"title": "B plan"})
    exported = client_for(USER_A).get("/api/me/export")
    assert exported.status_code == 200
    data = exported.json()
    assert [p["title"] for p in data["career_plans"]] == ["A plan"]
    assert "attachment" in exported.headers["content-disposition"]


def test_account_deletion_requires_the_exact_confirmation(client_for):
    c = client_for(USER_A)
    assert c.request("DELETE", "/api/me", json={"confirm": "yes"}).status_code == 422


# ------------------------------------------------------------ job workspace


def _job(c, **extra):
    return c.post("/api/applications", json={"company": "Atlassian", "role": "Data Analyst", **extra}).json()


def test_creating_a_job_logs_it_and_applied_sets_the_date(client_for):
    a = client_for(USER_A)
    job = _job(a, status="applied")
    assert job["applied_on"]  # filled in automatically
    detail = a.get(f"/api/applications/{job['id']}").json()
    assert [e["kind"] for e in detail["events"]] == ["created"]
    assert detail["events"][0]["title"] == "Added to Applied"


def test_status_change_and_edits_are_logged(client_for):
    a = client_for(USER_A)
    job = _job(a)
    a.patch(f"/api/applications/{job['id']}", json={"status": "interviewing", "deadline": "2027-01-10"})
    kinds = sorted(e["kind"] for e in a.get(f"/api/applications/{job['id']}").json()["events"])
    assert kinds == ["created", "edit", "status"]
    status = next(e for e in a.get(f"/api/applications/{job['id']}").json()["events"] if e["kind"] == "status")
    assert status["title"] == "Moved from Wishlist to Interviewing"
    # Re-sending the same value logs nothing new.
    a.patch(f"/api/applications/{job['id']}", json={"status": "interviewing"})
    assert len(a.get(f"/api/applications/{job['id']}").json()["events"]) == 3


def test_salary_range_is_checked_against_the_stored_value(client_for):
    a = client_for(USER_A)
    job = _job(a, salary_min=80000, salary_max=95000, currency="AUD")
    assert a.patch(f"/api/applications/{job['id']}", json={"salary_min": 99000}).status_code == 422
    assert a.patch(f"/api/applications/{job['id']}", json={"salary_min": 85000}).status_code == 200


def test_tags_are_normalised_and_validated(client_for):
    a = client_for(USER_A)
    assert _job(a, tags=["SQL", "sql", "Grad program"])["tags"] == ["sql", "grad program"]
    bad = a.post("/api/applications", json={"company": "X", "role": "Y", "tags": ["<script>"]})
    assert bad.status_code == 422


def test_rounds_and_notes_can_be_edited_but_history_cannot(client_for):
    a = client_for(USER_A)
    job = _job(a)
    rnd = a.post(
        f"/api/applications/{job['id']}/events",
        json={"kind": "interview", "title": "Phone screen", "occurs_at": "2027-01-05T10:00:00Z", "meta": {"format": "phone"}},
    ).json()
    assert a.patch(f"/api/applications/{job['id']}/events/{rnd['id']}", json={"title": "Recruiter call"}).status_code == 200
    created = next(e for e in a.get(f"/api/applications/{job['id']}").json()["events"] if e["kind"] == "created")
    assert a.delete(f"/api/applications/{job['id']}/events/{created['id']}").status_code == 400
    assert a.post(f"/api/applications/{job['id']}/events", json={"kind": "status", "title": "x"}).status_code == 422
    assert a.post(f"/api/applications/{job['id']}/events", json={"kind": "note", "title": "x", "occurs_at": "soon"}).status_code == 422
    assert a.delete(f"/api/applications/{job['id']}/events/{rnd['id']}").status_code == 204


def test_users_cannot_touch_each_others_jobs_events_or_tasks(client_for):
    a = client_for(USER_A)
    job = _job(a)
    task = a.post("/api/tasks", json={"title": "Email recruiter", "application_id": job["id"]}).json()
    b = client_for(USER_B)
    assert b.get(f"/api/applications/{job['id']}").status_code == 404
    # A foreign key alone would let B attach rows to A's job; the API refuses.
    assert b.post(f"/api/applications/{job['id']}/events", json={"kind": "note", "title": "hi"}).status_code == 404
    assert b.post("/api/tasks", json={"title": "x", "application_id": job["id"]}).status_code == 404
    assert b.patch(f"/api/tasks/{task['id']}", json={"done": True}).status_code == 404
    assert b.get("/api/agenda").json() == {"interviews": [], "tasks": [], "deadlines": []}


def test_completing_a_job_task_logs_it_once_and_agenda_hides_it(client_for):
    a = client_for(USER_A)
    job = _job(a, deadline="2027-02-01")
    task = a.post("/api/tasks", json={"title": "Tailor résumé", "application_id": job["id"], "due_on": "2027-01-03"}).json()
    a.post("/api/tasks", json={"title": "Update LinkedIn"})  # a task with no job
    agenda = a.get("/api/agenda").json()
    assert {t["title"] for t in agenda["tasks"]} == {"Tailor résumé", "Update LinkedIn"}
    assert agenda["tasks"][0]["job"]["company"] == "Atlassian"
    assert agenda["deadlines"][0]["date"] == "2027-02-01"
    a.patch(f"/api/tasks/{task['id']}", json={"done": True})
    a.patch(f"/api/tasks/{task['id']}", json={"done": True})
    events = a.get(f"/api/applications/{job['id']}").json()["events"]
    assert [e["title"] for e in events if e["kind"] == "task"] == ["Done: Tailor résumé"]
    assert [t["title"] for t in a.get("/api/agenda").json()["tasks"]] == ["Update LinkedIn"]
    undone = a.patch(f"/api/tasks/{task['id']}", json={"done": False}).json()
    assert undone["done_at"] is None


def test_saved_views(client_for):
    a = client_for(USER_A)
    v = a.post("/api/views", json={"name": "Remote, applied", "query": "?status=applied&mode=remote"}).json()
    assert v["query"] == "status=applied&mode=remote"
    assert [x["name"] for x in a.get("/api/views").json()] == ["Remote, applied"]
    assert client_for(USER_B).delete(f"/api/views/{v['id']}").status_code == 404
    assert client_for(USER_A).delete(f"/api/views/{v['id']}").status_code == 204


def test_export_includes_the_job_workspace(client_for):
    a = client_for(USER_A)
    job = _job(a)
    a.post("/api/tasks", json={"title": "Follow up", "application_id": job["id"]})
    data = a.get("/api/me/export").json()
    assert len(data["application_events"]) == 1 and len(data["application_tasks"]) == 1


def test_public_salary_estimate_needs_no_account_and_is_rate_limited():
    from fastapi.testclient import TestClient

    from app.main import app
    from app.routers import tools

    app.dependency_overrides.clear()
    tools.public_limiter.hits.clear()
    c = TestClient(app)
    body = {"role": "Data Analyst", "location": "Melbourne", "experience_years": 1, "currency": "AUD"}
    r = c.post("/api/public/salary-estimate", json=body)
    assert r.status_code == 200
    data = r.json()
    assert data["estimate"]["low"] < data["estimate"]["mid"] < data["estimate"]["high"]
    assert len(data["script"]["lines"]) == 6
    # The signed-in route still refuses anonymous callers.
    assert c.post("/api/salary/estimate", json=body).status_code == 401
    assert c.post("/api/public/salary-estimate", json={"role": "x", "location": "y"}).status_code == 422

    for _ in range(tools.public_limiter.limit):
        c.post("/api/public/salary-estimate", json=body)
    limited = c.post("/api/public/salary-estimate", json=body)
    assert limited.status_code == 429
    # Another client is unaffected.
    other = c.post("/api/public/salary-estimate", json=body, headers={"x-forwarded-for": "203.0.113.9"})
    assert other.status_code == 200
    tools.public_limiter.hits.clear()


def test_rate_limiter_window_slides():
    from app.routers.tools import RateLimiter

    rl = RateLimiter(limit=2, window_s=10)
    assert rl.allow("a", now=0) and rl.allow("a", now=1)
    assert not rl.allow("a", now=2)
    assert rl.allow("a", now=11.5)


def test_story_bank_crud_validation_and_isolation(client_for):
    a = client_for(USER_A)
    job = _job(a)
    s = a.post("/api/stories", json={"title": "Report rebuild", "action": "I rewrote it in SQL.", "competencies": ["problem-solving", "problem-solving"], "application_id": job["id"]})
    assert s.status_code == 201
    story = s.json()
    assert story["competencies"] == ["problem-solving"]
    assert a.post("/api/stories", json={"title": "x", "competencies": ["charisma"]}).status_code == 422
    assert a.post("/api/stories", json={"title": ""}).status_code == 422

    upd = a.patch(f"/api/stories/{story['id']}", json={"result": "Now 40 minutes.\nUsed weekly."})
    assert upd.status_code == 200 and upd.json()["result"] == "Now 40 minutes.\nUsed weekly."

    # B can't see, edit, delete, or link to A's job or story.
    b = client_for(USER_B)
    assert b.get("/api/stories").json() == []
    assert b.patch(f"/api/stories/{story['id']}", json={"title": "mine"}).status_code == 404
    assert b.delete(f"/api/stories/{story['id']}").status_code == 404
    assert b.post("/api/stories", json={"title": "t", "application_id": job["id"]}).status_code == 404
    assert b.post("/api/practice-attempts", json={"question_id": "team-1", "question_text": "Q", "mode": "typed", "score": 50, "story_id": story["id"]}).status_code == 404

    a = client_for(USER_A)
    assert a.delete(f"/api/stories/{story['id']}").status_code == 204
    assert a.get("/api/stories").json() == []


def test_practice_attempts(client_for):
    a = client_for(USER_A)
    body = {"question_id": "team-1", "question_text": "Tell me about a team.", "competency": "teamwork", "mode": "spoken", "answer_text": "I did it.", "duration_seconds": 75, "score": 64, "metrics": {"wpm": 140}}
    r = a.post("/api/practice-attempts", json=body)
    assert r.status_code == 201
    assert a.post("/api/practice-attempts", json={**body, "score": 101}).status_code == 422
    assert a.post("/api/practice-attempts", json={**body, "mode": "sung"}).status_code == 422
    assert a.post("/api/practice-attempts", json={**body, "metrics": {"x": "y" * 5000}}).status_code == 422
    listed = a.get("/api/practice-attempts").json()
    assert len(listed) == 1 and listed[0]["score"] == 64
    assert a.delete(f"/api/practice-attempts/{listed[0]['id']}").status_code == 204


# ── Network, offers, insights (phase 6) ──────────────────────────────────────


def test_contacts_crud_touches_and_follow_up_reset(client_for):
    a = client_for(USER_A)
    c = a.post("/api/contacts", json={"name": " Priya Shah ", "relationship": "recruiter", "email": "priya@example.com", "follow_up_on": "2026-12-10", "tags": ["Atlas", "atlas"]})
    assert c.status_code == 201
    contact = c.json()
    assert contact["name"] == "Priya Shah" and contact["tags"] == ["atlas"]
    assert a.post("/api/contacts", json={"name": "X", "email": "not-an-email"}).status_code == 422
    assert a.post("/api/contacts", json={"name": "X", "relationship": "boss"}).status_code == 422
    assert a.post("/api/contacts", json={"name": "X", "linkedin_url": "javascript:alert(1)"}).status_code == 422

    # A note never counts as the follow-up; a conversation on or after the date clears it.
    note = a.post(f"/api/contacts/{contact['id']}/touches", json={"kind": "note", "direction": "out", "summary": "Prefers email", "occurs_on": "2026-12-12"}).json()
    assert note["direction"] is None
    assert a.get(f"/api/contacts/{contact['id']}").json()["contact"]["follow_up_on"] == "2026-12-10"
    msg = a.post(f"/api/contacts/{contact['id']}/touches", json={"kind": "email", "summary": "Sent CV", "occurs_on": "2026-12-12"}).json()
    assert msg["direction"] == "out"
    detail = a.get(f"/api/contacts/{contact['id']}").json()
    assert detail["contact"]["follow_up_on"] is None and len(detail["touches"]) == 2
    a.post(f"/api/contacts/{contact['id']}/touches", json={"kind": "call", "direction": "in", "follow_up_on": "2027-01-05"})
    assert a.get(f"/api/contacts/{contact['id']}").json()["contact"]["follow_up_on"] == "2027-01-05"

    assert a.patch(f"/api/contacts/{contact['id']}", json={"cadence_days": 10, "archived": True}).json()["cadence_days"] == 10
    assert a.patch(f"/api/contacts/{contact['id']}", json={"name": None}).status_code == 422
    assert a.delete(f"/api/contacts/{contact['id']}/touches/{note['id']}").status_code == 204
    net = a.get("/api/contacts").json()
    assert len(net["contacts"]) == 1 and len(net["touches"]) == 2
    assert a.delete(f"/api/contacts/{contact['id']}").status_code == 204
    assert a.get("/api/contacts").json() == {"contacts": [], "touches": [], "links": []}


def test_contacts_link_to_jobs_and_stay_private(client_for):
    a = client_for(USER_A)
    job = _job(a)
    contact = a.post("/api/contacts", json={"name": "Sam Lee"}).json()
    link = a.post(f"/api/applications/{job['id']}/contacts", json={"contact_id": contact["id"], "role": "referrer"})
    assert link.status_code == 201
    again = a.post(f"/api/applications/{job['id']}/contacts", json={"contact_id": contact["id"], "role": "interviewer"})
    assert again.json()["role"] == "interviewer"
    listed = a.get(f"/api/applications/{job['id']}/contacts").json()
    assert len(listed) == 1 and listed[0]["contact"]["name"] == "Sam Lee"
    t = a.post(f"/api/contacts/{contact['id']}/touches", json={"kind": "referral_ask", "application_id": job["id"]})
    assert t.status_code == 201

    b = client_for(USER_B)
    assert b.get(f"/api/contacts/{contact['id']}").status_code == 404
    assert b.patch(f"/api/contacts/{contact['id']}", json={"name": "Mine"}).status_code == 404
    assert b.post(f"/api/contacts/{contact['id']}/touches", json={"kind": "call"}).status_code == 404
    assert b.get(f"/api/applications/{job['id']}/contacts").status_code == 404
    own = b.post("/api/contacts", json={"name": "B's contact"}).json()
    # B can't attach their contact to A's job, or log a touch against A's job.
    assert b.post(f"/api/applications/{job['id']}/contacts", json={"contact_id": own["id"]}).status_code == 404
    assert b.post(f"/api/contacts/{own['id']}/touches", json={"kind": "call", "application_id": job["id"]}).status_code == 404
    assert b.get("/api/contacts").json()["contacts"][0]["name"] == "B's contact"
    assert b.delete(f"/api/applications/{job['id']}/contacts/{contact['id']}").status_code == 404


def test_offers_default_from_the_job_and_move_it_to_offer(client_for):
    a = client_for(USER_A)
    job = _job(a, status="interviewing", currency="USD")
    res = a.post("/api/offers", json={"application_id": job["id"], "base_salary": 95000, "ratings": {"growth": 4}})
    assert res.status_code == 201
    offer = res.json()
    assert (offer["company"], offer["role"], offer["currency"], offer["status"]) == ("Atlassian", "Data Analyst", "USD", "pending")
    after = a.get(f"/api/applications/{job['id']}").json()
    assert after["application"]["status"] == "offer"
    assert any(e["kind"] == "status" and e["meta"]["to"] == "offer" for e in after["events"])

    assert a.post("/api/offers", json={"base_salary": 1}).status_code == 422
    assert a.post("/api/offers", json={"company": "K", "role": "R", "ratings": {"growth": 9}}).status_code == 422
    assert a.post("/api/offers", json={"company": "K", "role": "R", "ratings": {"vibes": 3}}).status_code == 422
    assert a.post("/api/offers", json={"company": "K", "role": "R", "currency": "aud"}).status_code == 422
    assert a.post("/api/offers", json={"company": "Kite", "role": "Analyst"}).json()["currency"] == "AUD"

    upd = a.patch(f"/api/offers/{offer['id']}", json={"status": "negotiating", "bonus": 5000})
    assert upd.status_code == 200 and upd.json()["bonus"] == 5000
    assert a.patch(f"/api/offers/{offer['id']}", json={"company": None}).status_code == 422
    assert len(a.get("/api/offers").json()) == 2

    b = client_for(USER_B)
    assert b.get("/api/offers").json() == []
    assert b.patch(f"/api/offers/{offer['id']}", json={"bonus": 1}).status_code == 404
    assert b.delete(f"/api/offers/{offer['id']}").status_code == 404
    assert b.post("/api/offers", json={"application_id": job["id"]}).status_code == 404


def test_insights_returns_only_the_callers_trimmed_rows(client_for):
    a = client_for(USER_A)
    job = _job(a, status="applied", job_description="secret text")
    a.patch(f"/api/applications/{job['id']}", json={"status": "interviewing"})
    a.post(f"/api/applications/{job['id']}/events", json={"kind": "note", "title": "private note"})
    a.post("/api/tasks", json={"title": "Prep"})
    data = a.get("/api/insights").json()
    assert set(data) == {"applications", "events", "touches", "practice", "open_tasks"}
    assert "job_description" not in data["applications"][0]
    assert {e["kind"] for e in data["events"]} == {"status"}
    assert len(data["open_tasks"]) == 1

    b = client_for(USER_B)
    assert b.get("/api/insights").json()["applications"] == []


# ------------------------------------------------------------ data rights


def test_export_covers_every_user_table_in_the_schema():
    migrations = Path(__file__).resolve().parents[2] / "supabase" / "migrations"
    sql = "".join(path.read_text() for path in sorted(migrations.glob("*.sql")))
    tables = set(re.findall(r"create table (?:if not exists )?public\.(\w+)", sql))
    exported = {table for table, _ in USER_TABLES} | set(SESSION_TABLES)
    # Shared catalogues, which hold nothing about a person.
    assert tables - exported == {"resume_templates", "subscription_plans"}


def test_export_includes_rows_owned_indirectly(client_for, db):
    db.tables = {
        "interview_sessions": [{"id": "s-a", "user_id": USER_A.id}, {"id": "s-b", "user_id": USER_B.id}],
        "interview_questions": [{"id": "q-a", "session_id": "s-a"}, {"id": "q-b", "session_id": "s-b"}],
        "interview_answers": [{"id": "n-a", "session_id": "s-a"}],
        "coding_submissions": [{"id": "c-a", "session_id": "s-a"}],
        "cohorts": [{"id": "k-a", "created_by": USER_A.id}],
        "waitlist_signups": [{"id": "w-a", "user_id": USER_A.id}],
        "referrals": [
            {"id": "r-1", "referrer_id": USER_A.id, "referred_id": USER_B.id},
            {"id": "r-2", "referrer_id": "user-c", "referred_id": USER_A.id},
        ],
    }
    data = client_for(USER_A).get("/api/me/export").json()
    assert [row["id"] for row in data["interview_questions"]] == ["q-a"]
    assert [row["id"] for row in data["referrals"]] == ["r-1", "r-2"]
    for table in ("interview_answers", "coding_submissions", "cohorts", "waitlist_signups"):
        assert len(data[table]) == 1, table


def test_account_deletion_removes_the_waitlist_entry_first(client_for, db, monkeypatch):
    db.tables["waitlist_signups"] = [
        {"id": "w-a", "user_id": USER_A.id, "email": USER_A.email},
        {"id": "w-b", "user_id": USER_B.id, "email": USER_B.email},
    ]
    left_when_account_deleted = []

    class FakeAuth:
        def __init__(self, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def delete(self, url, **kwargs):
            left_when_account_deleted.extend(row["id"] for row in db.tables["waitlist_signups"])
            return httpx.Response(200)

    c = client_for(USER_A)
    app.dependency_overrides[get_settings] = lambda: Settings("http://supabase.test", "anon", "service")
    monkeypatch.setattr(httpx, "AsyncClient", FakeAuth)
    assert c.request("DELETE", "/api/me", json={"confirm": "DELETE MY ACCOUNT"}).status_code == 204
    assert left_when_account_deleted == ["w-b"]
