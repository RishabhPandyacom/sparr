from datetime import datetime, timezone

from app.engines.ics import Calendar, escape, fold

NOW = datetime(2027, 1, 1, tzinfo=timezone.utc)


def test_escape_commas_semicolons_backslashes_and_newlines():
    assert escape("a, b; c\\d\ne") == "a\\, b\\; c\\\\d\\ne"


def test_fold_keeps_lines_within_75_octets_and_round_trips():
    line = "SUMMARY:" + "é" * 120
    parts = fold(line)
    assert all(len(p.encode()) <= 75 for p in parts)
    assert "".join(p[1:] if i else p for i, p in enumerate(parts)) == line


def test_interview_is_timed_in_utc_with_stable_uid():
    cal = Calendar(now=NOW)
    cal.interview({"id": "e1", "title": "Panel", "occurs_at": "2027-01-20T14:30:00+11:00"}, {"company": "Tidewater"})
    text = cal.render()
    assert "UID:interview-e1@sparr" in text
    assert "DTSTART:20270120T033000Z" in text and "DTEND:20270120T043000Z" in text
    assert "SUMMARY:Panel · Tidewater" in text


def test_bad_dates_are_skipped_rather_than_breaking_the_feed():
    cal = Calendar(now=NOW)
    cal.interview({"id": "e1", "title": "x", "occurs_at": "not a date"}, None)
    cal.deadline({"id": "j1", "company": "A", "role": "B", "deadline": "31/12/2027"})
    cal.task({"id": "t1", "title": "x", "due_on": None, "done_at": None}, None)
    assert "BEGIN:VEVENT" not in cal.render()


def test_all_day_events_end_the_next_day_and_do_not_block_time():
    cal = Calendar(now=NOW)
    cal.deadline({"id": "j1", "company": "Tidewater", "role": "Analyst", "deadline": "2027-01-31"})
    text = cal.render()
    assert "DTSTART;VALUE=DATE:20270131" in text and "DTEND;VALUE=DATE:20270201" in text
    assert "TRANSP:TRANSPARENT" in text


def test_calendar_has_required_properties_and_crlf():
    text = Calendar(name="My, search", now=NOW).render()
    assert text.startswith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")
    assert "PRODID:" in text and "X-WR-CALNAME:My\\, search" in text
    assert "\n" not in text.replace("\r\n", "")
