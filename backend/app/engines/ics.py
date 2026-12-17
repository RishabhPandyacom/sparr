"""iCalendar (RFC 5545) feed builder. Pure: rows in, text out.

Interviews are timed events; deadlines, task due dates, offer decision dates
and follow-ups are all-day events. UIDs are stable (`<kind>-<id>@sparr`) so a
calendar app updates an event in place instead of duplicating it.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

PRODID = "-//Sparr//Job search calendar//EN"


def escape(text: str) -> str:
    return (
        text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\r\n", "\n").replace("\r", "\n").replace("\n", "\\n")
    )


def fold(line: str) -> list[str]:
    """Fold to 75 octets per line (continuation lines start with one space)."""
    out: list[str] = []
    current = ""
    size = 0
    for ch in line:
        n = len(ch.encode())
        limit = 75 if not out else 74
        if size + n > limit:
            out.append(current)
            current, size = ch, n
        else:
            current += ch
            size += n
    out.append(current)
    return [out[0]] + [" " + part for part in out[1:]]


def _utc(value: str) -> datetime | None:
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None
    return dt.astimezone(timezone.utc) if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _day(value: str | None) -> date | None:
    try:
        return date.fromisoformat(str(value)[:10]) if value else None
    except ValueError:
        return None


def _stamp(dt: datetime) -> str:
    return dt.strftime("%Y%m%dT%H%M%SZ")


class Calendar:
    def __init__(self, name: str = "Sparr job search", now: datetime | None = None) -> None:
        self.name = name
        self.now = now or datetime.now(timezone.utc)
        self.events: list[list[str]] = []

    def _event(self, uid: str, summary: str, *, description: str | None, start: datetime | date, minutes: int | None) -> None:
        lines = ["BEGIN:VEVENT", f"UID:{uid}@sparr", f"DTSTAMP:{_stamp(self.now)}"]
        if isinstance(start, datetime):
            lines.append(f"DTSTART:{_stamp(start)}")
            lines.append(f"DTEND:{_stamp(start + timedelta(minutes=minutes or 60))}")
        else:
            lines.append(f"DTSTART;VALUE=DATE:{start.strftime('%Y%m%d')}")
            lines.append(f"DTEND;VALUE=DATE:{(start + timedelta(days=1)).strftime('%Y%m%d')}")
            lines.append("TRANSP:TRANSPARENT")
        lines.append(f"SUMMARY:{escape(summary)}")
        if description:
            lines.append(f"DESCRIPTION:{escape(description)}")
        lines.append("END:VEVENT")
        self.events.append(lines)

    def interview(self, event: dict, job: dict | None) -> None:
        start = _utc(event.get("occurs_at") or "")
        if not start:
            return
        who = f" · {job['company']}" if job else ""
        self._event(
            f"interview-{event['id']}", f"{event.get('title') or 'Interview'}{who}",
            description=event.get("body"), start=start, minutes=60,
        )

    def deadline(self, job: dict) -> None:
        day = _day(job.get("deadline"))
        if day:
            self._event(f"deadline-{job['id']}", f"Application due · {job['company']} ({job['role']})", description=None, start=day, minutes=None)

    def task(self, task: dict, job: dict | None) -> None:
        day = _day(task.get("due_on"))
        if day and not task.get("done_at"):
            label = f" ({job['company']})" if job else ""
            self._event(f"task-{task['id']}", f"{task['title']}{label}", description=None, start=day, minutes=None)

    def offer_decision(self, offer: dict) -> None:
        day = _day(offer.get("decide_by"))
        if day and offer.get("status") == "pending":
            self._event(f"offer-{offer['id']}", f"Decide on offer · {offer['company']}", description=None, start=day, minutes=None)

    def follow_up(self, contact: dict) -> None:
        day = _day(contact.get("follow_up_on"))
        if day and not contact.get("archived"):
            self._event(f"contact-{contact['id']}", f"Follow up with {contact['name']}", description=None, start=day, minutes=None)

    def render(self) -> str:
        head = [
            "BEGIN:VCALENDAR", "VERSION:2.0", f"PRODID:{PRODID}", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
            f"X-WR-CALNAME:{escape(self.name)}", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H",
        ]
        lines = head + [ln for ev in self.events for ln in ev] + ["END:VCALENDAR"]
        folded = [part for ln in lines for part in fold(ln)]
        return "\r\n".join(folded) + "\r\n"
