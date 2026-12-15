import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import "../../styles/security-center.css";

const FILTERS = [
  { value: "", label: "All activity" },
  { value: "LOGIN_FAILED", label: "Failed sign-ins" },
  { value: "LOGIN_SUCCEEDED", label: "Successful sign-ins" },
  { value: "PASSWORD_RESET_REQUESTED", label: "Password reset requests" },
  { value: "PASSWORD_RESET_REJECTED", label: "Rejected reset attempts" },
  { value: "PASSWORD_RESET_COMPLETED", label: "Password changes" }
];
const labelFor = value => String(value || "").replaceAll("_", " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const dateFor = value => value ? new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "—";

export function SecurityCenterTab({ active }) {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!active) return;
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({ limit: "100", ...(filter ? { type: filter } : {}) });
      const result = await apiRequest(`/security/events?${query.toString()}`);
      setEvents(result.events || []);
    } catch (err) {
      setError(err.message || "Security activity could not be loaded.");
    } finally { setLoading(false); }
  }, [active, filter]);
  useEffect(() => { void load(); }, [load]);

  const failed = events.filter(event => event.action === "LOGIN_FAILED" || event.action === "PASSWORD_RESET_REJECTED").length;
  const authEvents = events.filter(event => event.source === "security").length;
  const auditEvents = events.filter(event => event.source === "audit").length;

  return <section className="security-center">
    <div className="security-center-intro">
      <div><span className="security-eyebrow">PROTECTION & ACCOUNTABILITY</span><h2>Security & audit centre</h2><p>Review authentication activity and important actions performed in the library workspace.</p></div>
      <button className="security-refresh" type="button" onClick={() => void load()} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh activity"}</button>
    </div>
    <div className="security-metrics">
      <article><span>Events shown</span><strong>{events.length}</strong><small>Most recent 100 records</small></article>
      <article><span>Authentication events</span><strong>{authEvents}</strong><small>Sign-ins and recovery activity</small></article>
      <article><span>Audit actions</span><strong>{auditEvents}</strong><small>Recorded library operations</small></article>
      <article><span>Failed / rejected</span><strong>{failed}</strong><small>Within the current result set</small></article>
    </div>
    <div className="security-feed-head"><div><h3>Recent activity</h3><p>Personal details and raw audit payloads are intentionally hidden.</p></div>
      <label>Filter activity<select value={filter} onChange={event => setFilter(event.target.value)}>{FILTERS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
    </div>
    {error ? <div className="security-state security-error" role="alert">{error}<button type="button" onClick={() => void load()}>Try again</button></div> : null}
    {!error && loading && !events.length ? <div className="security-state">Loading security activity…</div> : null}
    {!error && !loading && !events.length ? <div className="security-state">No matching activity has been recorded yet.</div> : null}
    {events.length ? <div className="security-table-wrap"><table className="security-table"><thead><tr><th>Activity</th><th>Performed by</th><th>Source</th><th>IP address</th><th>Date & time</th></tr></thead>
      <tbody>{events.map(event => <tr key={event.id}>
        <td><span className={`security-event-tag ${event.action?.includes("FAILED") || event.action?.includes("REJECTED") ? "is-warning" : event.action?.includes("SUSPENDED") ? "is-danger" : "is-normal"}`}>{labelFor(event.action)}</span>{event.entity_type ? <small className="security-entity">{labelFor(event.entity_type)}</small> : null}</td>
        <td>{event.actor_name || "Unknown"}</td><td><span className="security-source">{event.source === "security" ? "Authentication" : "Audit log"}</span></td>
        <td className="security-ip">{event.ip_address || "—"}</td><td>{dateFor(event.created_at)}</td>
      </tr>)}</tbody></table></div> : null}
    <p className="security-footnote">This view is read-only. It does not expose passwords, reset tokens, learner contact details or full audit metadata.</p>
  </section>;
}
