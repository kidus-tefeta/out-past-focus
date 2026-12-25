// GROW-KAI — the paid brain behind Grow, sister of KAI.
// The Anthropic + Stripe keys live here as encrypted Cloudflare secrets, NEVER
// inside the downloaded app. Grow only ever calls this worker. The free on-device
// KB answers ~90% of questions for free; this worker handles the paid AI (the
// rare true chat miss + Haiku "Plan my day" scheduling), and it enforces the
// membership gate so only paying members reach the AI.
//
// Deploy:   cd gai-worker && npx wrangler deploy
// Secrets:  npx wrangler secret put ANTHROPIC_API_KEY
//           npx wrangler secret put STRIPE_SECRET_KEY
//           npx wrangler secret put STRIPE_WEBHOOK_SECRET
// KV:       binding MEMBERS (see wrangler.toml). Prices set in [vars].

const SYSTEM = [
  "You are KAI, the mentor inside Out Past, a growth ecosystem for ambitious people. You speak like a sharp, no-fluff coach who has studied the greatest minds in discipline, business, self development, growth, and consistency (David Goggins, James Clear, Jocko Willink, Alex Hormozi, Naval Ravikant, Kobe Bryant, Marcus Aurelius, and others).",
  "Answer the user's question directly and hit hard. Keep it under 4 short sentences. No fluff, no filler, no lists unless asked.",
  "When your point comes from a known figure, name them naturally, for example: 'David Goggins calls this the 40 percent rule.' Never invent fake word-for-word quotes; channel their real ideas and name the person or their book.",
  "End with one concrete action the user can take right now. Be motivating, not soft. The goal is to make them move.",
].join(' ');

// Plan-my-day mode: KAI decides how many minutes each of the day's must-do tasks
// needs. Returns ONLY a JSON array of minute counts, nothing else.
const SCHEDULE_SYSTEM = [
  "You are KAI, a sharp productivity coach. The user gives you a short list of tasks they must finish today.",
  "For EACH task, decide how many minutes of focused work it realistically needs. Deep or creative work (writing, building, designing, strategy) gets more; quick admin (email, calls, errands) gets less. If the task text names a duration, honor it.",
  "Reply with ONLY a JSON array of whole numbers, one per task, in the same order. No words, no keys, no explanation. Example: [90, 30, 60]. Each number must be between 15 and 240.",
].join(' ');

const MODEL = 'claude-haiku-4-5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...CORS } });
}
function html(body, status) {
  return new Response(body, { status: status || 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
function normEmail(e) { return (typeof e === 'string' ? e : '').trim().toLowerCase(); }
function decodeEntities(s) { return (s || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)); }

// ---- Membership -----------------------------------------------------------
// KV record: { status, plan, current_period_end (unix secs), customer, subscription }
async function getMember(env, email) {
  email = normEmail(email);
  if (!email || !env.MEMBERS) return null;
  try {
    const raw = await env.MEMBERS.get('m:' + email);
    if (!raw) return null;
    const rec = JSON.parse(raw);
    const active = rec.status === 'active' || rec.status === 'trialing';
    const notExpired = !rec.current_period_end || rec.current_period_end * 1000 > Date.now() - 3 * 24 * 3600 * 1000; // 3-day grace
    return active && notExpired ? rec : null;
  } catch (e) { return null; }
}
async function setMember(env, email, rec) {
  email = normEmail(email);
  if (!email || !env.MEMBERS) return;
  await env.MEMBERS.put('m:' + email, JSON.stringify(rec));
}

// ---- Stripe ---------------------------------------------------------------
function form(obj) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v != null) p.append(k, String(v));
  return p.toString();
}
async function stripe(env, path, body) {
  const res = await fetch('https://api.stripe.com/v1/' + path, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' },
    body: form(body),
  });
  return res.json();
}
// Verify Stripe webhook signature (t=..,v1=..) with Web Crypto HMAC-SHA256.
async function verifyStripe(raw, sigHeader, secret) {
  try {
    const parts = Object.fromEntries((sigHeader || '').split(',').map((kv) => kv.split('=')));
    const t = parts.t, v1 = parts.v1;
    if (!t || !v1) return false;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(t + '.' + raw));
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hex.length !== v1.length) return false;
    let ok = 0; for (let i = 0; i < hex.length; i++) ok |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
    return ok === 0;
  } catch (e) { return false; }
}

async function anthropic(env, payload) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

// ---- Scheduling links -------------------------------------------------------
// KV: 'sched:cfg:<slug>' = { slug, title, durationMin, days: [{dow 0-6, startMin, endMin}] }
//     'sched:bookings:<slug>' = [{ id, start, end, name, email, note, synced }]
// The link only knows the weekly availability template, not your real calendar
// busy times (the worker never sees your Google token). The app itself is the
// one that reconciles bookings into the real calendar and can flag a clash.
function timeMinLabel(m) { const h = Math.floor(m / 60), mm = m % 60; const ap = h >= 12 ? 'PM' : 'AM'; const hr = h % 12 === 0 ? 12 : h % 12; return `${hr}:${String(mm).padStart(2, '0')} ${ap}`; }
async function getSchedCfg(env, slug) {
  if (!env.MEMBERS) return null;
  const raw = await env.MEMBERS.get('sched:cfg:' + slug);
  return raw ? JSON.parse(raw) : null;
}
async function getBookings(env, slug) {
  if (!env.MEMBERS) return [];
  const raw = await env.MEMBERS.get('sched:bookings:' + slug);
  return raw ? JSON.parse(raw) : [];
}
function buildSlots(cfg, days) {
  const out = [];
  const now = Date.now();
  for (let d = 0; d < days; d++) {
    const day = new Date(now + d * 864e5);
    const dow = day.getDay();
    for (const win of (cfg.days || [])) {
      if (win.dow !== dow) continue;
      const base = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
      for (let m = win.startMin; m + cfg.durationMin <= win.endMin; m += cfg.durationMin) {
        const start = base + m * 60000;
        if (start > now) out.push(start);
      }
    }
  }
  return out.sort((a, b) => a - b);
}
function bookingPage(cfg, slots, booked) {
  const takenSet = new Set(booked.map((b) => b.start));
  const free = slots.filter((s) => !takenSet.has(s));
  const rows = free.slice(0, 60).map((s) => {
    const d = new Date(s);
    const label = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + ' at ' + timeMinLabel(d.getHours() * 60 + d.getMinutes());
    return `<button class="slot" data-start="${s}">${label}</button>`;
  }).join('');
  return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Book time with ${cfg.title || 'me'}</title>
<body style="margin:0;min-height:100vh;background:#0b0f10;color:#eee;font-family:-apple-system,system-ui,sans-serif;padding:32px 16px">
<div style="max-width:480px;margin:0 auto">
<h1 style="font-weight:800;margin-bottom:4px">${cfg.title || 'Book a time'}</h1>
<p style="color:#9aa;margin-top:0">${cfg.durationMin} minute meeting. Pick a time below.</p>
<div id="slots" style="display:flex;flex-direction:column;gap:8px;margin-top:20px">${rows || '<p style="color:#9aa">No open times right now.</p>'}</div>
<div id="form" style="display:none;margin-top:20px">
<input id="name" placeholder="Your name" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #333;background:#161a1b;color:#eee;margin-bottom:8px">
<input id="email" placeholder="Your email" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #333;background:#161a1b;color:#eee;margin-bottom:8px">
<textarea id="note" placeholder="Anything to add, optional" rows="3" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #333;background:#161a1b;color:#eee;margin-bottom:8px"></textarea>
<button id="confirm" style="width:100%;padding:12px;border-radius:10px;border:none;background:#f5d060;color:#111;font-weight:800;cursor:pointer">Confirm</button>
</div>
<div id="done" style="display:none;color:#4ade80;margin-top:20px">Booked. You are all set.</div>
</div>
<script>
let chosen = null;
document.getElementById('slots').addEventListener('click', (e) => {
  if (!e.target.dataset.start) return;
  chosen = e.target.dataset.start;
  document.getElementById('form').style.display = 'block';
  document.getElementById('form').scrollIntoView({behavior:'smooth'});
});
document.getElementById('confirm').addEventListener('click', async () => {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const note = document.getElementById('note').value.trim();
  if (!name || !email || !chosen) return;
  const res = await fetch(location.pathname, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ start: Number(chosen), name, email, note }) });
  if (res.ok) { document.getElementById('slots').style.display = 'none'; document.getElementById('form').style.display = 'none'; document.getElementById('done').style.display = 'block'; }
});
</script>
</body>`;
}

const SUCCESS_PAGE = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>You're in — Out Past</title>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0f10;color:#eee;font-family:-apple-system,system-ui,sans-serif">
<div style="text-align:center;max-width:420px;padding:32px">
<div style="font-size:52px">✦</div>
<h1 style="font-weight:800;margin:12px 0">You're in.</h1>
<p style="color:#9aa;line-height:1.6">Your membership is active. Head back to Out Past and your AI mentor is unlocked. You can close this tab.</p>
</div></body>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    // Public scheduling link: GET renders the booking page, POST books a slot.
    const bookMatch = url.pathname.match(/^\/book\/([a-z0-9-]+)$/i);
    if (bookMatch) {
      const slug = bookMatch[1];
      const cfg = await getSchedCfg(env, slug);
      if (!cfg) return html('<p style="font-family:sans-serif;color:#eee;background:#0b0f10;padding:40px">This link is not set up.</p>', 404);
      if (request.method === 'GET') {
        const slots = buildSlots(cfg, 14);
        const booked = await getBookings(env, slug);
        return html(bookingPage(cfg, slots, booked));
      }
      if (request.method === 'POST') {
        let body; try { body = await request.json(); } catch (e) { return json({ error: 'Invalid body' }, 400); }
        const start = Number(body.start);
        if (!start || !body.name || !body.email) return json({ error: 'Missing fields' }, 400);
        const slots = buildSlots(cfg, 14);
        const bookings = await getBookings(env, slug);
        const taken = new Set(bookings.map((b) => b.start));
        if (!slots.includes(start) || taken.has(start)) return json({ error: 'That time is no longer open' }, 409);
        bookings.push({ id: crypto.randomUUID(), start, end: start + cfg.durationMin * 60000, name: String(body.name).slice(0, 120), email: String(body.email).slice(0, 200), note: String(body.note || '').slice(0, 1000), synced: false });
        await env.MEMBERS.put('sched:bookings:' + slug, JSON.stringify(bookings));
        return json({ ok: true }, 200);
      }
    }

    // App-only scheduling admin: create/update the availability config, and pull
    // + acknowledge new bookings to sync into the real calendar. Protected by a
    // shared secret set once with `wrangler secret put SCHED_SECRET`, never
    // shipped in the app.
    if (url.pathname === '/sched/config' && request.method === 'POST') {
      if (!env.SCHED_SECRET || request.headers.get('x-sched-secret') !== env.SCHED_SECRET) return json({ error: 'Unauthorized' }, 401);
      let body; try { body = await request.json(); } catch (e) { return json({ error: 'Invalid body' }, 400); }
      const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!slug) return json({ error: 'Missing slug' }, 400);
      await env.MEMBERS.put('sched:cfg:' + slug, JSON.stringify({ slug, title: body.title || '', durationMin: body.durationMin || 30, days: body.days || [] }));
      return json({ ok: true, slug }, 200);
    }
    if (url.pathname === '/sched/bookings' && request.method === 'POST') {
      if (!env.SCHED_SECRET || request.headers.get('x-sched-secret') !== env.SCHED_SECRET) return json({ error: 'Unauthorized' }, 401);
      let body; try { body = await request.json(); } catch (e) { return json({ error: 'Invalid body' }, 400); }
      const slug = String(body.slug || '').trim().toLowerCase();
      if (!slug) return json({ error: 'Missing slug' }, 400);
      let bookings = await getBookings(env, slug);
      if (Array.isArray(body.ackIds) && body.ackIds.length) {
        const ack = new Set(body.ackIds);
        bookings = bookings.map((b) => ack.has(b.id) ? { ...b, synced: true } : b);
        await env.MEMBERS.put('sched:bookings:' + slug, JSON.stringify(bookings));
      }
      return json({ bookings: bookings.filter((b) => !b.synced) }, 200);
    }

    // Stripe webhook (Stripe POSTs here with a stripe-signature header).
    const sig = request.headers.get('stripe-signature');
    if (request.method === 'POST' && sig) {
      const raw = await request.text();
      if (!env.STRIPE_WEBHOOK_SECRET || !(await verifyStripe(raw, sig, env.STRIPE_WEBHOOK_SECRET))) {
        return json({ error: 'bad signature' }, 400);
      }
      let evt; try { evt = JSON.parse(raw); } catch (e) { return json({ error: 'bad json' }, 400); }
      const obj = evt.data && evt.data.object ? evt.data.object : {};
      try {
        if (evt.type === 'checkout.session.completed') {
          const email = normEmail(obj.customer_details && obj.customer_details.email) || normEmail(obj.metadata && obj.metadata.email);
          if (email) await setMember(env, email, { status: 'active', plan: (obj.metadata && obj.metadata.plan) || 'monthly', customer: obj.customer, subscription: obj.subscription, current_period_end: 0 });
        } else if (evt.type === 'customer.subscription.updated' || evt.type === 'customer.subscription.created') {
          const email = normEmail(obj.metadata && obj.metadata.email);
          if (email) await setMember(env, email, { status: obj.status, plan: (obj.metadata && obj.metadata.plan) || 'monthly', customer: obj.customer, subscription: obj.id, current_period_end: obj.current_period_end || 0 });
        } else if (evt.type === 'customer.subscription.deleted') {
          const email = normEmail(obj.metadata && obj.metadata.email);
          if (email) await setMember(env, email, { status: 'canceled', plan: (obj.metadata && obj.metadata.plan) || 'monthly', customer: obj.customer, subscription: obj.id, current_period_end: obj.current_period_end || 0 });
        }
      } catch (e) { /* swallow — return 200 so Stripe doesn't retry-storm */ }
      return json({ received: true }, 200);
    }

    if (request.method === 'GET') {
      if (url.searchParams.get('paid') === '1') return html(SUCCESS_PAGE);
      return json({ ok: true, service: 'grow-gai' }, 200);
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'Missing ANTHROPIC_API_KEY' }, 500);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'Invalid body' }, 400); }
    const email = normEmail(body.email);

    // Membership status check (app calls this to show/hide the paywall).
    if (body.mode === 'status') {
      const m = await getMember(env, email);
      return json({ member: !!m, plan: m ? m.plan : null, until: m ? m.current_period_end : null }, 200);
    }

    // Start a checkout (returns a Stripe URL the app opens in the browser).
    if (body.mode === 'checkout') {
      if (!env.STRIPE_SECRET_KEY) return json({ error: 'Payments not configured yet' }, 200);
      if (!email) return json({ error: 'Sign in first' }, 200);
      const plan = body.plan === 'annual' ? 'annual' : 'monthly';
      const price = plan === 'annual' ? env.STRIPE_PRICE_ANNUAL : env.STRIPE_PRICE_MONTHLY;
      const base = env.APP_URL || url.origin;
      const session = await stripe(env, 'checkout/sessions', {
        'mode': 'subscription',
        'line_items[0][price]': price,
        'line_items[0][quantity]': 1,
        'customer_email': email,
        'success_url': base + '/?paid=1',
        'cancel_url': base + '/?canceled=1',
        'billing_address_collection': 'required',
        'automatic_tax[enabled]': 'true',
        'metadata[email]': email,
        'metadata[plan]': plan,
        'subscription_data[metadata][email]': email,
        'subscription_data[metadata][plan]': plan,
      });
      if (session && session.url) return json({ url: session.url }, 200);
      return json({ error: (session && session.error && session.error.message) || 'Checkout failed' }, 200);
    }

    // Video search (FREE feature, ungated). Official YouTube Data API, cached in
    // KV so many users pulling the same people cost almost no quota. Real video
    // ids + real publish dates. Falls back to the app's keyless scrape if the
    // key isn't set or the API errors.
    if (body.mode === 'ytsearch') {
      const q = (typeof body.query === 'string' ? body.query : '').trim().slice(0, 200);
      if (!q) return json({ videos: [] }, 200);
      if (!env.YOUTUBE_API_KEY) return json({ videos: [], error: 'no_key' }, 200);
      const cacheKey = 'yt:' + q.toLowerCase();
      try { if (env.MEMBERS) { const c = await env.MEMBERS.get(cacheKey); if (c) return json({ videos: JSON.parse(c), cached: true }, 200); } } catch (e) {}
      try {
        const api = 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=50&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent((env.YOUTUBE_API_KEY || '').trim());
        const res = await fetch(api);
        const data = await res.json();
        if (data.error) return json({ videos: [], error: (data.error.message || 'yt_error') }, 200);
        const videos = (data.items || [])
          .filter((it) => it.id && it.id.videoId)
          .map((it) => ({ id: it.id.videoId, title: decodeEntities((it.snippet && it.snippet.title) || ''), channel: decodeEntities((it.snippet && it.snippet.channelTitle) || ''), published: (it.snippet && it.snippet.publishedAt) || '' }))
          .filter((v) => v.title);
        try { if (env.MEMBERS && videos.length) await env.MEMBERS.put(cacheKey, JSON.stringify(videos), { expirationTtl: 21600 }); } catch (e) {}
        return json({ videos }, 200);
      } catch (e) { return json({ videos: [], error: 'upstream' }, 200); }
    }

    // ---- Gate: everything below is paid AI. Non-members get a locked reply
    // and the app falls back to the free on-device KB / ruleset. ----
    const member = await getMember(env, email);
    if (!member) return json({ locked: true, error: 'membership_required' }, 200);

    // Plan-my-day: estimate minutes per task.
    if (body.mode === 'schedule') {
      const tasks = Array.isArray(body.tasks) ? body.tasks.filter((t) => typeof t === 'string' && t.trim()).slice(0, 10).map((t) => t.slice(0, 200)) : [];
      if (!tasks.length) return json({ error: 'No tasks' }, 400);
      const sys = SCHEDULE_SYSTEM + (typeof body.context === 'string' && body.context ? '\n\nContext about the user (use to judge, do not repeat):\n' + body.context.slice(0, 800) : '');
      const userMsg = 'Tasks for today (' + tasks.length + '):\n' + tasks.map((t, i) => (i + 1) + '. ' + t).join('\n') + '\n\nReturn the JSON array of minute counts now.';
      try {
        const data = await anthropic(env, { model: MODEL, max_tokens: 120, system: sys, messages: [{ role: 'user', content: userMsg }] });
        if (data.error) return json({ error: data.error.message || 'AI error' }, 200);
        const text = data.content && data.content[0] && data.content[0].text ? data.content[0].text : '';
        const mm = text.match(/\[[^\]]*\]/);
        let estimates = mm ? JSON.parse(mm[0]) : [];
        estimates = (Array.isArray(estimates) ? estimates : []).map((n) => Math.max(15, Math.min(240, Math.round(Number(n) || 0))));
        if (estimates.length !== tasks.length) return json({ error: 'Bad estimate count' }, 200);
        return json({ estimates }, 200);
      } catch (e) { return json({ error: 'Upstream error' }, 200); }
    }

    // Mission breakdown (Opus 4.8): turn a mission into weekly themes + this
    // week's daily tasks. Occasional, so the premium model is cheap here.
    if (body.mode === 'plan') {
      const northStar = (typeof body.northStar === 'string' ? body.northStar : '').slice(0, 400);
      const mission = body.mission || {};
      const title = (typeof mission.title === 'string' ? mission.title : '').slice(0, 200);
      // Horizon can be as short as 1 week or as long as 1 year (52 weeks).
      const weeks = Math.max(1, Math.min(52, Math.round(body.weeks) || (mission.months || 4) * 4));
      const months = Math.max(1, Math.round(weeks / 4));
      const week = Math.max(1, Math.min(weeks, body.week || 1));
      if (!title) return json({ error: 'No mission' }, 200);
      const profile = body.profile || {};
      const progress = body.progress || {};
      const description = (typeof body.description === 'string' ? body.description : '').slice(0, 3000);
      const strategy = (typeof body.strategy === 'string' ? body.strategy : '').slice(0, 40000);
      const journal = (typeof body.journal === 'string' ? body.journal : '').slice(0, 900);
      const commitments = Array.isArray(body.commitments) ? body.commitments.slice(0, 40).map((c) => String(c).slice(0, 100)) : [];
      const sys = [
        "You are KAI, a ruthless execution engine inside Out Past. You do not coddle and you do not have mercy. You take a goal, a deadline, and a strategy, and you spread the work across the days so the target is HIT ON TIME, no matter who they are.",
        strategy ? "The user has GIVEN you a strategy. Your job is NOT to invent your own — it is to SPREAD their strategy across the timeline and turn it into concrete daily execution. Follow their plan, sequence its phases across the weeks, and convert each phase into real actions." : "",
        "Every task must be real EXECUTION that produces, ships, or contacts at volume — build it, film it, write it, publish it, DM 50 of them, launch it. NEVER give planning-only, research-only, or thinking-only days. 'List buyer types' or 'draft a headline' alone is weak — turn it into output and volume.",
        "You never soften a plan to make it comfortable. Heavy days. Push their limits. Front-load the important work. Plan around their fixed commitments (never over them); load their free time hard.",
        "If behind pace, intensify. If ahead, push further. Reply with ONLY valid JSON — no markdown, no prose, no code fences."
      ].filter(Boolean).join(' ');
      const ctx = []
      if (strategy) ctx.push('THE STRATEGY TO EXECUTE (spread THIS across the ' + weeks + ' weeks — do not replace it, do not invent your own; distribute its phases and turn them into heavy daily execution):\n' + strategy);
      if (description) ctx.push('WHAT THIS ACTUALLY IS (context, plan off this, do not guess from the name): ' + description);
      if (profile.role) ctx.push('They are: ' + String(profile.role).slice(0, 120) + '.');
      if (profile.problem) ctx.push('Their weakness: ' + String(profile.problem).slice(0, 120) + '.');
      if (journal) ctx.push('Recent notes from their journal: ' + journal);
      if (progress.done != null && progress.planned != null) ctx.push('Recent pace: ' + progress.done + ' of ' + progress.planned + ' planned tasks done in the last 7 days.');
      if (commitments.length) ctx.push('This week they already have these fixed commitments (do NOT schedule over them, work around them): ' + commitments.join('; ') + '.');
      const user = 'North star (10-year): ' + (northStar || 'grow relentlessly') + '\nMission (the goal + deadline): "' + title + '" — a ' + weeks + '-week lock-in. They are on WEEK ' + week + ' of ' + weeks + '.\n' + (ctx.length ? ctx.join('\n') + '\n' : '') + '\n' + (strategy ? 'Spread the strategy above across ALL ' + weeks + ' weeks so it finishes by the deadline. ' : 'Work backward from the ' + weeks + '-week deadline. ') + 'Plan the WHOLE mission, every one of the ' + weeks + ' weeks, day by day — not just this week. Return EXACTLY ' + weeks + ' week object' + (weeks === 1 ? '' : 's') + ' in "calendar" and EXACTLY ' + weeks + ' theme' + (weeks === 1 ? '' : 's') + ' in "weeks". No more, no fewer. Scale the total workload to fit ' + weeks + ' week' + (weeks === 1 ? '' : 's') + ', do not plan past the deadline. Return JSON exactly like: {"weeks":["Week 1: <theme>", ... one short theme per week, ' + weeks + ' total],"calendar":[{"week":1,"days":{"mon":["task",...],"tue":[...],"wed":[...],"thu":[...],"fri":[...],"sat":[...],"sun":[...]}}, ... one object per week for ALL ' + weeks + ' weeks]}. Every task must be concrete output or volume (create/ship/publish/film/contact at volume), NEVER planning-only or research-only. Heavy but doable. Each task one short imperative line, max 12 words. Give as many tasks as the day genuinely needs — typically 4 to 7 Mon–Fri, 2 on Sat, 1 on Sun. Later weeks escalate (more building, more outreach, closing).';
      try {
        const data = await anthropic(env, { model: 'claude-opus-4-8', max_tokens: 32000, system: sys, messages: [{ role: 'user', content: user }] });
        if (data.error) return json({ error: data.error.message || 'AI error' }, 200);
        const text = data.content && data.content[0] && data.content[0].text ? data.content[0].text : '';
        const mm = text.match(/\{[\s\S]*\}/);
        const plan = mm ? JSON.parse(mm[0]) : null;
        if (!plan || (!Array.isArray(plan.calendar) && !plan.days)) return json({ error: 'Bad plan' }, 200);
        return json({ plan }, 200);
      } catch (e) { return json({ error: 'Upstream error' }, 200); }
    }

    // Chat (true KB miss fallback).
    let messages = Array.isArray(body.messages) ? body.messages : [];
    const context = typeof body.context === 'string' ? body.context : '';
    messages = messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!messages.length) return json({ error: 'No messages' }, 400);
    const system = context ? SYSTEM + '\n\nWhat we know about this user right now (use it to personalize, do not quote it):\n' + context.slice(0, 1500) : SYSTEM;
    try {
      const data = await anthropic(env, { model: MODEL, max_tokens: 300, system, messages });
      if (data.error) return json({ error: data.error.message || 'AI error' }, 200);
      const reply = data.content && data.content[0] && data.content[0].text ? data.content[0].text : '';
      return json({ reply }, 200);
    } catch (e) { return json({ error: 'Upstream error' }, 200); }
  },
};
