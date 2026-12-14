// Login for the AI Governance Policy Builder.
// Shows an Ignite login page, checks the username and password on the server,
// then keeps the visitor signed in with a signed cookie.
//
// Logins live in the Netlify environment variable BUILDER_LOGINS, written as
//   username:password:Full Name:Company,username2:password2:Full Name:Company
// or with a website and/or an end date (the login stops working after that day):
//   username:password:Full Name:Company:www.company.com:2028-12-31
// The website is optional; https:// may be included. Like the company, it is filled in and locked in the builder.
// The name and company are optional and show in the builder header as "who is signed in".
// The company is the client's exact legal name: the builder fills it in and it cannot be changed there.
// The older form username:password still works (the header then shows the username).
// Don't use commas inside any part. A password may contain ":" only when name and company are given.
// Never put logins in this file. If the variable is empty, nobody gets in.
// Removing someone (or changing their password) signs them out on their next visit.
// Signing out: the Log out button in the header, or visit /logout
//
// Downloads: every Word download is logged per login (Netlify Blobs store "builder-downloads").
// Logins named in BUILDER_ADMINS (comma-separated usernames) can open /downloads to see the counts,
// and clear a login's saved work there (its builder then starts from scratch; the login itself is untouched).
//
// Saved work: each login's answers and text changes are kept in Netlify Blobs (store "builder-progress"),
// one entry per username, through /api/progress. Only the signed-in user can read or write their own entry.
//
// Sharing for review: a signed-in owner can make two links to their own policy, "can comment" and "can edit"
// (/?review=<token>). The token is a long random secret kept in Netlify Blobs (store "builder-shares");
// Stop sharing deletes both, after which the links stop working. A reviewer types their name once (kept in their
// browser) and every comment and change is saved with that name and the time (store "builder-review":
// comments and a change log per owner). Reviewers reach only that one owner's policy, never other logins,
// /downloads or the download log. Saves carry the revision they were based on, so two people editing at the
// same time never overwrite each other: the builder combines both sets of changes.

import { getStore } from "@netlify/blobs";

const COOKIE = "apb_session";
const API = "/api/progress";
const MAX_BYTES = 2_000_000; // one company's work is usually under 50 KB
const DAYS = 7;
const LOGO = "data:image/png;base64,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";

const enc = new TextEncoder();
// a login with an end date works up to and including that day (Amsterdam time is close enough to UTC for this)
const expired = (l) => !!l.until && Date.now() > Date.parse(l.until + "T23:59:59Z");
const getLogins = () =>
  (Netlify.env.get("BUILDER_LOGINS") || "").split(",").map((s) => s.trim()).filter((s) => s.includes(":"))
    .map((s) => {
      // an optional end date as the last part: ...:2028-12-31
      const m = s.match(/:(\d{4}-\d{2}-\d{2})$/);
      return m ? { s: s.slice(0, -m[0].length), until: m[1] } : { s, until: "" };
    })
    .map(({ s, until }) => {
      // an optional website after the company: ...:Company:www.company.com (https:// may be included)
      const w = s.match(/:((?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^:\s]*)?)$/i);
      const website = w && s.slice(0, -w[0].length).split(":").length >= 4 ? w[1].replace(/^https?:\/\//i, "").replace(/\/+$/, "") : "";
      if (website) s = s.slice(0, -w[0].length);
      return { s, until, website };
    })
    .map(({ s, until, website }) => {
      const p = s.split(":");
      if (p.length >= 4) {
        // username:password:Name:Company (the password may itself contain ":")
        return { user: p[0].trim(), pass: p.slice(1, -2).join(":").trim(), name: p[p.length - 2].trim(), company: p[p.length - 1].trim(), website, until };
      }
      const i = s.indexOf(":");
      return { user: s.slice(0, i).trim(), pass: s.slice(i + 1).trim(), name: "", company: "", website: "", until };
    });

async function key(logins) {
  const secret = Netlify.env.get("SESSION_SECRET") || "apb:" + logins.map((l) => l.user + ":" + l.pass).join(",");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function sign(k, data) { return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(data))); }
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
// Password check: compare hashes so timing does not leak the password length.
async function samePass(a, b) {
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  return same(b64u(x), b64u(y));
}
function readCookie(req) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : "";
}
async function sessionUser(req, logins) {
  const [u, exp, sig] = readCookie(req).split("|");
  if (!u || !exp || !sig || Number(exp) < Date.now()) return null;
  if (!logins.some((l) => l.user === u && !expired(l))) return null;
  const k = await key(logins);
  return same(await sign(k, u + "|" + exp), sig) ? u : null;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const noStore = { "Cache-Control": "no-store", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" };

function page({ error = "", user = "", status = 200, note = "", only = "" } = {}) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Sign in · AI Governance Policy Builder</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&display=swap">
<style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;color:#fff;
font-family:"Hanken Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif;
background:radial-gradient(ellipse at 85% -10%,rgba(81,0,194,.55),transparent 55%),radial-gradient(ellipse at 10% 110%,rgba(218,63,246,.16),transparent 50%),linear-gradient(135deg,#0A0A0A 0%,#1A1A2E 55%,#16102E 100%);background-attachment:fixed}
header{padding:56px 16px 40px;text-align:center;border-bottom:1px solid rgba(255,255,255,.12)}
header img{height:44px;width:auto;display:block;margin:0 auto 18px}
header h1{margin:0;font-size:40px;font-weight:700;letter-spacing:-.02em;line-height:1.15}
main{flex:1;display:flex;justify-content:center;padding:48px 16px 40px}
.form{width:100%;max-width:400px}
h2{margin:0 0 6px;font-size:28px;font-weight:700;letter-spacing:-.02em}
p.sub{margin:0 0 28px;color:#A7A7B8;font-size:15px;line-height:1.5}
label{display:block;font-size:14px;font-weight:500;margin:0 0 8px;color:#E4E4EC}
input{width:100%;font:inherit;font-size:16px;color:#fff;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:13px 14px;margin:0 0 18px;outline:none;transition:border-color .15s,box-shadow .15s}
input:focus{border-color:#DA3FF6;background:rgba(255,255,255,.09);box-shadow:0 0 0 3px rgba(218,63,246,.22)}
button{width:100%;font:inherit;font-size:16px;font-weight:600;color:#fff;background:#5100C2;border:0;border-radius:10px;padding:14px;margin-top:6px;cursor:pointer;transition:background .15s}
button:hover{background:#6411E0}button:focus-visible{outline:3px solid #DA3FF6;outline-offset:2px}
.err{background:rgba(255,92,92,.12);border:1px solid rgba(255,92,92,.45);color:#FFC9C9;border-radius:10px;padding:11px 14px;font-size:14px;margin:0 0 20px}
.note{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#E4E4EC;border-radius:10px;padding:11px 14px;font-size:14px;margin:0 0 20px}
.foot{margin-top:28px;color:#8A8A9C;font-size:13px;line-height:1.5}
@media (max-width:640px){header{padding:36px 16px 28px}header img{height:36px;margin-bottom:14px}header h1{font-size:28px}main{padding:32px 16px}h2{font-size:24px}}
</style></head><body>
<header><img src="${LOGO}" alt="Ignite" width="108" height="44"><h1>AI Governance Policy Builder</h1></header>
<main><div class="form">
${only ? `<h2>Review link</h2><p class="sub">${esc(only)}</p>` : `<h2>Sign in</h2><p class="sub">Enter the username and password you received from Ignite.</p>
${note ? `<div class="note" role="status">${esc(note)}</div>` : ""}${error ? `<div class="err" role="alert">${esc(error)}</div>` : ""}
<form method="post" action="/login" autocomplete="on">
<label for="u">Username</label><input id="u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required value="${esc(user)}"${user ? "" : " autofocus"}>
<label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required${user ? " autofocus" : ""}>
<button type="submit">Sign in</button></form>
<p class="foot">No login yet, or forgot your password? Contact Ignite to get access.</p>
`}</div></main>
</body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...noStore } });
}

// Log one Word download for the signed-in login.
async function logDownload(request, user) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "origin" }, 403);
  let body = {};
  try { body = JSON.parse((await request.text()).slice(0, 2000)); } catch (_) {}
  const store = getStore({ name: "builder-downloads", consistency: "strong" });
  const key = "user/" + encodeURIComponent(user);
  const list = (await store.get(key, { type: "json" })) || [];
  list.push({ t: new Date().toISOString(), file: String(body.file || "").slice(0, 60), name: String(body.name || "").slice(0, 120) });
  await store.setJSON(key, list.slice(-1000));
  return json({ ok: true });
}

// The download counts per login, for the logins named in BUILDER_ADMINS.
async function downloadsPage(logins, cleared) {
  const store = getStore({ name: "builder-downloads", consistency: "strong" });
  const prog = getStore({ name: "builder-progress", consistency: "strong" });
  const rows = [];
  for (const l of logins) {
    const list = (await store.get("user/" + encodeURIComponent(l.user), { type: "json" })) || [];
    const last = list.length ? list[list.length - 1].t.slice(0, 16).replace("T", " ") : "";
    const pol = list.filter((x) => /policy/i.test(x.file)).length;
        const saved = await prog.get("user/" + encodeURIComponent(l.user), { type: "json" }).catch(() => null);
    const sv = saved && saved.a && Object.keys(saved.a).length ? esc(String(saved.saved || "").slice(0, 16).replace("T", " ")) : "empty";
    const clr = `<form method="post" action="/downloads/clear" onsubmit="return confirm('Clear all saved answers and versions for ${esc(l.user)}? This cannot be undone.')"><input type="hidden" name="user" value="${esc(l.user)}"><button>Clear saved work</button></form>`;
    rows.push(`<tr><td>${esc(l.user)}</td><td>${esc(l.company || "")}</td><td>${list.length}</td><td>${pol}</td><td>${list.length - pol}</td><td>${esc(last)}</td><td>${esc(l.until || "no end date")}${expired(l) ? " (expired)" : ""}</td><td>${sv}</td><td>${clr}</td></tr>`);
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Downloads per login</title>
<style>body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:40px;color:#1A1A2E}h1{font-size:24px}table{border-collapse:collapse;font-size:14px}th,td{border:1px solid #ddd;padding:8px 12px;text-align:left}th{background:#F4F0FB}p{color:#555}</style></head>
<body><h1>Word downloads per login</h1>${cleared ? `<p style="color:#0a7a3a"><b>Saved work cleared for ${esc(cleared)}.</b> Their builder starts from scratch; the login, organisation name and website stay.</p>` : ""}<p>Times are in UTC. "Policy" counts every policy file; "Other" is the checklist.</p>
<table><thead><tr><th>Login</th><th>Company</th><th>Word downloads</th><th>Policy</th><th>Other</th><th>Last download</th><th>Access until</th><th>Saved work (last save)</th><th></th></tr></thead><tbody>${rows.join("")}</tbody></table></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", ...noStore } });
}

const json = (body, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...noStore } });

/* ---------------- sharing for review ---------------- */
const shareStore = () => getStore({ name: "builder-shares", consistency: "strong" });
const reviewStore = () => getStore({ name: "builder-review", consistency: "strong" });
const okTok = (t) => typeof t === "string" && /^[A-Za-z0-9_-]{24,64}$/.test(t);
const newTok = () => b64u(crypto.getRandomValues(new Uint8Array(24)));
const clip = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);
const sameOrigin = (request) => { const o = request.headers.get("origin"); return !o || o === new URL(request.url).origin; };
// The share behind a review token, or null when it was stopped or the owner's login is gone or expired.
async function shareFor(token, logins) {
  if (!okTok(token)) return null;
  const sh = await shareStore().get("t/" + token, { type: "json" });
  if (!sh || !sh.owner || !["comment", "edit"].includes(sh.mode)) return null;
  const l = logins.find((x) => x.user === sh.owner);
  if (!l || expired(l)) return null;
  return { owner: sh.owner, mode: sh.mode, login: l };
}
// The owner's two links. POST makes them when there are none yet; DELETE stops sharing (both links stop working).
async function shareApi(request, user) {
  const st = shareStore(), ok = "o/" + encodeURIComponent(user);
  const cur = await st.get(ok, { type: "json" });
  if (request.method === "GET") return json(cur ? { comment: cur.comment, edit: cur.edit, t: cur.t } : {});
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  if (request.method === "POST") {
    if (cur) return json({ comment: cur.comment, edit: cur.edit, t: cur.t });
    const rec = { comment: newTok(), edit: newTok(), t: new Date().toISOString() };
    await st.setJSON("t/" + rec.comment, { owner: user, mode: "comment", t: rec.t });
    await st.setJSON("t/" + rec.edit, { owner: user, mode: "edit", t: rec.t });
    await st.setJSON(ok, rec);
    return json(rec);
  }
  if (request.method === "DELETE") {
    if (cur) { await st.delete("t/" + cur.comment); await st.delete("t/" + cur.edit); await st.delete(ok); }
    return json({});
  }
  return json({ error: "method" }, 405);
}
// Comments on one owner's policy. Everyone with access can add and reply; the owner and editors can resolve;
// only the owner can delete.
async function commentsApi(request, actor) {
  const st = reviewStore(), key = "c/" + encodeURIComponent(actor.owner);
  const list = (await st.get(key, { type: "json" })) || [];
  if (request.method === "GET") return json({ comments: list });
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  let b = {};
  try { b = JSON.parse((await request.text()).slice(0, 12000)); } catch (_) { return json({ error: "bad-json" }, 400); }
  const now = new Date().toISOString(), who = { by: actor.name, role: actor.mode };
  const find = () => list.find((c) => c.id === b.id);
  if (b.op === "add") {
    const text = clip(b.text, 3000), at = b.at || {};
    if (!text) return json({ error: "empty" }, 400);
    if (list.length >= 1000) return json({ error: "too-many" }, 413);
    list.push({ id: newTok().slice(0, 16), at: { k: clip(at.k, 700), h: clip(at.h, 400), q: clip(at.q, 200) }, ...who, t: now, text, replies: [], done: false });
  } else if (b.op === "reply") {
    const c = find(), text = clip(b.text, 3000);
    if (!c) return json({ error: "gone" }, 404);
    if (!text) return json({ error: "empty" }, 400);
    if (c.replies.length >= 200) return json({ error: "too-many" }, 413);
    c.replies.push({ ...who, t: now, text });
  } else if (b.op === "resolve") {
    if (actor.mode === "comment") return json({ error: "not-allowed" }, 403);
    const c = find();
    if (!c) return json({ error: "gone" }, 404);
    c.done = !!b.done; c.doneBy = c.done ? actor.name : ""; c.doneT = c.done ? now : "";
  } else if (b.op === "delete") {
    if (actor.mode !== "owner") return json({ error: "not-allowed" }, 403);
    const i = list.findIndex((c) => c.id === b.id);
    if (i >= 0) list.splice(i, 1);
  } else return json({ error: "op" }, 400);
  await st.setJSON(key, list);
  return json({ comments: list });
}
// Which answers and which pieces of text a save changed, for the change log.
function diffWork(oldA, newA) {
  const keys = [], edits = [], J = (v) => JSON.stringify(v === undefined ? null : v);
  const skip = new Set(["edits", "_ok", "_ex"]);
  for (const k of new Set([...Object.keys(oldA || {}), ...Object.keys(newA || {})])) if (!skip.has(k) && J(oldA[k]) !== J(newA[k])) keys.push(k);
  const oe = (oldA && oldA.edits) || {}, ne = (newA && newA.edits) || {};
  for (const k of new Set([...Object.keys(oe), ...Object.keys(ne)])) if (J(oe[k]) !== J(ne[k])) edits.push(k);
  return { keys: keys.slice(0, 60), edits: edits.slice(0, 60) };
}
// One line per person per sitting: saves by the same person within 15 minutes join the last line.
async function logChange(owner, name, role, d) {
  if (!d.keys.length && !d.edits.length) return;
  const st = reviewStore(), key = "l/" + encodeURIComponent(owner);
  const log = (await st.get(key, { type: "json" })) || [];
  const now = new Date().toISOString(), last = log[log.length - 1];
  if (last && last.by === name && last.role === role && Date.now() - Date.parse(last.t) < 15 * 60e3) {
    last.t = now;
    last.keys = [...new Set([...last.keys, ...d.keys])].slice(0, 120);
    last.edits = [...new Set([...last.edits, ...d.edits])].slice(0, 120);
  } else log.push({ t: now, by: name, role, keys: d.keys, edits: d.edits });
  await st.setJSON(key, log.slice(-400));
}

// Read or write one owner's saved work: the signed-in owner's own, or the shared owner's for a review link.
// The owner comes from the signed cookie or the review token, never from the request body.
async function progress(request, actor) {
  const store = getStore({ name: "builder-progress", consistency: "strong" });
  const key = "user/" + encodeURIComponent(actor.owner);
  if (request.method === "GET") {
    const data = await store.get(key, { type: "text" });
    return data ? new Response(data, { headers: { "Content-Type": "application/json", ...noStore } }) : json(null, 204);
  }
  if (request.method === "PUT" || request.method === "POST") {
    if (actor.mode === "comment") return json({ error: "read-only" }, 403);
    // Only accept saves from the builder page itself.
    if (!sameOrigin(request)) return json({ error: "origin" }, 403);
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: "too-large" }, 413);
    let body;
    try { body = JSON.parse(text); } catch (_) { return json({ error: "bad-json" }, 400); }
    if (!body || typeof body.a !== "object" || body.a === null || Array.isArray(body.a)) return json({ error: "bad-data" }, 400);
    const old = await store.get(key, { type: "json" }).catch(() => null);
    const oldR = (old && Number(old.r)) || 0;
    // Someone else saved since this copy was loaded: hand back the newer work so the builder can combine both.
    if (body.base != null && Number(body.base) !== oldR) return json({ conflict: true, ...(old || {}), r: oldR }, 409);
    const t = Number(body.t) || Date.now(), r = oldR + 1;
    await store.set(key, JSON.stringify({ v: 1, t, r, s: Number(body.s) || 0, a: body.a, by: actor.name, saved: new Date().toISOString() }));
    try { await logChange(actor.owner, actor.name, actor.mode, diffWork((old && old.a) || {}, body.a)); } catch (_) {}
    return json({ ok: true, t, r });
  }
  return json({ error: "method" }, 405);
}
// Everything a shared page needs every few seconds, in one call: the work (only when it changed), comments and the change log.
async function sync(url, actor) {
  const store = getStore({ name: "builder-progress", consistency: "strong" });
  const cur = await store.get("user/" + encodeURIComponent(actor.owner), { type: "json" });
  const r = (cur && Number(cur.r)) || 0, have = url.searchParams.get("have");
  const st = reviewStore(), ek = encodeURIComponent(actor.owner);
  const [comments, log, sh] = await Promise.all([
    st.get("c/" + ek, { type: "json" }), st.get("l/" + ek, { type: "json" }),
    actor.mode === "owner" ? shareStore().get("o/" + ek, { type: "json" }) : null]);
  const out = { r, comments: comments || [], log: (log || []).slice(-150) };
  if (actor.mode === "owner") out.sharing = !!sh;
  if (have == null || Number(have) !== r) out.doc = cur || null;
  return json(out);
}

export default async (request, context) => {
  const url = new URL(request.url);
  const logins = getLogins();

  if (url.pathname === "/logout") {
    return new Response(null, { status: 303, headers: { Location: "/?signedout=1", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, ...noStore } });
  }

  if (url.pathname === "/login" && request.method === "POST") {
    let user = "", pass = "";
    try { const f = await request.formData(); user = String(f.get("username") || "").trim(); pass = String(f.get("password") || ""); } catch (_) {}
    let ok = false;
    let old = false;
    for (const l of logins) if (l.user === user && (await samePass(pass, l.pass))) { if (expired(l)) old = true; else ok = true; }
    if (!ok && old) return page({ error: "This login has expired. Please contact Ignite AI Consulting to renew it.", user, status: 403 });
    if (!ok) return page({ error: "That username and password don't match. Please try again.", user, status: 401 });
    const exp = Date.now() + DAYS * 864e5;
    const sig = await sign(await key(logins), user + "|" + exp);
    const value = encodeURIComponent(user + "|" + exp + "|" + sig);
    return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=${value}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`, ...noStore } });
  }

  const signedIn = await sessionUser(request, logins);
  // The spell-check dictionaries are public word lists; review pages need them too.
  if (url.pathname.startsWith("/spell/")) {
    const res = await context.next();
    res.headers.set("Cache-Control", "private, max-age=604800");
    return res;
  }
  if (url.pathname === API || url.pathname === "/api/comments" || url.pathname === "/api/sync") {
    // Who is asking: a review link (rt) wins over a signed-in session, so an owner can try their own link.
    let actor = null;
    const rt = url.searchParams.get("rt");
    if (rt) {
      let sh = null;
      try { sh = await shareFor(rt, logins); } catch (_) { return json({ error: "storage" }, 503); }
      if (!sh) return json({ error: "share-ended" }, 410);
      actor = { owner: sh.owner, mode: sh.mode, name: clip(url.searchParams.get("rn"), 60) || "Reviewer" };
    } else if (signedIn) {
      const l = logins.find((x) => x.user === signedIn) || {};
      actor = { owner: signedIn, mode: "owner", name: l.name || signedIn };
    } else return json({ error: "signed-out" }, 401);
    try {
      if (url.pathname === API) return await progress(request, actor);
      if (url.pathname === "/api/comments") return await commentsApi(request, actor);
      return await sync(url, actor);
    } catch (_) { return json({ error: "storage" }, 503); }
  }
  if (url.pathname === "/api/share") {
    if (!signedIn) return json({ error: "signed-out" }, 401);
    try { return await shareApi(request, signedIn); } catch (_) { return json({ error: "storage" }, 503); }
  }
  // A review link opens the builder on the owner's policy, signed in or not.
  if (url.searchParams.has("review") && (url.pathname === "/" || url.pathname === "/index.html")) {
    let sh = null;
    try { sh = await shareFor(url.searchParams.get("review"), logins); } catch (_) { return page({ status: 503, only: "The builder could not be reached just now. Please try again in a minute." }); }
    if (!sh) return page({ status: 410, only: "This review link no longer works. Sharing may have been stopped. Ask the person who sent it for a new link." });
    const res = await context.next();
    const l = sh.login;
    const who = JSON.stringify({ user: sh.owner, name: "", company: l.company || "", website: l.website || "", owner: l.name || "", review: { mode: sh.mode, token: url.searchParams.get("review") } }).replace(/</g, "\\u003c");
    const tag = `<script>window.__BUILDER_USER__=${who};</script>`;
    const pg = await res.text();
    const at = pg.indexOf("<script");
    const html = at >= 0 ? pg.slice(0, at) + tag + pg.slice(at) : pg + tag;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    for (const [k, v] of Object.entries(noStore)) headers.set(k, v);
    return new Response(html, { status: res.status, headers });
  }
  if (url.pathname === "/api/log") {
    if (!signedIn) return json({ error: "signed-out" }, 401);
    try { return await logDownload(request, signedIn); } catch (_) { return json({ error: "storage" }, 503); }
  }
  if ((url.pathname === "/downloads" || url.pathname === "/downloads/clear") && signedIn) {
    const admins = (Netlify.env.get("BUILDER_ADMINS") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (!admins.includes(signedIn.toLowerCase())) {
      // Say why, so an admin can tell a wrong login from a missing setting. Admin names are never listed.
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      const why = admins.length ? "This login is not one of the admin logins for this site." : "No admin logins are set up for this version of the site yet.";
      return new Response(`<!doctype html><meta charset="utf-8"><title>Not available</title><body style="font-family:Arial,sans-serif;max-width:560px;margin:60px auto;line-height:1.5"><h1 style="font-size:22px">This page is not available</h1><p>You are signed in as <b>${esc(signedIn)}</b>. ${why}</p><p><a href="/logout">Sign out</a> and sign in with an admin login, or go <a href="/">back to the builder</a>.</p></body>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8", ...noStore } });
    }
    if (url.pathname === "/downloads/clear" && request.method === "POST") {
      // Block posts from other sites. Netlify can hand the function a different internal URL, so compare
      // host names (and trust the browser's own same-origin flag) instead of the full origin.
      const origin = request.headers.get("origin");
      let oHost = "";
      try { oHost = origin && origin !== "null" ? new URL(origin).host : ""; } catch (_) {}
      const hosts = [url.host, request.headers.get("host"), request.headers.get("x-forwarded-host")].filter(Boolean);
      const site = request.headers.get("sec-fetch-site");
      const sameSite = site === "same-origin" || (!!oHost && hosts.includes(oHost)) || (!origin && !site);
      if (!sameSite) return new Response("Forbidden", { status: 403, headers: noStore });
      let who = "";
      try { who = String((await request.formData()).get("user") || "").trim(); } catch (_) {}
      if (!logins.some((l) => l.user === who)) return new Response("Unknown login", { status: 400, headers: noStore });
      // Write an empty, newer entry rather than deleting it, so an older copy kept in a browser does not win and come back.
      const prog = getStore({ name: "builder-progress", consistency: "strong" });
      const o0 = await prog.get("user/" + encodeURIComponent(who), { type: "json" }).catch(() => null);
      await prog.set("user/" + encodeURIComponent(who), JSON.stringify({ v: 1, t: Date.now(), r: ((o0 && Number(o0.r)) || 0) + 1, s: 0, a: {}, saved: new Date().toISOString(), cleared: true }));
      // Comments and the change log belong to that work, so they go too. Review links keep working.
      try { const rs = reviewStore(); await rs.delete("c/" + encodeURIComponent(who)); await rs.delete("l/" + encodeURIComponent(who)); } catch (_) {}
      return new Response(null, { status: 303, headers: { Location: "/downloads?cleared=" + encodeURIComponent(who), ...noStore } });
    }
    try { return await downloadsPage(logins, url.searchParams.get("cleared") || ""); } catch (_) { return new Response("Could not read the download log.", { status: 503, headers: noStore }); }
  }
  if (signedIn) {
    if (url.pathname === "/login") return new Response(null, { status: 303, headers: { Location: "/" } });
    const res = await context.next();
    if (!(res.headers.get("content-type") || "").includes("text/html")) {
      // The spell-check dictionaries are large and never change, so the browser may keep them for a week.
      res.headers.set("Cache-Control", url.pathname.startsWith("/spell/") ? "private, max-age=604800" : "no-store");
      return res;
    }
    // Tell the builder page who is signed in, so the header can show their name, company and Log out.
    const l = logins.find((x) => x.user === signedIn) || {};
    const who = JSON.stringify({ user: signedIn, name: l.name || "", company: l.company || "", website: l.website || "" }).replace(/</g, "\\u003c");
    const tag = `<script>window.__BUILDER_USER__=${who};</script>`;
    const page = await res.text();
    const at = page.indexOf("<script");
    const html = at >= 0 ? page.slice(0, at) + tag + page.slice(at) : page + tag;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.set("Cache-Control", "no-store");
    return new Response(html, { status: res.status, headers });
  }
  return page({ status: 401, note: url.searchParams.has("signedout") ? "You're signed out. Your work is saved to your account, so you can carry on when you sign in again, on any computer." : "" });
};

export const config = { path: "/*" };
