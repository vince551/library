import { useId, useMemo, useState } from "react";
import { useLibrary } from "../../store/LibraryProvider";

const COLORS = ["#2563eb", "#0ea5e9", "#38bdf8", "#0f766e", "#22a06b", "#86c9a5"];

function tally(items, keyOf) {
  const counts = {};
  items.forEach(item => {
    const key = String(keyOf(item) || "Unspecified");
    counts[key] = (counts[key] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function localDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function shortDay(value) {
  return new Intl.DateTimeFormat("en-KE", { weekday: "short", day: "numeric" }).format(value);
}

function DonutChart({ title, entries }) {
  const total = entries.reduce((sum, [, value]) => sum + Math.max(0, Number(value) || 0), 0);
  let cursor = 0;
  const stops = entries.map(([, value], index) => {
    const start = cursor;
    cursor += total ? Math.max(0, Number(value) || 0) / total * 100 : 0;
    return COLORS[index % COLORS.length] + " " + start + "% " + cursor + "%";
  });
  return (
    <section className="insight-panel">
      <div className="insight-panel-heading"><div><span className="insight-kicker">DISTRIBUTION</span><h4>{title}</h4></div><span className="insight-total">{total}</span></div>
      <div className="insight-donut-layout">
        <div className="insight-donut" role="img" aria-label={title + ": " + entries.map(([label, value]) => label + " " + value).join(", ")} style={{ background: total ? "conic-gradient(" + stops.join(",") + ")" : "#e9efeb" }}>
          <div><strong>{total}</strong><small>Total</small></div>
        </div>
        <div className="insight-legend">
          {entries.length ? entries.map(([label, value], index) => (
            <div className="insight-legend-row" key={label}><i style={{ background: COLORS[index % COLORS.length] }} /><span>{label}</span><strong>{value}</strong></div>
          )) : <p className="insight-empty">No records yet.</p>}
        </div>
      </div>
    </section>
  );
}

function BarChart({ entries }) {
  const max = Math.max(1, ...entries.map(([, value]) => Number(value) || 0));
  return (
    <div className="insight-bars">
      {entries.length === 0 ? <p className="insight-empty">No records available yet.</p> : entries.map(([label, value], index) => (
        <div className="insight-bar-row" key={label} title={label + ": " + value}>
          <span className="insight-bar-label" title={label}>{label}</span>
          <div className="insight-bar-track" role="img" aria-label={label + ": " + value}>
            <span style={{ width: (Math.max(0, Number(value) || 0) / max * 100) + "%", background: "linear-gradient(90deg, " + COLORS[index % COLORS.length] + ", #a7d8f5)" }} />
          </div>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function TrendChart({ title, entries, variant = "line", description }) {
  const gradientId = useId().replace(/:/g, "");
  const values = entries.map(([, value]) => Math.max(0, Number(value) || 0));
  const max = Math.max(1, ...values);
  const width = 760;
  const height = 230;
  const left = 34;
  const right = 16;
  const top = 18;
  const bottom = 34;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const points = values.map((value, index) => ({
    x: left + (entries.length <= 1 ? plotWidth / 2 : index / (entries.length - 1) * plotWidth),
    y: top + plotHeight - (value / max) * plotHeight,
    value,
    label: entries[index]?.[0] || ""
  }));
  const linePath = points.length
    ? points.reduce((path, point, index) => {
        if (index === 0) return "M " + point.x + " " + point.y;
        const previous = points[index - 1];
        const beforePrevious = points[index - 2] || previous;
        const next = points[index + 1] || point;
        const controlOneX = previous.x + (point.x - beforePrevious.x) / 6;
        const controlOneY = previous.y + (point.y - beforePrevious.y) / 6;
        const controlTwoX = point.x - (next.x - previous.x) / 6;
        const controlTwoY = point.y - (next.y - previous.y) / 6;
        return path + " C " + controlOneX + " " + controlOneY + ", " + controlTwoX + " " + controlTwoY + ", " + point.x + " " + point.y;
      }, "")
    : "";
  const areaPath = points.length
    ? linePath + " L " + points[points.length - 1].x + " " + (top + plotHeight) + " L " + points[0].x + " " + (top + plotHeight) + " Z"
    : "";
  const labelIndexes = [...new Set([0, Math.floor((entries.length - 1) / 2), entries.length - 1])];
  return (
    <section className={"insight-panel insight-trend-panel insight-trend-" + variant}>
      <div className="insight-panel-heading">
        <div><span className="insight-kicker">{variant === "area" ? "VISITOR FLOW" : "CIRCULATION TREND"}</span><h4>{title}</h4><p>{description}</p></div>
        <span className="insight-total">{values.reduce((sum, value) => sum + value, 0)}</span>
      </div>
      {entries.length ? (
        <div className="insight-trend-chart" role="img" aria-label={title + ": " + entries.map(([label, value]) => label + ", " + value).join("; ")}>
          <svg viewBox={"0 0 " + width + " " + height} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#38a7f5" stopOpacity=".32" />
                <stop offset="100%" stopColor="#39b980" stopOpacity=".015" />
              </linearGradient>
              <linearGradient id={gradientId + "Line"} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#22a06b" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map(step => {
              const y = top + plotHeight * step / 3;
              return <g key={step}><line x1={left} x2={width - right} y1={y} y2={y} className="insight-trend-gridline" /><text x={left - 9} y={y + 4} textAnchor="end" className="insight-trend-axis">{Math.round(max * (3 - step) / 3)}</text></g>;
            })}
            {variant === "area" && <path d={areaPath} fill={"url(#" + gradientId + ")"} />}
            <path d={linePath} className="insight-trend-line" style={{ stroke: "url(#" + gradientId + "Line)" }} />
            {points.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="4" className="insight-trend-point"><title>{point.label}: {point.value}</title></circle>)}
            {labelIndexes.map(index => points[index] && <text key={index} x={points[index].x} y={height - 8} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"} className="insight-trend-axis">{points[index].label}</text>)}
          </svg>
        </div>
      ) : <p className="insight-empty">No records available yet.</p>}
    </section>
  );
}

function csvCell(value) {
  return '"' + String(value ?? "").replace(/"/g, '""') + '"';
}

export function StatisticsTab({ active, compact = false }) {
  const { members, books, requests, loans, attendance, attendanceSummary, ebooks } = useLibrary();
  const [period, setPeriod] = useState(30);
  const statusOf = item => String(item.status || "").trim().toLowerCase();
  const pendingRequests = requests.filter(item => statusOf(item) === "pending").length;
  const approvedRequests = requests.filter(item => statusOf(item) === "approved").length;
  const declinedRequests = requests.filter(item => ["declined", "denied"].includes(statusOf(item))).length;
  const fulfilledRequests = requests.filter(item => statusOf(item) === "fulfilled").length;
  const activeLoans = loans.filter(item => statusOf(item) === "active").length;
  const overdueLoans = loans.filter(item => statusOf(item) === "overdue").length;
  const totalCopies = books.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const availableCopies = books.reduce((sum, item) => sum + Number(item.available || 0), 0);
  const activeMembers = members.filter(item => statusOf(item) === "active").length;
  const pendingMembers = members.filter(item => statusOf(item) === "pending").length;
  const checkedOutCopies = Math.max(0, totalCopies - availableCopies);
  const inside = Number(attendanceSummary?.currentlyInside) || attendance.filter(item => statusOf(item) === "in library").length;
  const attendanceCount = Number(attendanceSummary?.totalRecords) || attendance.length;

  const summary = [
    ["Registered members", members.length, "Membership"],
    ["Active members", activeMembers, "Membership"],
    ["Pending approvals", pendingMembers, "Membership"],
    ["Physical titles", books.length, "Collection"],
    ["Digital titles", ebooks.length, "Collection"],
    ["Copies available", availableCopies, "Inventory"],
    ["Active loans", activeLoans, "Circulation"],
    ["Overdue loans", overdueLoans, "Circulation"],
    ["Pending requests", pendingRequests, "Circulation"],
    ["Currently in library", inside, "Visits"],
    ["Attendance scans", attendanceCount, "Visits"]
  ];

  const requestMix = [
    ["Pending", pendingRequests], ["Approved", approvedRequests],
    ["Declined", declinedRequests], ["Fulfilled", fulfilledRequests],
    ["Other", Math.max(0, requests.length - pendingRequests - approvedRequests - declinedRequests - fulfilledRequests)]
  ].filter(([, value]) => value > 0);
  const memberMix = [
    ["Active", activeMembers], ["Pending", pendingMembers],
    ["Other", Math.max(0, members.length - activeMembers - pendingMembers)]
  ].filter(([, value]) => value > 0);
  const inventoryMix = [
    ["Available", availableCopies],
    ["Unavailable / on loan", checkedOutCopies]
  ].filter(([, value]) => value > 0);

  const borrowingDays = useMemo(() => {
    const today = new Date();
    const days = Array.from({ length: period }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (period - index - 1));
      return { key: localDateKey(date), label: shortDay(date), count: 0 };
    });
    const byDate = new Map(days.map(day => [day.key, day]));
    loans.forEach(loan => {
      const day = byDate.get(localDateKey(loan.issued_at || loan.issuedAt));
      if (day) day.count += 1;
    });
    return days.map(day => [day.label, day.count]);
  }, [loans, period]);

  const topBooks = tally(loans, loan => loan.book_title || loan.bookTitle).slice(0, 6);
  const topBorrowers = tally(loans, loan => loan.member_name || loan.memberName).slice(0, 5);
  const stockAlerts = books
    .map(book => ({ ...book, stockAvailable: Number(book.available || 0), stockTotal: Number(book.quantity || 0) }))
    .filter(book => book.stockAvailable <= 1)
    .sort((a, b) => a.stockAvailable - b.stockAvailable || String(a.title).localeCompare(String(b.title)))
    .slice(0, 8);
  const overdueList = loans.filter(loan => statusOf(loan) === "overdue").slice(0, 8);

  const exportReport = () => {
    const section = (title, headers, records) => [
      [title],
      headers,
      ...records
    ];
    const rows = [
      ["AMG Library comprehensive report", "Generated", new Date().toISOString()],
      ["Reporting period", "Current saved records; borrowing chart uses the selected " + period + " days"],
      [],
      ...section("OVERVIEW", ["Metric", "Value"], summary.map(([label, value]) => [label, value])),
      [],
      ...section("PHYSICAL INVENTORY", ["Title", "Author", "Category", "Total copies", "Available copies", "Status"], books.map(book => [
        book.title, book.author, book.category, book.quantity, book.available,
        Number(book.available || 0) <= 0 ? "Unavailable" : "Available"
      ])),
      [],
      ...section("LOAN HISTORY", ["Loan number", "Book", "Member", "Membership number", "Issued", "Due", "Returned", "Status"], loans.map(loan => [
        loan.loan_number || loan.loanNumber, loan.book_title || loan.bookTitle,
        loan.member_name || loan.memberName, loan.membership_number || loan.membershipNumber,
        loan.issued_at || loan.issuedAt, loan.due_at || loan.dueAt,
        loan.returned_at || loan.returnedAt, loan.status
      ])),
      [],
      ...section("MEMBERSHIP DIRECTORY", ["Full name", "Email", "Membership number", "Status", "School", "Study level"], members.map(member => [
        member.full_name || member.fullName, member.email,
        member.membership_number || member.membershipNumber, member.status,
        member.school, member.study_level || member.studyLevel
      ])),
      [],
      ...section("BORROWING REQUESTS", ["Book", "Member", "Membership number", "Requested", "Status"], requests.map(request => [
        request.book_title || request.bookTitle, request.member_name || request.memberName,
        request.membership_number || request.membershipNumber,
        request.created_at || request.createdAt, request.status
      ])),
      [],
      ...section("ATTENDANCE VISITS", ["Attendance number", "Member", "Membership number", "Check-in", "Check-out", "Status"], attendance.map(visit => [
        visit.attendanceNumber || visit.attendance_number, visit.memberName || visit.member_name,
        visit.libraryNumber || visit.membership_number, visit.checkInAt || visit.scannedAt,
        visit.checkOutAt, visit.status
      ])),
      [],
      ...section("DIGITAL LIBRARY", ["Title", "Author", "Category", "Format", "File size", "Published"], ebooks.map(book => [
        book.title, book.author, book.category, book.fileType || book.file_type,
        book.fileSize || book.file_size, book.createdAt || book.created_at
      ]))
    ];
    const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "amg-library-comprehensive-report-" + localDateKey(new Date()) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div id="statisticsTab" className={"tab-content insight-dashboard" + (active ? " active" : "")}>
      <header className="insight-header">
        <div><span className="insight-kicker">AMG LIBRARY · OVERVIEW</span><h3>Library insights</h3><p>Operational performance, borrowing activity and collection health.</p></div>
        <div className="insight-header-actions">
          <span className="insight-live"><i /> Live database snapshot</span>
          <button type="button" className="insight-export-button" onClick={exportReport}>Export report</button>
        </div>
      </header>
      {!compact ? <div className="insight-summary-grid">
        {summary.map(([label, value, group]) => (
          <article className="insight-summary-card" key={label}>
            <span>{group}</span><strong>{value}</strong><small>{label}</small>
          </article>
        ))}
      </div> : null}
      <div className="insight-chart-grid">
        <DonutChart title="Membership status" entries={memberMix} />
        <DonutChart title="Borrow request status" entries={requestMix} />
        <DonutChart title="Physical copy availability" entries={inventoryMix} />
        <section className="insight-panel">
          <div className="insight-panel-heading"><div><span className="insight-kicker">COLLECTION</span><h4>Physical book categories</h4></div></div>
          <BarChart entries={tally(books, item => item.category).slice(0, 6)} />
        </section>
      </div>
      <section className="insight-wide-panel">
        <div className="insight-panel-heading insight-period-heading insight-chart-toolbar">
          <div><span className="insight-kicker">CIRCULATION</span><h4>Borrowing activity</h4><p>Daily loans by issue date, across the selected period.</p></div>
          <div className="insight-period-switch" aria-label="Borrowing activity period">
            {[7, 30, 90].map(value => <button key={value} type="button" className={period === value ? "is-active" : ""} aria-pressed={period === value} onClick={() => setPeriod(value)}>{value} days</button>)}
          </div>
        </div>
        <TrendChart title="Borrowing activity trend" description="Daily issue volume · smooth area chart" variant="area" entries={borrowingDays} />
      </section>
      {!compact ? <>
      <div className="insight-chart-grid insight-secondary-grid">
        <section className="insight-panel">
          <div className="insight-panel-heading"><div><span className="insight-kicker">POPULARITY</span><h4>Most borrowed titles</h4></div></div>
          <BarChart entries={topBooks} />
        </section>
        <section className="insight-panel">
          <div className="insight-panel-heading"><div><span className="insight-kicker">COMMUNITY</span><h4>Frequent borrowers</h4></div></div>
          <BarChart entries={topBorrowers} />
        </section>
      </div>
      <div className="insight-chart-grid insight-secondary-grid">
        <section className="insight-panel">
          <div className="insight-panel-heading"><div><span className="insight-kicker">INVENTORY ATTENTION</span><h4>Low-stock titles</h4></div><span className="insight-total">{stockAlerts.length}</span></div>
          {stockAlerts.length ? <div className="insight-alert-list">{stockAlerts.map(book => <div className="insight-alert-row" key={book.id}><span><strong>{book.title}</strong><small>{book.author || "Unknown author"}</small></span><b className={book.stockAvailable === 0 ? "is-empty" : ""}>{book.stockAvailable} / {book.stockTotal} available</b></div>)}</div> : <p className="insight-empty">No low-stock titles detected.</p>}
        </section>
        <section className="insight-panel">
          <div className="insight-panel-heading"><div><span className="insight-kicker">FOLLOW-UP</span><h4>Overdue loans</h4></div><span className="insight-total">{overdueLoans}</span></div>
          {overdueList.length ? <div className="insight-alert-list">{overdueList.map(loan => <div className="insight-alert-row" key={loan.id}><span><strong>{loan.book_title || "Book"}</strong><small>{loan.member_name || "Member"} · {loan.loan_number || "Loan record"}</small></span><b className="is-empty">{loan.due_at ? new Date(loan.due_at).toLocaleDateString("en-KE") : "Overdue"}</b></div>)}</div> : <p className="insight-empty">No overdue loans in the loaded records.</p>}
        </section>
      </div>
      </> : null}
      <TrendChart
        title="Daily library visits"
        description="Visitor check-ins · database attendance summary"
        variant="area"
        entries={(attendanceSummary?.days || []).map(day => [day.label, Number(day.visits) || 0])}
      />
      {!compact ? <p className="insight-footnote">Figures and exports reflect the saved records currently loaded by the librarian workspace. The attendance occupancy and daily visit summaries are calculated by the database.</p> : null}
    </div>
  );
}
