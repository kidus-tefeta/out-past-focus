// Settings — a centered popup card over the app. Click outside (or Esc) to close.
// Holds the account, the calendar-to-planning sync (with a per-calendar picker),
// membership, daily targets and the non-negotiables shortcut.
import React, { useState, useEffect } from "react"
import { fmtRelative } from "../lib/format.js"
import { loadTargetHours, saveTargetHours, targetLabel, TARGET_MIN, TARGET_MAX } from "../lib/targets.js"

export default function Settings({ status, lastSync, onClose, onLogout, onConnect, onEditGoals, member, onUpgrade, idealSleep, onIdealSleep, calSync, onCalSync, calSyncIds = [], onCalSyncIds }) {
  // Target productive hours per day: what the daily capacity and the % are measured against.
  const [target, setTarget] = useState(() => loadTargetHours())
  const [targetSaved, setTargetSaved] = useState(false)
  function commitTarget(v) {
    const clean = saveTargetHours(v)
    setTarget(clean)
    setTargetSaved(true)
    setTimeout(() => setTargetSaved(false), 1500)
  }

  // Ideal sleep per day: how much rest actually counts. Sleep past this stops
  // being rest and falls back into the awake day as wasted time. Blank = no cap.
  const [sleepH, setSleepH] = useState(() => (idealSleep != null ? String(idealSleep) : ''))
  const [sleepSaved, setSleepSaved] = useState(false)
  function commitSleep(v) {
    const n = parseFloat(v)
    if (String(v).trim() === '' || isNaN(n)) { setSleepH(''); if (onIdealSleep) onIdealSleep(null) }
    else { const clean = Math.min(16, Math.max(1, Math.round(n * 2) / 2)); setSleepH(String(clean)); if (onIdealSleep) onIdealSleep(clean) }
    setSleepSaved(true)
    setTimeout(() => setSleepSaved(false), 1500)
  }

  // Your calendars, for the sync picker. Loaded once the sync is turned on so we
  // only ask Google for the list when it is actually needed.
  const [cals, setCals] = useState([])
  const [calsLoading, setCalsLoading] = useState(false)
  useEffect(() => {
    let alive = true
    if (!calSync || !(window.kd && window.kd.calendar && window.kd.calendar.list)) return
    setCalsLoading(true)
    window.kd.calendar.list().then((list) => {
      if (!alive) return
      setCals(Array.isArray(list) ? list : [])
      setCalsLoading(false)
    }).catch(() => { if (alive) { setCals([]); setCalsLoading(false) } })
    return () => { alive = false }
  }, [calSync])

  const sel = new Set(calSyncIds || [])
  function toggleCal(id) {
    const next = new Set(sel)
    if (next.has(id)) next.delete(id); else next.add(id)
    if (onCalSyncIds) onCalSyncIds(Array.from(next))
  }

  // Close on Escape, like a real dialog.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && onClose) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const fieldStyle = { width: "100%", boxSizing: "border-box", background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "11px 13px", color: "var(--text)", fontSize: 14, outline: "none", marginTop: 6 }

  return (
    <div className="op-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose() }}>
      <div className="op-modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <div className="op-modal-head">
          <h1>Settings</h1>
          <button className="op-modal-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="op-modal-body">
          <div className="set-card">
            <div className="set-title">Your Out Past Focus account</div>
            {status?.connected ? (
              <>
                <div className="muted" style={{ marginBottom: 12 }}>Signed in with Google. Your Google Calendar is your account, so your schedule follows you across the Mac and your phone.</div>
                <div className="row-between">
                  <div>
                    <div style={{ fontWeight: 700 }}>{status?.account?.email || "Connected"}</div>
                    <div className="muted">Last synced {fmtRelative(lastSync)}</div>
                  </div>
                  <button className="btn ghost" onClick={onLogout}>Sign out</button>
                </div>
              </>
            ) : (
              <>
                <div className="muted" style={{ marginBottom: 12 }}>Sign in with Google and your Google Calendar becomes your account, synced across the Mac and your phone.</div>
                <button className="btn ghost" onClick={onConnect} style={{ color: "var(--on-gold)", background: "var(--gold)", border: "none", fontWeight: 800 }}>Sign in with Google</button>
              </>
            )}
          </div>

          <div className="set-card">
            <div className="set-title">Sync calendar to planning</div>
            <div className="muted" style={{ marginBottom: 12 }}>Pick the calendars you want in your Planning day. Each timed event on a chosen calendar shows up as its own item, left unticked, so nothing counts as done until you tick it. Calendars you leave off stay out.</div>
            <button className="btn ghost" onClick={() => onCalSync && onCalSync(!calSync)}
              style={calSync ? { color: "var(--on-gold)", background: "var(--gold)", border: "none", fontWeight: 800 } : { fontWeight: 800 }}>
              {calSync ? "On ✓" : "Off"}
            </button>

            {calSync && (
              <div className="cal-pick">
                {calsLoading ? (
                  <div className="muted" style={{ fontSize: 13 }}>Loading your calendars…</div>
                ) : cals.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>No calendars found. Make sure you are signed in with Google.</div>
                ) : (
                  <>
                    {cals.map((c) => (
                      <label key={c.id} className={`cal-row${sel.has(c.id) ? ' on' : ''}`}>
                        <input type="checkbox" checked={sel.has(c.id)} onChange={() => toggleCal(c.id)} />
                        <span className="cal-dot" style={{ background: c.color || "var(--muted)" }} />
                        <span className="cal-name">{c.name}</span>
                      </label>
                    ))}
                    {sel.size === 0 && (
                      <div className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>Pick at least one calendar. Nothing syncs until you do.</div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="set-card">
            <div className="set-title">Membership</div>
            <div className="muted" style={{ marginBottom: 12 }}>{member ? "You're an Out Past Focus member. The full AI mentor is unlocked." : "Free plan. The calendar and coded mentor are yours; unlock the live AI mentor and AI scheduling."}</div>
            {member
              ? <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--gold)', fontWeight: 800, fontSize: 14 }}>✦ Member</div>
              : <button className="btn ghost" onClick={onUpgrade} style={{ color: "var(--on-gold)", background: "var(--gold)", border: "none", fontWeight: 800 }}>✦ Unlock membership</button>}
          </div>

          <div className="set-card">
            <div className="set-title">Target productive hours per day</div>
            <div className="muted" style={{ marginBottom: 6 }}>Your daily capacity. Everything you get done is measured against this, so the big number and the percent on Daily follow it.</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
              <input type="number" min={TARGET_MIN} max={TARGET_MAX} step="0.5" value={target}
                onChange={(e) => setTarget(e.target.value)}
                onBlur={(e) => commitTarget(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commitTarget(e.target.value) }}
                style={{ ...fieldStyle, width: 110, marginTop: 0, fontSize: 20, fontWeight: 800, textAlign: "center" }} />
              <span className="muted" style={{ fontSize: 14 }}>hours a day</span>
              <button className="btn ghost" onClick={() => commitTarget(target)} style={{ color: "var(--on-gold)", background: "var(--gold)", border: "none", fontWeight: 800 }}>
                {targetSaved ? "Saved ✓" : "Save"}
              </button>
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>Now set to {targetLabel(loadTargetHours())} a day.</div>
          </div>

          <div className="set-card">
            <div className="set-title">Ideal sleep per day</div>
            <div className="muted" style={{ marginBottom: 6 }}>How much rest actually counts. A gray or Sleep block on your calendar is read as rest up to this number. Anything past it stops counting as rest and lands back in your awake day as wasted time. Leave it blank to count all of it.</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
              <input type="number" min="1" max="16" step="0.5" value={sleepH}
                onChange={(e) => setSleepH(e.target.value)}
                onBlur={(e) => commitSleep(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commitSleep(e.target.value) }}
                placeholder="off"
                style={{ ...fieldStyle, width: 110, marginTop: 0, fontSize: 20, fontWeight: 800, textAlign: "center" }} />
              <span className="muted" style={{ fontSize: 14 }}>hours a night</span>
              <button className="btn ghost" onClick={() => commitSleep(sleepH)} style={{ color: "var(--on-gold)", background: "var(--gold)", border: "none", fontWeight: 800 }}>
                {sleepSaved ? "Saved ✓" : "Save"}
              </button>
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
              {idealSleep != null ? `Now set to ${idealSleep} hours. Sleep past that counts as wasted.` : 'No cap right now, every hour of sleep counts as rest.'}
            </div>
          </div>

          <div className="set-card">
            <div className="set-title">Non-Negotiables</div>
            <div className="muted" style={{ marginBottom: 12 }}>Update your 3 non-negotiables for today.</div>
            <button className="btn ghost" onClick={onEditGoals} style={{ color: "var(--gold)", borderColor: "var(--teal-dim)" }}>
              Edit Today Goals
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
