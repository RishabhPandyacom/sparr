/**
 * The relationship engine behind /dashboard/network.
 *
 * Everything here is derived from what the user logged: when they last spoke to
 * someone, who reached out to whom, and how often they want to keep in touch.
 * No contact is ever scored on data we do not have, and nothing is guessed
 * about a person.
 */
import { daysUntil } from "@/lib/jobs/dates";

export type Relationship =
  | "recruiter"
  | "hiring_manager"
  | "referral"
  | "alumni"
  | "peer"
  | "mentor"
  | "other";

export type TouchKind = "message" | "email" | "call" | "meeting" | "coffee" | "referral_ask" | "note";
export type Direction = "out" | "in";

export type ContactLike = {
  id: string;
  name: string;
  company: string | null;
  relationship: Relationship;
  cadence_days: number | null;
  follow_up_on: string | null;
  archived?: boolean;
  created_at: string;
};

export type TouchLike = {
  contact_id: string;
  kind: TouchKind;
  direction: Direction | null;
  occurs_on: string;
};

export const RELATIONSHIPS: { value: Relationship; label: string; cadence: number; hint: string }[] = [
  { value: "recruiter", label: "Recruiter", cadence: 7, hint: "Weekly while a process is live" },
  { value: "hiring_manager", label: "Hiring manager", cadence: 7, hint: "Short, polite, weekly at most" },
  { value: "referral", label: "Referrer", cadence: 14, hint: "Update them every couple of weeks" },
  { value: "alumni", label: "Alumni", cadence: 30, hint: "A monthly check-in keeps it warm" },
  { value: "peer", label: "Peer", cadence: 30, hint: "Monthly is plenty" },
  { value: "mentor", label: "Mentor", cadence: 45, hint: "Every six weeks or so, with news" },
  { value: "other", label: "Other", cadence: 30, hint: "Monthly by default" },
];

export const TOUCH_KINDS: { value: TouchKind; label: string }[] = [
  { value: "message", label: "Message" },
  { value: "email", label: "Email" },
  { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" },
  { value: "coffee", label: "Coffee chat" },
  { value: "referral_ask", label: "Referral ask" },
  { value: "note", label: "Note" },
];

export const relationshipLabel = (r: Relationship) => RELATIONSHIPS.find((x) => x.value === r)?.label ?? r;
export const touchLabel = (k: TouchKind) => TOUCH_KINDS.find((x) => x.value === k)?.label ?? k;

export function defaultCadence(r: Relationship) {
  return RELATIONSHIPS.find((x) => x.value === r)?.cadence ?? 30;
}

export function cadenceFor(c: Pick<ContactLike, "relationship" | "cadence_days">) {
  return c.cadence_days && c.cadence_days > 0 ? c.cadence_days : defaultCadence(c.relationship);
}

export function addDays(ymd: string, n: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Touches that count as contact (a private note is not a conversation). */
const isConversation = (t: TouchLike) => t.kind !== "note";

export function sortTouches<T extends TouchLike>(touches: T[]) {
  return [...touches].sort((a, b) => (a.occurs_on < b.occurs_on ? 1 : a.occurs_on > b.occurs_on ? -1 : 0));
}

export function lastTouch<T extends TouchLike>(touches: T[]): T | null {
  return sortTouches(touches.filter(isConversation))[0] ?? null;
}

export type Warmth = "hot" | "warm" | "cool" | "cold";

export const WARMTH: Record<Warmth, { label: string; tone: string; why: string }> = {
  hot: { label: "Active", tone: "mint", why: "They replied in the last two weeks" },
  warm: { label: "Warm", tone: "sky", why: "You have spoken in the last six weeks" },
  cool: { label: "Cooling", tone: "butter", why: "Nothing in six weeks to three months" },
  cold: { label: "Cold", tone: "paper", why: "No conversation logged in three months" },
};

/**
 * How live the relationship is, from logged conversations only.
 * A reply from them counts for more than a message from you.
 */
export function warmth(touches: TouchLike[], today: string): Warmth {
  const talk = touches.filter(isConversation);
  const ago = (t: TouchLike) => -daysUntil(t.occurs_on, today);
  if (talk.some((t) => t.direction === "in" && ago(t) <= 14)) return "hot";
  if (talk.some((t) => ago(t) <= 42)) return "warm";
  if (talk.some((t) => ago(t) <= 90)) return "cool";
  return "cold";
}

/** True when your last message has had no reply after `days` days. */
export function awaitingReply(touches: TouchLike[], today: string, days = 5) {
  const last = lastTouch(touches);
  if (!last || last.direction !== "out") return false;
  return -daysUntil(last.occurs_on, today) >= days;
}

export type FollowUpStatus = "overdue" | "today" | "soon" | "later";

export type FollowUp = {
  due: string;
  status: FollowUpStatus;
  reason: string;
  /** Days from today; negative when overdue. */
  inDays: number;
};

/**
 * When to get back in touch, and why.
 * A date the user set wins; otherwise the last conversation plus the cadence;
 * a contact never spoken to is due from the day they were added.
 */
export function nextFollowUp(c: ContactLike, touches: TouchLike[], today: string): FollowUp | null {
  if (c.archived) return null;
  const cadence = cadenceFor(c);
  let due: string;
  let reason: string;
  const last = lastTouch(touches);
  if (c.follow_up_on) {
    due = c.follow_up_on;
    reason = "You set this date";
  } else if (last) {
    due = addDays(last.occurs_on, cadence);
    reason =
      last.direction === "out"
        ? `No reply logged ${cadence} days after your last message`
        : `${cadence}-day cadence since you last spoke`;
  } else {
    due = c.created_at.slice(0, 10);
    reason = "Not contacted yet";
  }
  const inDays = daysUntil(due, today);
  const status: FollowUpStatus = inDays < 0 ? "overdue" : inDays === 0 ? "today" : inDays <= 3 ? "soon" : "later";
  return { due, status, reason, inDays };
}

export type DueContact<C extends ContactLike> = { contact: C; followUp: FollowUp };

/** Everyone due within `horizon` days, most overdue first. */
export function dueFollowUps<C extends ContactLike>(
  contacts: C[],
  touches: TouchLike[],
  today: string,
  horizon = 0,
): DueContact<C>[] {
  const by = groupTouches(touches);
  return contacts
    .map((contact) => ({ contact, followUp: nextFollowUp(contact, by.get(contact.id) ?? [], today) }))
    .filter((x): x is DueContact<C> => !!x.followUp && x.followUp.inDays <= horizon)
    .sort((a, b) => a.followUp.inDays - b.followUp.inDays || a.contact.name.localeCompare(b.contact.name));
}

export function groupTouches<T extends TouchLike>(touches: T[]) {
  const by = new Map<string, T[]>();
  for (const t of touches) {
    const list = by.get(t.contact_id) ?? [];
    list.push(t);
    by.set(t.contact_id, list);
  }
  return by;
}

export type NetworkSummary = {
  contacts: number;
  due: number;
  touchesThisWeek: number;
  /** Share of contacts you messaged who have replied at least once; null when nobody was messaged. */
  replyRate: number | null;
  referralAsks: number;
  byWarmth: Record<Warmth, number>;
};

export function networkSummary(contacts: ContactLike[], touches: TouchLike[], today: string): NetworkSummary {
  const live = contacts.filter((c) => !c.archived);
  const by = groupTouches(touches);
  const byWarmth: Record<Warmth, number> = { hot: 0, warm: 0, cool: 0, cold: 0 };
  let messaged = 0;
  let replied = 0;
  for (const c of live) {
    const list = by.get(c.id) ?? [];
    byWarmth[warmth(list, today)] += 1;
    if (list.some((t) => t.direction === "out")) {
      messaged += 1;
      if (list.some((t) => t.direction === "in")) replied += 1;
    }
  }
  const weekAgo = addDays(today, -6);
  return {
    contacts: live.length,
    due: dueFollowUps(live, touches, today).length,
    touchesThisWeek: touches.filter((t) => isConversation(t) && t.occurs_on >= weekAgo && t.occurs_on <= today).length,
    replyRate: messaged ? replied / messaged : null,
    referralAsks: touches.filter((t) => t.kind === "referral_ask").length,
    byWarmth,
  };
}

// ── Outreach drafts ─────────────────────────────────────────────────────────

export type TemplateKind = "intro" | "informational" | "referral" | "follow_up" | "thank_you" | "reconnect";

export const TEMPLATES: { value: TemplateKind; label: string; when: string }[] = [
  { value: "intro", label: "First message", when: "Someone you have not spoken to" },
  { value: "informational", label: "Ask for a chat", when: "Fifteen minutes to learn about their work" },
  { value: "referral", label: "Ask for a referral", when: "After you have spoken at least once" },
  { value: "follow_up", label: "Polite follow-up", when: "No reply after a week" },
  { value: "thank_you", label: "Thank you", when: "Within a day of a chat or interview" },
  { value: "reconnect", label: "Reconnect", when: "Someone you have not spoken to in a while" },
];

export type DraftInput = {
  contactName: string;
  company?: string | null;
  myName?: string | null;
  /** The role being discussed, when the draft is about a specific job. */
  role?: string | null;
  jobCompany?: string | null;
};

export type Draft = { subject: string; body: string };

const first = (name: string) => name.trim().split(/\s+/)[0] || "[their name]";
const or = (v: string | null | undefined, prompt: string) => (v && v.trim() ? v.trim() : `[${prompt}]`);

/**
 * A short, honest message. Anything we do not know is a visible [prompt],
 * never a made-up detail: the user fills it in before sending.
 */
export function draftMessage(kind: TemplateKind, input: DraftInput): Draft {
  const name = first(input.contactName);
  const me = or(input.myName, "your name");
  const company = or(input.jobCompany ?? input.company, "their company");
  const role = or(input.role, "the role");
  const sign = `\n\nThanks,\n${me}`;
  switch (kind) {
    case "intro":
      return {
        subject: `Hello from ${me}`,
        body:
          `Hi ${name},\n\nI'm ${me}, [one line on who you are, e.g. a final-year student in …]. ` +
          `I came across your work at ${company} through [where you found them] and [the specific thing that caught your interest].\n\n` +
          `I'm exploring ${input.role ? `${role} roles` : "[the kind of role]"} and would value your perspective. ` +
          `No pressure at all if now isn't a good time.` +
          sign,
      };
    case "informational":
      return {
        subject: `15 minutes to learn about your work at ${company}?`,
        body:
          `Hi ${name},\n\nI'm ${me}, [one line on who you are]. I'd love to hear how you found your way into [their area] at ${company}.\n\n` +
          `Would you be open to a 15-minute call in the next couple of weeks? I'd come with a few specific questions, such as [one question you actually want answered].` +
          sign,
      };
    case "referral":
      return {
        subject: `${role} at ${company}`,
        body:
          `Hi ${name},\n\nThanks again for [what they did for you last time]. I've applied for / am about to apply for the ${role} position at ${company} ([link to the posting]).\n\n` +
          `I think it's a strong fit because [one or two concrete reasons from your experience]. ` +
          `Would you be comfortable referring me, or pointing me to the right person? I've attached my résumé, and I'm happy to send a short blurb you can forward.\n\n` +
          `Completely understand if it's not something you can do.` +
          sign,
      };
    case "follow_up":
      return {
        subject: `Following up${input.role ? `: ${role}` : ""}`,
        body:
          `Hi ${name},\n\nJust floating this back to the top of your inbox in case it got buried. ` +
          `[One line restating your ask, or a new piece of news that makes it worth replying to.]\n\n` +
          `If now isn't a good time, no worries at all.` +
          sign,
      };
    case "thank_you":
      return {
        subject: `Thank you${input.role ? ` — ${role}` : ""}`,
        body:
          `Hi ${name},\n\nThank you for your time [today / on the day]. I especially appreciated [one specific thing they said].\n\n` +
          `[One line on what you will do with it, or why it made you more excited about ${company}.]` +
          sign,
      };
    case "reconnect":
      return {
        subject: `It's been a while`,
        body:
          `Hi ${name},\n\nIt's been a while since we [where or how you last spoke]. ` +
          `I wanted to share a quick update: [one line of real news].\n\n` +
          `How are things going at ${company}? I'd love to hear what you're working on.` +
          sign,
      };
  }
}

/** Unfilled [prompts] left in a draft. */
export function openPrompts(text: string) {
  return [...text.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
}
