#!/usr/bin/env node
/**
 * mock-supabase — an in-memory stand-in for the parts of Supabase this app uses
 * (GoTrue auth + a PostgREST subset), for verifying the dashboard when Docker /
 * `supabase start` is unavailable.
 *
 * It is a TEST HARNESS, not a database: no RLS, no constraints, no persistence.
 * Both the Next.js app and the FastAPI backend can point at it, so the real
 * server code, server actions and Python engines all run end to end.
 *
 *   node scripts/mock-supabase.mjs [--port 54321] [--fixtures path.json]
 *
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321  (Next.js)
 *   SUPABASE_URL=http://127.0.0.1:54321              (backend)
 *
 * Demo login: demo@sparr.test / demo-password
 */
import http from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const PORT = Number(arg("port", 54321));
const FIXTURES = arg("fixtures", null);

/* ------------------------------------------------------------------ state */
const db = Object.create(null); // table -> rows[]
const users = new Map(); // id -> { id, email, password, user_metadata }
const tokens = new Map(); // access/refresh token -> user id

const table = (name) => (db[name] ??= []);
const now = () => new Date().toISOString();

/** Column defaults mirroring the migrations, for the columns the UI relies on. */
const DEFAULTS = {
  resumes: { title: "Untitled Resume", content: {}, is_primary: false, is_public: false, share_slug: null },
  cover_letters: { title: "Untitled Cover Letter" },
  interview_sessions: { status: "not_started", credits_consumed: 1 },
  interview_questions: { ai_generated: false },
  notifications: { type: "system", is_read: false, channel: "in_app" },
  applications: {
    status: "wishlist", job_description: null, work_mode: null, source: null, salary_min: null, salary_max: null,
    currency: null, deadline: null, priority: 0, tags: [], resume_id: null, cover_letter_id: null,
    job_url: null, location: null, notes: null, applied_on: null,
  },
  application_events: { body: null, meta: {} },
  application_tasks: { application_id: null, due_on: null, done_at: null },
  stories: { application_id: null, situation: "", task: "", action: "", result: "", competencies: [] },
  practice_attempts: { application_id: null, story_id: null, competency: null, duration_seconds: null, metrics: {} },
  contacts: {
    company: null, title: null, email: null, phone: null, linkedin_url: null, relationship: "other", how_met: null,
    cadence_days: null, follow_up_on: null, notes: null, tags: [], archived: false,
  },
  contact_touches: { application_id: null, direction: null, summary: "" },
  application_contacts: { role: "other" },
  offers: {
    application_id: null, currency: "AUD", base_salary: null, bonus: null, equity_total: null, vesting_years: null,
    sign_on: null, relocation: null, benefits_value: null, pto_days: null, work_mode: null, start_on: null,
    decide_by: null, status: "pending", ratings: {}, notes: null,
  },
  user_subscriptions: { status: "active" },
  public_profiles: { is_public: false, indexable: false, headline: null, about: null, location: null, skills: [], links: [], resume_id: null },
  reminder_prefs: { daily_digest: false, lead_days: 2, include_followups: true },
  cohorts: { school: null },
  cohort_members: { role: "member", share_progress: false },
  cohort_snapshots: {
    display_name: "", wishlist: 0, applied: 0, interviewing: 0, offer: 0, rejected: 0, accepted: 0,
    interviews_30d: 0, practice_30d: 0, last_active_on: null,
  },
};

function insertRow(name, row) {
  const full = {
    id: randomUUID(),
    created_at: now(),
    updated_at: now(),
    ...structuredClone(DEFAULTS[name] ?? {}),
    ...row,
  };
  if (name === "application_events") full.occurs_at ??= full.created_at;
  if (name === "cohort_members") full.joined_at ??= full.created_at;
  table(name).push(full);
  return full;
}

function seedPlans() {
  const plans = [
    ["free", "Free", 0, 3, 0],
    ["pro", "Pro", 1900, 30, 1],
    ["premium", "Premium", 4900, -1, 2],
  ];
  for (const [slug, name, price_cents, credits, sort_order] of plans) {
    insertRow("subscription_plans", {
      slug,
      name,
      price_cents,
      billing_interval: "month",
      interview_credits_per_period: credits,
      features: [],
      is_active: true,
      sort_order,
    });
  }
}

/** Emulates the `handle_new_user` trigger: profile, free subscription, credits. */
function createUser({ email, password, data = {} }) {
  const id = randomUUID();
  users.set(id, { id, email, password, user_metadata: data });
  insertRow("profiles", { id, full_name: data.full_name ?? "" });
  const free = table("subscription_plans").find((p) => p.slug === "free");
  const end = new Date(Date.now() + 30 * 864e5).toISOString();
  insertRow("user_subscriptions", { user_id: id, plan_id: free.id, current_period_start: now(), current_period_end: end });
  insertRow("usage_credits", { user_id: id, period_start: now(), period_end: end, interviews_used: 0, interviews_limit: 3 });
  return users.get(id);
}

function publicUser(u) {
  return {
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    email_confirmed_at: now(),
    user_metadata: u.user_metadata,
    app_metadata: { provider: "email", providers: ["email"] },
    created_at: now(),
    updated_at: now(),
  };
}

const b64url = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function session(u) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  // Unsigned, JWT-shaped token: supabase-js decodes claims, this server checks the map.
  const access = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp, session_id: randomUUID() })}.mock`;
  const refresh = randomUUID();
  tokens.set(access, u.id);
  tokens.set(refresh, u.id);
  return { access_token: access, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: refresh, user: publicUser(u) };
}

function userFromReq(req) {
  const auth = req.headers.authorization ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const id = tokens.get(token);
  return id ? users.get(id) : null;
}

/* --------------------------------------------------------------- postgrest */
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function coerce(v) {
  if (v === "null") return null;
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
}

function matches(row, col, expr) {
  const dot = expr.indexOf(".");
  let op = expr.slice(0, dot);
  let val = expr.slice(dot + 1);
  let negate = false;
  if (op === "not") {
    negate = true;
    const d2 = val.indexOf(".");
    op = val.slice(0, d2);
    val = val.slice(d2 + 1);
  }
  const cell = row[col];
  let ok;
  switch (op) {
    case "eq": ok = String(cell) === String(coerce(val)) || cell === coerce(val); break;
    case "neq": ok = String(cell) !== String(coerce(val)); break;
    case "is": ok = cell === coerce(val) || (coerce(val) === null && cell === undefined); break;
    case "in": ok = val.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(cell)); break;
    case "gt": ok = cell > val; break;
    case "gte": ok = cell >= val; break;
    case "lt": ok = cell < val; break;
    case "lte": ok = cell <= val; break;
    case "ilike":
    case "like": {
      const re = new RegExp("^" + val.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*") + "$", op === "ilike" ? "i" : "");
      ok = re.test(String(cell ?? ""));
      break;
    }
    default: ok = true;
  }
  return negate ? !ok : ok;
}

const singular = (s) => s.replace(/ies$/, "y").replace(/s$/, "");

/** Parse `a, b, rel!inner(x, y)` into plain columns and embeds. */
function parseSelect(sel = "*") {
  const embeds = [];
  let depth = 0;
  let buf = "";
  const parts = [];
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(buf.trim());
      buf = "";
    } else buf += ch;
  }
  if (buf.trim()) parts.push(buf.trim());
  for (const p of parts) {
    const m = /^(?:(\w+):)?(\w+)(?:!(\w+))?\((.*)\)$/s.exec(p);
    if (m) embeds.push({ alias: m[1] ?? m[2], table: m[2], inner: m[3] === "inner" });
  }
  return embeds;
}

function embed(parentTable, row, e) {
  const target = table(e.table);
  // many-to-one: parent holds the FK
  for (const fk of [`${singular(e.table)}_id`, `${singular(e.table.split("_").pop())}_id`]) {
    if (fk in row) return target.find((t) => t.id === row[fk]) ?? null;
  }
  // one-to-many: children hold the FK
  for (const fk of [`${singular(parentTable)}_id`, `${singular(parentTable.split("_").pop())}_id`]) {
    if (target.some((t) => fk in t)) return target.filter((t) => t[fk] === row.id);
  }
  return null;
}

function query(name, params) {
  let rows = table(name).filter((r) => {
    for (const [k, v] of params) if (!RESERVED.has(k) && !matches(r, k, v)) return false;
    return true;
  });
  const embeds = parseSelect(params.get("select") ?? "*");
  if (embeds.length) {
    rows = rows
      .map((r) => {
        const out = { ...r };
        for (const e of embeds) out[e.alias] = embed(name, r, e);
        return out;
      })
      .filter((r) => embeds.every((e) => !e.inner || (Array.isArray(r[e.alias]) ? r[e.alias].length : r[e.alias])));
  }
  const order = params.get("order");
  if (order) {
    const keys = order.split(",").map((o) => o.split("."));
    rows = [...rows].sort((a, b) => {
      for (const [col, dir = "asc"] of keys) {
        const x = a[col] ?? "";
        const y = b[col] ?? "";
        if (x === y) continue;
        return (x > y ? 1 : -1) * (dir === "desc" ? -1 : 1);
      }
      return 0;
    });
  }
  const offset = Number(params.get("offset") ?? 0);
  const limit = params.get("limit");
  return rows.slice(offset, limit ? offset + Number(limit) : undefined);
}

/* ------------------------------------------------------------------ server */
function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "*",
    "access-control-expose-headers": "content-range",
    ...headers,
  });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : null;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(res, 204);
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const path = url.pathname;

    /* ---- auth ---- */
    if (path === "/auth/v1/signup" && req.method === "POST") {
      const b = await readBody(req);
      if ([...users.values()].some((u) => u.email === b.email)) return send(res, 422, { code: 422, msg: "User already registered" });
      return send(res, 200, session(createUser(b)));
    }
    if (path === "/auth/v1/token" && req.method === "POST") {
      const b = await readBody(req);
      if (url.searchParams.get("grant_type") === "refresh_token") {
        const u = users.get(tokens.get(b.refresh_token));
        return u ? send(res, 200, session(u)) : send(res, 400, { error: "invalid_grant", error_description: "Invalid Refresh Token" });
      }
      const u = [...users.values()].find((x) => x.email === b.email && x.password === b.password);
      return u ? send(res, 200, session(u)) : send(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
    }
    if (path === "/auth/v1/user") {
      const u = userFromReq(req);
      if (!u) return send(res, 401, { code: 401, msg: "invalid JWT" });
      if (req.method === "PUT") {
        const b = await readBody(req);
        if (b?.password) u.password = b.password;
        if (b?.data) Object.assign(u.user_metadata, b.data);
      }
      return send(res, 200, publicUser(u));
    }
    if (path === "/auth/v1/logout") return send(res, 204);
    if (path === "/auth/v1/recover") return send(res, 200, {});
    if (path.startsWith("/auth/v1/admin/users/") && req.method === "DELETE") {
      users.delete(path.split("/").pop());
      return send(res, 200, {});
    }

    /* ---- harness control ---- */
    if (path === "/__mock/dump") return send(res, 200, db);

    /* ---- postgrest ---- */
    const m = /^\/rest\/v1\/(\w+)$/.exec(path);
    if (m) {
      const name = m[1];
      const params = url.searchParams;
      const prefer = String(req.headers.prefer ?? "");
      const wantsObject = String(req.headers.accept ?? "").includes("vnd.pgrst.object");
      const reply = (rows, status = 200) => {
        const headers = {};
        if (/count=(exact|planned|estimated)/.test(prefer)) {
          const total = query(name, params).length; // ignores limit only roughly; fine for a harness
          headers["content-range"] = rows.length ? `0-${rows.length - 1}/${total}` : `*/${total}`;
        }
        if (req.method === "HEAD") return send(res, status, undefined, headers);
        if (wantsObject) {
          if (rows.length !== 1)
            return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${rows.length} rows`, hint: null });
          return send(res, status, rows[0], headers);
        }
        return send(res, status, rows, headers);
      };

      if (req.method === "GET" || req.method === "HEAD") return reply(query(name, params));

      if (req.method === "POST") {
        const body = await readBody(req);
        const list = Array.isArray(body) ? body : [body];
        const conflict = params.get("on_conflict")?.split(",");
        const out = list.map((row) => {
          if (conflict && prefer.includes("merge-duplicates")) {
            const existing = table(name).find((r) => conflict.every((c) => String(r[c]) === String(row[c])));
            if (existing) return Object.assign(existing, row, { updated_at: now() });
          }
          return insertRow(name, row);
        });
        if (prefer.includes("return=representation")) return reply(out, 201);
        return send(res, 201);
      }

      if (req.method === "PATCH") {
        const body = await readBody(req);
        const rows = query(name, params);
        for (const r of rows) {
          const target = table(name).find((t) => t.id === r.id) ?? r;
          Object.assign(target, body, { updated_at: now() });
        }
        const fresh = rows.map((r) => table(name).find((t) => t.id === r.id) ?? r);
        return prefer.includes("return=representation") ? reply(fresh) : send(res, 204);
      }

      if (req.method === "DELETE") {
        const rows = query(name, params);
        const ids = new Set(rows.map((r) => r.id));
        db[name] = table(name).filter((r) => !ids.has(r.id));
        return prefer.includes("return=representation") ? reply(rows) : send(res, 204);
      }
    }

    send(res, 404, { message: `mock-supabase: no handler for ${req.method} ${path}` });
  } catch (err) {
    send(res, 500, { message: String(err?.stack ?? err) });
  }
});

/* ------------------------------------------------------------------- boot */
seedPlans();
const demo = createUser({ email: "demo@sparr.test", password: "demo-password", data: { full_name: "Maya Okafor" } });
if (FIXTURES) {
  const fx = JSON.parse(readFileSync(FIXTURES, "utf8"));
  for (const [name, rows] of Object.entries(fx)) {
    for (const row of rows) {
      const resolved = JSON.parse(JSON.stringify(row).replaceAll("$USER", demo.id));
      if (name === "profiles") Object.assign(table("profiles").find((p) => p.id === demo.id), resolved);
      else insertRow(name, resolved);
    }
  }
  // Keep the allowance consistent with the sessions the fixtures created,
  // as the real app's interview creation would have.
  const credits = table("usage_credits").find((c) => c.user_id === demo.id);
  if (credits) credits.interviews_used = table("interview_sessions").filter((s) => s.user_id === demo.id).length;
}
server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock-supabase on http://127.0.0.1:${PORT}  (demo@sparr.test / demo-password)`);
});
