import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../store/AuthProvider";
import { useLibrary } from "../store/LibraryProvider";
import { formatDate, dateMillis } from "../lib/format";

const activeStatuses = new Set(["active", "overdue", "issued"]);
const pendingStatuses = new Set(["pending", "requested", "approved"]);
const dueTimestamp = item => {
  const value = item.due_at || item.dueAt;
  if (!value) return NaN;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : NaN;
};

export function LearnerDashboard({ active = true, onNavigate, books = [], ebooks = [], posts = [] }) {
  const { user, profile } = useAuth();
  const { myLoans = [], myRequests = [], myAttendance = [], recentReads = [], refreshMember, recordMyAttendance } = useLibrary();
  const [attendanceBusy, setAttendanceBusy] = useState(false);

  useEffect(() => { void refreshMember(); }, [refreshMember]);

  const activeLoans = useMemo(() => myLoans.filter(item => activeStatuses.has(String(item.status || "").toLowerCase())), [myLoans]);
  const pendingRequests = useMemo(() => myRequests.filter(item => pendingStatuses.has(String(item.status || "").toLowerCase())), [myRequests]);
  const recentBooks = useMemo(() => [...books, ...ebooks]
    .sort((a, b) => dateMillis(b.createdAt || b.created_at) - dateMillis(a.createdAt || a.created_at))
    .slice(0, 4), [books, ebooks]);
  const sortedLoans = useMemo(() => [...activeLoans].sort((a, b) => dueTimestamp(a) - dueTimestamp(b)), [activeLoans]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdueLoans = activeLoans.filter(item => Number.isFinite(dueTimestamp(item)) && dueTimestamp(item) < today.getTime());
  const dueSoonLoans = activeLoans.filter(item => {
    const due = dueTimestamp(item);
    return Number.isFinite(due) && due >= today.getTime() && due <= today.getTime() + 3 * 86400000;
  });
  const latestUpdates = useMemo(() => [...posts].sort((a, b) => dateMillis(b.date || b.createdAt) - dateMillis(a.date || a.createdAt)).slice(0, 2), [posts]);
  const firstName = (profile?.fullName || user?.full_name || "Learner").trim().split(/\s+/)[0];
  const approved = Boolean(profile?.isApproved ?? profile?.is_approved);
  const avatar = profile?.photoURL || "";
  const isCheckedIn = myAttendance[0]?.status === "In library";
  const latestVisit = myAttendance[0] || null;
  const handleAttendanceAction = async () => {
    if (attendanceBusy || !approved) return;
    setAttendanceBusy(true);
    try { await recordMyAttendance(isCheckedIn ? "check-out" : "check-in"); }
    finally { setAttendanceBusy(false); }
  };
  const visitTime = value => value ? new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "—";

  return (
    <section id="heroSection" className={"section" + (active ? " active" : "") + " amg-learner-dashboard"}>
      <div className="learner-welcome">
        <div className="learner-welcome-copy">
          <span className="learner-kicker">AMG LEARNER SPACE</span>
          <h1>Good to see you, {firstName}.</h1>
          <p>Your next discovery is waiting. Pick up where you left off or explore something new.</p>
          <div className="learner-welcome-actions">
            <button className="btn btn-light" type="button" onClick={() => onNavigate("libShelfSection")}>Explore the library <span aria-hidden="true">↗</span></button>
            <button className="learner-welcome-link" type="button" onClick={() => onNavigate("profileSection")}>View membership <span aria-hidden="true">→</span></button>
          </div>
        </div>
        <div className="learner-welcome-profile">
          <div className="learner-avatar">{avatar ? <img src={avatar} alt="" /> : <span>{firstName.slice(0,1).toUpperCase()}</span>}</div>
          <div><strong>{profile?.fullName || user?.full_name || "AMG Learner"}</strong><span>{approved ? "Approved member" : "Membership pending"}</span></div>
          <span className="learner-member-mark">AMG<br/>MEMBER</span>
        </div>
        <div className="learner-welcome-decoration" aria-hidden="true" />
      </div>

      {!approved && (
        <div className="learner-status-notice">
          <span className="learner-status-icon">i</span>
          <div><strong>Your membership is being reviewed</strong><p>You can browse the catalogue while the librarian reviews your application. Borrowing access becomes available after approval.</p></div>
          <button type="button" onClick={() => onNavigate("profileSection")}>View status</button>
        </div>
      )}

      <section className="learner-attendance-card" aria-labelledby="learner-attendance-title">
        <div className="learner-attendance-copy">
          <span className="learner-kicker">YOUR LIBRARY VISIT</span>
          <h2 id="learner-attendance-title">{isCheckedIn ? "You're checked in." : "Visiting the library today?"}</h2>
          <p>{isCheckedIn ? "Your visit is active. Remember to check out when you leave so your attendance record stays accurate." : "Check in when you arrive and check out when you leave. Your visit will appear automatically in the librarian's attendance register."}</p>
          <div className="learner-attendance-meta">
            <span className={"learner-attendance-indicator" + (isCheckedIn ? " is-inside" : "")}></span>
            <strong>{isCheckedIn ? "Currently in library" : "Not currently checked in"}</strong>
            {latestVisit?.checkInAt ? <small>Last visit: {visitTime(latestVisit.checkInAt)}</small> : null}
          </div>
        </div>
        <button className={"learner-attendance-action" + (isCheckedIn ? " is-checkout" : "")} type="button" onClick={handleAttendanceAction} disabled={!approved || attendanceBusy}>
          <span aria-hidden="true">{isCheckedIn ? "↗" : "↓"}</span>
          {attendanceBusy ? "Updating attendance…" : isCheckedIn ? "Check out of library" : "Check in to library"}
        </button>
        {!approved ? <small className="learner-attendance-note">Self-service attendance is available after your membership is approved.</small> : <small className="learner-attendance-note">Securely recorded against your membership · Kenya time</small>}
      </section>

      <div className="learner-section-heading">
        <div><span className="learner-kicker">YOUR LIBRARY AT A GLANCE</span><h2>Your reading activity</h2></div>
        <button type="button" onClick={() => onNavigate("profileSection")}>See all activity <span aria-hidden="true">→</span></button>
      </div>
      <div className="learner-stat-grid">
        <article className="learner-stat-card"><span className="learner-stat-icon green">▤</span><div><strong>{activeLoans.length}</strong><span>Active loans</span></div><small>Books with you</small></article>
        <article className="learner-stat-card"><span className="learner-stat-icon blue">◷</span><div><strong>{pendingRequests.length}</strong><span>Requests in progress</span></div><small>Awaiting an update</small></article>
        <article className="learner-stat-card"><span className="learner-stat-icon amber">▣</span><div><strong>{books.length + ebooks.length}</strong><span>Library resources</span></div><small>Print and digital</small></article>
        <article className="learner-stat-card"><span className="learner-stat-icon green">↗</span><div><strong>{recentReads.length}</strong><span>Recent reads</span></div><small>Your reading activity</small></article>
      </div>

      {(overdueLoans.length > 0 || dueSoonLoans.length > 0) && <div className={"learner-due-notice" + (overdueLoans.length ? " is-overdue" : "")}>
        <span className="learner-due-indicator" aria-hidden="true" />
        <div><strong>{overdueLoans.length ? `${overdueLoans.length} book${overdueLoans.length === 1 ? "" : "s"} overdue` : `${dueSoonLoans.length} book${dueSoonLoans.length === 1 ? "" : "s"} due soon`}</strong><p>{overdueLoans.length ? "Please contact the librarian or return overdue books as soon as possible." : "A few of your borrowed books are due within the next three days."}</p></div>
        <button type="button" onClick={() => onNavigate("profileSection")}>Review loans</button>
      </div>}

      <div className="learner-dashboard-columns">
        <section className="learner-dashboard-panel learner-books-panel">
          <div className="learner-panel-heading"><div><span className="learner-kicker">FRESH FROM THE SHELF</span><h2>Recently added</h2></div><button type="button" onClick={() => onNavigate("libShelfSection")}>View catalogue <span aria-hidden="true">→</span></button></div>
          {recentBooks.length ? <div className="learner-recent-books">{recentBooks.map(book => (
            <button className="learner-book-item" key={book.id} type="button" onClick={() => onNavigate("libShelfSection")}>
              <span className="learner-book-cover">{book.coverUrl ? <img src={book.coverUrl} alt="" loading="lazy"/> : <span>AMG<br/>READ</span>}</span>
              <span className="learner-book-copy"><strong>{book.title}</strong><small>{book.author || "AMG Library"}</small><em>{book.catalogueType === "ebook" || book.fileName ? "Digital resource" : "Print book"}</em></span>
              <span className="learner-book-arrow">↗</span>
            </button>
          ))}</div> : <div className="learner-empty-state"><span>▤</span><strong>Your next read will appear here</strong><p>New books added to the catalogue will show up in this space.</p><button type="button" onClick={() => onNavigate("libShelfSection")}>Browse catalogue</button></div>}
        </section>

        <section className="learner-dashboard-panel learner-loans-panel">
          <div className="learner-panel-heading"><div><span className="learner-kicker">KEEP ON TRACK</span><h2>My borrowing</h2></div><button type="button" onClick={() => onNavigate("profileSection")}>View all <span aria-hidden="true">→</span></button></div>
          {activeLoans.length ? <div className="learner-loan-list">{sortedLoans.slice(0,3).map(item => (
            <article className="learner-loan-item" key={item.id}><span className="learner-loan-symbol">▤</span><div><strong>{item.book_title || item.bookTitle || "Library book"}</strong><small>{dueTimestamp(item) < today.getTime() ? "Overdue · " : "Due "}{formatDate(item.due_at || item.dueAt)}</small></div><span className={String(item.status).toLowerCase() === "overdue" ? "loan-status overdue" : "loan-status"}>{String(item.status || "active").replace(/^./, x => x.toUpperCase())}</span></article>
          ))}</div> : <div className="learner-empty-state compact"><span>◷</span><strong>No active loans</strong><p>When you borrow a book, its due date and status will appear here.</p><button type="button" onClick={() => onNavigate("libShelfSection")}>Find a book</button></div>}
        </section>
      </div>

      <section className="learner-dashboard-panel learner-reading-panel">
        <div className="learner-panel-heading"><div><span className="learner-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Recently opened</h2></div><button type="button" onClick={() => onNavigate("libShelfSection")}>Open Lib Shelf <span aria-hidden="true">→</span></button></div>
        {recentReads.length ? <div className="learner-reading-list">{recentReads.slice(0, 4).map(item => (
          <button className="learner-reading-item" key={item.id} type="button" onClick={() => { window.dispatchEvent(new CustomEvent("amg:resume-reading", { detail: { id: item.id } })); onNavigate("libShelfSection"); }}>
            <span className="learner-reading-cover">{item.coverUrl ? <img src={item.coverUrl} alt="" loading="lazy"/> : <span>AMG</span>}</span>
            <span className="learner-reading-copy"><strong>{item.title}</strong><small>{item.author || "Digital reading resource"}</small><em>{item.totalPages ? `Page ${item.pageNumber} of ${item.totalPages} · ${item.progressPercent}% complete` : `Last opened ${formatDate(item.openedAt)}`}</em>{item.totalPages ? <span className="learner-reading-progress"><i style={{ width: item.progressPercent + "%" }} /></span> : null}</span>
            <span className="learner-reading-arrow" aria-hidden="true">→</span>
          </button>
        ))}</div> : <div className="learner-reading-empty"><strong>Your reading journey starts here</strong><p>Open a PDF or download an EPUB from the Lib Shelf and it will appear here for quick access.</p><button type="button" onClick={() => onNavigate("libShelfSection")}>Explore digital books</button></div>}
        <p className="learner-reading-note">Your last PDF page and reading percentage are saved automatically on this device for your account.</p>
      </section>

      <section className="learner-quick-links">
        <button type="button" onClick={() => onNavigate("libShelfSection")}><span className="quick-link-icon green">⌕</span><span><strong>Find a book</strong><small>Search print and digital titles</small></span><b>→</b></button>
        <button type="button" onClick={() => onNavigate("profileSection")}><span className="quick-link-icon blue">▣</span><span><strong>Membership card</strong><small>View or download your card</small></span><b>→</b></button>
        <button type="button" onClick={() => onNavigate("newsSection")}><span className="quick-link-icon amber">◉</span><span><strong>Library updates</strong><small>Announcements and events</small></span><b>→</b></button>
      </section>

      <section className="learner-updates-panel">
        <div className="learner-panel-heading"><div><span className="learner-kicker">FROM THE LIBRARY</span><h2>News & announcements</h2></div><button type="button" onClick={() => onNavigate("newsSection")}>All updates <span aria-hidden="true">→</span></button></div>
        {latestUpdates.length ? <div className="learner-update-list">{latestUpdates.map(post => <article key={post.id}><span>{post.announcementKind || "UPDATE"}</span><div><strong>{post.title}</strong><p>{post.body}</p></div></article>)}</div> : <p className="learner-no-updates">Library announcements and upcoming events will appear here.</p>}
      </section>
      <div className="learner-dashboard-footer"><span>AMG LIBRARY</span><strong>Learn. Discover. Grow.</strong><span>Every page opens a possibility.</span></div>
    </section>
  );
}
