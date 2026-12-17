import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../store/AuthProvider";
import { apiRequest } from "../lib/api";

const formatTime = value => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-KE", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
  }).format(date);
};

export function NotificationBell({ onNavigate }) {
  const { token, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [markingId, setMarkingId] = useState("");

  const load = useCallback(async () => {
    if (!token || user?.role !== "member") return;
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/notifications", { token });
      setItems(Array.isArray(result.notifications) ? result.notifications : []);
      setUnread(Number(result.unreadCount) || 0);
    } catch (err) {
      setError(err.message || "Notifications could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (item) => {
    if (markingId || updating) return;
    if (!item.read_at) {
      setMarkingId(String(item.id));
      try {
        await apiRequest("/notifications/" + encodeURIComponent(item.id) + "/read", { token, method: "PATCH" });
        setItems(current => current.map(entry => entry.id === item.id ? { ...entry, read_at: new Date().toISOString() } : entry));
        setUnread(count => Math.max(0, count - 1));
      } catch (err) {
        setError(err.message || "Could not update this notification.");
        return;
      } finally {
        setMarkingId("");
      }
    }
    setOpen(false);
    if ((item.link === "newsSection" || item.link === "profileSection") && typeof onNavigate === "function") onNavigate(item.link);
  };

  const markAllRead = async () => {
    if (updating || markingId || unread < 1) return;
    setUpdating(true);
    try {
      await apiRequest("/notifications/read-all", { token, method: "PATCH" });
      const now = new Date().toISOString();
      setItems(current => current.map(item => ({ ...item, read_at: item.read_at || now })));
      setUnread(0);
    } catch (err) {
      setError(err.message || "Could not mark notifications as read.");
    } finally {
      setUpdating(false);
    }
  };

  if (!token || user?.role !== "member") return null;

  return (
    <div className="amg-notifications">
      <button className="amg-notification-trigger" type="button"
        aria-label={unread ? unread + " unread notifications" : "Notifications"}
        aria-expanded={open} onClick={() => { setOpen(value => !value); if (!open) void load(); }}>
        <span className="amg-notification-bell" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        <span>Alerts</span>
        {unread > 0 && <b className="amg-notification-count">{unread > 99 ? "99+" : unread}</b>}
      </button>
      {open && (
        <section className="amg-notification-panel" aria-label="Your notifications" aria-busy={loading || updating || Boolean(markingId)}>
          <header className="amg-notification-heading">
            <div><strong>Notifications</strong><small>{unread} unread</small></div>
            <div className="amg-notification-tools">
              <button type="button" onClick={() => void load()} aria-label="Refresh notifications" disabled={loading}>↻ Refresh</button>
              {unread > 0 && <button type="button" onClick={() => void markAllRead()} disabled={updating || Boolean(markingId)}>{updating ? "Updating…" : "Mark all read"}</button>}
            </div>
          </header>
          {error && <div className="amg-notification-error" role="alert"><span>{error}</span><button type="button" onClick={() => void load()}>Try again</button></div>}
          {loading && <p className="amg-notification-empty" role="status">Loading your alerts…</p>}
          {!loading && !error && items.length === 0 && <div className="amg-notification-empty"><strong>You’re all caught up</strong><span>New library updates, request decisions and reading reminders will appear here.</span></div>}
          <div className="amg-notification-list" aria-label="Recent notifications">
            {items.map(item => (
              <button type="button" key={item.id}
                className={"amg-notification-item" + (item.read_at ? "" : " is-unread")}
                disabled={Boolean(markingId) || updating}
                aria-busy={markingId === String(item.id)}
                onClick={() => void markRead(item)}>
                <span className="amg-notification-dot" aria-hidden="true"></span>
                <span className="amg-notification-copy">
                  <strong>{item.title || "Library update"}</strong>
                  <span>{item.message || "There is an update to your learner account."}</span>
                  <small>{formatTime(item.created_at)}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
