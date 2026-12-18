import { useCallback, useEffect, useRef, useState } from "react";
import { useLibrary } from "../../store/LibraryProvider";
import { useToast } from "../../store/ToastProvider";
import { errorMessage, formatDate } from "../../lib/format";

const DEFAULT_INSTRUCTION = "Select an action, then scan the relevant membership card or book-copy label.";
const SCAN_MODES = [
  { value: "check-in", label: "Member check-in" },
  { value: "check-out", label: "Member check-out" },
  { value: "issue-book", label: "Issue book (scan member, then copy)" },
  { value: "return-book", label: "Return book (scan copy)" }
];

export function AttendanceTab({ active, handoffRequest, onHandoffHandled }) {
  const { attendance, attendanceSummary, capacity, scanMemberCode, processUnifiedCode, updateCapacity, resetScanMember, refreshAttendance } = useLibrary();
  const { showToast } = useToast();

  const [mode, setMode] = useState("check-in");
  const [handoffRequestId, setHandoffRequestId] = useState(null);
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [hint, setHint] = useState("");
  const [capacityInput, setCapacityInput] = useState(String(capacity));
  const [scannerStatus, setScannerStatus] = useState("idle");
  const [attendanceSearch, setAttendanceSearch] = useState("");
  const [attendanceSource, setAttendanceSource] = useState("all");
  const [attendanceFrom, setAttendanceFrom] = useState("");
  const [attendanceTo, setAttendanceTo] = useState("");
  const [trendRange, setTrendRange] = useState("week");

  const videoRef = useRef(null);
  const codeRef = useRef(null);
  const modeRef = useRef(mode);
  const memberRef = useRef(scanMemberCode);
  const busyRef = useRef(false);
  const lastScanRef = useRef("");
  const lastScanAtRef = useRef(0);
  const scannerKeyTimesRef = useRef([]);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { memberRef.current = scanMemberCode; }, [scanMemberCode]);
  useEffect(() => { setCapacityInput(String(capacity)); }, [capacity]);
  useEffect(() => {
    if (!active) return undefined;
    void refreshAttendance();
    const poll = window.setInterval(() => { void refreshAttendance(); }, 10000);
    return () => window.clearInterval(poll);
  }, [active, refreshAttendance]);

  useEffect(() => {
    if (!active || !handoffRequest) return;
    setMode("issue-book");
    setHandoffRequestId(handoffRequest.id);
    setScanning(false);
    setCode("");
    setHint("Approved request: " + (handoffRequest.book_title || handoffRequest.bookTitle || "requested book") + " for " + (handoffRequest.user_name || handoffRequest.userName || "the member") + ". Verify the request, scan the member card, then scan the matching copy barcode.");
    window.requestAnimationFrame(() => codeRef.current?.focus());
    onHandoffHandled?.();
  }, [active, handoffRequest, onHandoffHandled]);

  // A scanned code is only processed once, even if the detector reports the
  // same value on several consecutive frames.
  const scanHandler = useCallback(async (rawCode) => {
    const value = String(rawCode || "").trim();
    if (!value || busyRef.current) return;
    const now = Date.now();
    const currentMode = modeRef.current;
    if (currentMode === "issue-book" && memberRef.current && value === memberRef.current) return;
    if (value === lastScanRef.current && now - lastScanAtRef.current < 1600) return;
    lastScanRef.current = value;
    lastScanAtRef.current = now;
    busyRef.current = true;
    const hadMember = Boolean(memberRef.current);
    try {
      const processed = await processUnifiedCode(value, currentMode, currentMode === "issue-book" ? handoffRequestId : null);
      if (processed && currentMode === "issue-book" && hadMember) setHandoffRequestId(null);
      if (processed && (currentMode !== "issue-book" || hadMember)) setScanning(false);
    } finally {
      busyRef.current = false;
    }
  }, [processUnifiedCode, handoffRequestId]);

  const handlerRef = useRef(scanHandler);
  useEffect(() => { handlerRef.current = scanHandler; }, [scanHandler]);

  useEffect(() => {
    if (!scanning) return undefined;
    let disposed = false;
    let stream = null;
    let frame = 0;
    let controls = null;

    const run = async () => {
      const video = videoRef.current;
      if (!video) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        showToast("Camera access is unavailable. Use a USB barcode scanner connected to the code field.", "error");
        setScanning(false);
        return;
      }
      try {
        if ("BarcodeDetector" in window) {
          try {
            const formats = ["code_128", "qr_code", "ean_13", "ean_8", "upc_a", "upc_e"];
            const supported = await window.BarcodeDetector.getSupportedFormats?.();
            const usable = supported ? formats.filter(format => supported.includes(format)) : formats;
            if (usable.length) {
              const detector = new window.BarcodeDetector({ formats: usable });
              stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
              if (disposed) {
                stream.getTracks().forEach(track => track.stop());
                return;
              }
              video.srcObject = stream;
              await video.play();
              const loop = async () => {
                if (disposed) return;
                try {
                  if (!busyRef.current) {
                    const codes = await detector.detect(video);
                    if (codes.length && codes[0].rawValue) await handlerRef.current(codes[0].rawValue);
                  }
                } catch (_) { /* skip this frame */ }
                if (!disposed) frame = window.requestAnimationFrame(loop);
              };
              setHint("Camera ready. Scan a membership card or book-copy label.");
              loop();
              return;
            }
          } catch (_) {
            if (stream) stream.getTracks().forEach(track => track.stop());
            stream = null;
            video.srcObject = null;
          }
        }

        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (disposed) return;
        const reader = new BrowserMultiFormatReader();
        setHint("Loading the compatible barcode and QR camera reader…");
        controls = await reader.decodeFromVideoDevice(undefined, video, result => {
          if (result) void handlerRef.current(result.getText());
        });
        setHint("Camera ready. Scan a membership card or book-copy label.");
      } catch (error) {
        showToast(
          "Could not start camera scanning: " + errorMessage(error) + ". Check camera permission and use HTTPS, or connect a USB scanner.",
          "error"
        );
        setScanning(false);
      }
    };

    void run();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      try { controls?.stop(); } catch (_) { /* reader already stopped */ }
      if (stream) stream.getTracks().forEach(track => track.stop());
      const video = videoRef.current;
      if (video) video.srcObject = null;
      setHint("");
      resetScanMember();
    };
  }, [scanning, showToast, resetScanMember]);

  const handleScannerKeyDown = (event) => {
    if (event.key === "Enter") {
      const times = scannerKeyTimesRef.current;
      const isScannerBurst = times.length >= 5 && times[times.length - 1] - times[0] <= 1500;
      setScannerStatus(isScannerBurst ? "detected" : "manual");
      scannerKeyTimesRef.current = [];
      return;
    }
    if (event.key.length === 1) {
      const now = Date.now();
      scannerKeyTimesRef.current = [...scannerKeyTimesRef.current.filter(time => now - time < 1500), now].slice(-40);
      if (scannerKeyTimesRef.current.length >= 5 && now - scannerKeyTimesRef.current[0] <= 1500) {
        setScannerStatus("receiving");
      }
    }
  };

  const scannerStatusCopy = {
    idle: ["Scanner not tested", "Click the barcode field, then scan a card to verify the scanner."],
    ready: ["Ready for scanner input", "The field is focused. Scan a barcode; AMG will confirm when input arrives."],
    receiving: ["Scanner input detected", "Rapid barcode characters are arriving in the scan field."],
    detected: ["Scanner input detected", "Rapid input arrived in the scan field, matching a typical USB keyboard-wedge scan."],
    manual: ["Code entered", "The value was entered. A USB keyboard-wedge scanner is confirmed after a rapid scan."]
  }[scannerStatus];

  const submitCode = async (event) => {
    event.preventDefault();
    const value = code.trim();
    if (!value) return;
    const hadMember = Boolean(scanMemberCode);
    const processed = await processUnifiedCode(value, mode, mode === "issue-book" ? handoffRequestId : null);
    if (processed && mode === "issue-book" && hadMember) setHandoffRequestId(null);
    setCode("");
    codeRef.current?.focus();
  };

  const submitCapacity = async (event) => {
    event.preventDefault();
    const next = Number(capacityInput);
    if (!Number.isInteger(next) || next < 1 || next > 10000) {
      showToast("Capacity must be between 1 and 10,000.", "error");
      return;
    }
    await updateCapacity(next);
  };

  const inside = Number(attendanceSummary.currentlyInside) || 0;
  const filteredAttendance = attendance.filter(item => {
    const query = attendanceSearch.trim().toLowerCase();
    const haystack = [item.memberName, item.libraryNumber, item.attendanceNumber].join(" ").toLowerCase();
    const date = item.checkInAt ? new Date(item.checkInAt) : null;
    const day = date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date) : "";
    return (!query || haystack.includes(query)) && (attendanceSource === "all" || item.source === attendanceSource)
      && (!attendanceFrom || day >= attendanceFrom) && (!attendanceTo || day <= attendanceTo);
  });
  const trendData = trendRange === "month" ? (attendanceSummary.months || []) : (attendanceSummary.days || []);
  const trendPeak = Math.max(1, ...trendData.map(item => Number(item.visits) || 0));
  const longStayMembers = attendance.filter(item => item.status === "In library" && Number(item.durationMinutes || (Date.now() - new Date(item.checkInAt).getTime()) / 60000) >= 120);
  const exportAttendance = () => {
    const columns = ["Attendance #", "Member", "Library #", "Check-in", "Check-out", "Duration (minutes)", "Status", "Recorded via"];
    const rows = filteredAttendance.map(item => [item.attendanceNumber, item.memberName, item.libraryNumber, item.checkInAt, item.checkOutAt || "", item.durationMinutes ?? "", item.status, item.source === "member-portal" ? "Learner portal" : "Librarian desk"]);
    const csv = [columns, ...rows].map(row => row.map(value => { const raw = String(value ?? ""); const safe = /^[=+@-]/.test(raw) ? "'" + raw : raw; return '"' + safe.replace(/"/g, '""') + '"' }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "amg-attendance-" + new Date().toISOString().slice(0,10) + ".csv"; link.click(); URL.revokeObjectURL(url);
  };
  const instruction = hint || (scanMemberCode
    ? "Member scanned. Now scan the individual book-copy barcode."
    : DEFAULT_INSTRUCTION);

  return (
    <div id="attendanceTab" className={"tab-content attendance-workspace" + (active ? " active" : "")}>
      <header className="attendance-header">
        <div><span className="attendance-kicker">AMG LIBRARY · VISITOR MANAGEMENT</span><h3>Attendance &amp; circulation</h3><p>Record visits, manage capacity and process book movement from one desk.</p></div>
        <div className="attendance-live"><i /> Scanner workspace</div>
      </header>
      <div className="attendance-overview">
        <article className="attendance-overview-card attendance-overview-primary"><span>Currently in library</span><strong>{inside}</strong><small>People checked in</small></article>
        <article className="attendance-overview-card"><span>Maximum capacity</span><strong>{capacity}</strong><small>Configured library limit</small></article>
        <article className="attendance-overview-card"><span>Available spaces</span><strong>{Math.max(0, capacity - inside)}</strong><small>Remaining capacity</small></article>
        <article className="attendance-overview-card"><span>Attendance records</span><strong>{Number(attendanceSummary.totalRecords) || 0}</strong><small>Recorded scan events</small></article>
      </div>
      <section className="attendance-card">
        <div className="attendance-card-heading"><div><span className="attendance-kicker">01 · SCAN &amp; PROCESS</span><h4>Smart barcode &amp; QR scanner</h4><p>Use a USB barcode scanner or the rear camera on a phone or tablet.</p></div><span className="attendance-step">01</span></div>
        <div className="scanner-method-hints">
          <span><b>USB scanner</b><small>Focus the code field and scan. Configure the scanner to send Enter after each scan.</small></span>
          <span><b>Phone camera</b><small>Allow camera access and hold the barcode or QR code inside the frame.</small></span>
        </div>
        <form id="attendanceForm" className="inline-form attendance-scan-form" onSubmit={submitCode}>
          <label>Scanner mode<select name="action" value={mode} onChange={event => { setMode(event.target.value); setHandoffRequestId(null); }}>{SCAN_MODES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label className="attendance-code-field">Scan / enter barcode<input id="attendanceCodeInput" ref={codeRef} name="libraryNumber" type="text" required autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Click here, then scan CODE-128 or QR code" value={code} onFocus={() => setScannerStatus("ready")} onBlur={() => { if (scannerStatus === "ready") setScannerStatus("idle"); }} onKeyDown={handleScannerKeyDown} onChange={event => setCode(event.target.value)} /></label>
          <button className="btn btn-primary" type="submit">Process scan</button>
        </form>
        <div className="scanner-connection-status" data-scanner-state={scannerStatus} role="status" aria-live="polite"><i /><span><strong>{scannerStatusCopy[0]}</strong><small>{scannerStatusCopy[1]}</small></span></div>
        <div className="attendance-instruction" role="status">{instruction}</div>
        <button id="startScannerBtn" className="btn btn-outline attendance-camera-button" type="button" onClick={() => setScanning(true)} disabled={scanning}>Open phone camera scanner</button>
        <div id="scannerBox" className={"scanner-box attendance-camera-box" + (scanning ? "" : " hidden")}>
          <video id="scannerVideo" ref={videoRef} playsInline muted></video>
          <p className="scanner-camera-help">Position the code inside the camera view. The scanner will process it automatically.</p>
          <button id="stopScannerBtn" className="btn btn-secondary" type="button" onClick={() => setScanning(false)}>Stop scanner</button>
        </div>
      </section>
      <section className="attendance-card attendance-capacity-card">
        <div className="attendance-card-heading"><div><span className="attendance-kicker">02 · SPACE MANAGEMENT</span><h4>Library capacity</h4><p>Keep the occupancy limit aligned with the available seating and space.</p></div><span className="attendance-step">02</span></div>
        <div className="attendance-capacity-visual">
          <div><strong>{inside}<small> / {capacity}</small></strong><span>Current occupancy</span></div>
          <div className="attendance-capacity-track"><span style={{ width: Math.min(100, capacity > 0 ? inside / capacity * 100 : 0) + "%" }} /></div>
          <b>{Math.round(Math.min(100, capacity > 0 ? inside / capacity * 100 : 0))}% occupied</b>
        </div>
        <form id="capacityForm" className="inline-form attendance-capacity-form" onSubmit={submitCapacity}>
          <label>Maximum library capacity<input name="capacity" type="number" min="1" max="10000" required value={capacityInput} onChange={event => setCapacityInput(event.target.value)} /></label>
          <button className="btn btn-outline" type="submit">Save capacity</button>
        </form>
      </section>
      <section className="attendance-card attendance-analytics-card">
        <div className="attendance-card-heading"><div><span className="attendance-kicker">03 · VISIT INSIGHTS</span><h4>Attendance trends</h4><p>Daily visits across the last seven days.</p></div><span className="attendance-step">03</span></div>
        <div className="attendance-trend-controls"><button type="button" className={trendRange === "week" ? "active" : ""} onClick={() => setTrendRange("week")}>Last 7 days</button><button type="button" className={trendRange === "month" ? "active" : ""} onClick={() => setTrendRange("month")}>Last 6 months</button></div><div className="attendance-trend-grid">{trendData.map(day => <div className="attendance-trend-day" key={day.label}><div className="attendance-trend-track"><i style={{ height: (Math.max(5, Number(day.visits) / trendPeak * 100)) + "%" }} /></div><strong>{day.visits}</strong><small>{day.label}</small></div>)}</div>
        <div className="attendance-long-stay"><div><strong>Long-stay watch</strong><small>Members checked in for 2 hours or more</small></div><b>{longStayMembers.length}</b>{longStayMembers.length ? <ul>{longStayMembers.slice(0,5).map(item => <li key={item.id}>{item.memberName}<span>{Math.floor(Number(item.durationMinutes || (Date.now() - new Date(item.checkInAt).getTime()) / 60000) / 60)}h inside</span></li>)}</ul> : <p>No long stays to flag right now.</p>}</div>
      </section>
      <section className="attendance-card attendance-history-card">
        <div className="attendance-card-heading"><div><span className="attendance-kicker">04 · ACTIVITY LOG</span><h4>Recent attendance</h4><p>Search, filter and export member visits.</p></div><div className="attendance-history-actions"><button className="btn btn-outline" type="button" onClick={exportAttendance}>Export CSV</button><button className="btn btn-outline" type="button" onClick={() => window.print()}>Print / Save PDF</button><span className="attendance-step">04</span></div></div>
        <div className="attendance-filter-bar"><input aria-label="Search attendance" placeholder="Search learner, library number or attendance #" value={attendanceSearch} onChange={event => setAttendanceSearch(event.target.value)} /><select aria-label="Filter attendance source" value={attendanceSource} onChange={event => setAttendanceSource(event.target.value)}><option value="all">All sources</option><option value="member-portal">Learner portal</option><option value="librarian-scanner">Librarian desk</option></select><label>From<input type="date" value={attendanceFrom} onChange={event => setAttendanceFrom(event.target.value)} /></label><label>To<input type="date" value={attendanceTo} onChange={event => setAttendanceTo(event.target.value)} /></label><span>{filteredAttendance.length} visits</span></div>
        <div className="table-responsive">
          <table className="data-table">
            <thead><tr><th>Attendance #</th><th>Member</th><th>Library #</th><th>Check-in</th><th>Check-out</th><th>Duration</th><th>Status</th><th>Recorded via</th></tr></thead>
            <tbody id="attendanceTable">
              {filteredAttendance.length ? filteredAttendance.map(item => (
                <tr key={item.id}><td data-label="Attendance #"><strong>{item.attendanceNumber || "—"}</strong></td><td data-label="Member">{item.memberName}</td><td data-label="Library #">{item.libraryNumber}</td><td data-label="Check-in">{item.checkInAt ? new Date(item.checkInAt).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }) : "—"}</td><td data-label="Check-out">{item.checkOutAt ? new Date(item.checkOutAt).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }) : "—"}</td><td data-label="Duration">{item.durationMinutes == null ? "—" : `${Math.floor(item.durationMinutes / 60)}h ${item.durationMinutes % 60}m`}</td><td data-label="Status"><span className={"attendance-status " + (item.status === "In library" ? "is-inside" : "is-outside")}>{item.status}</span></td><td data-label="Recorded via">{item.source === "member-portal" ? "Learner portal" : "Librarian desk"}</td></tr>
              )) : <tr><td colSpan="8" className="attendance-empty">No visits match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
