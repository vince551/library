import { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { useAuth } from "../store/AuthProvider";
import { useLibrary } from "../store/LibraryProvider";
import { useToast } from "../store/ToastProvider";
import { MemberCard } from "./MemberCard";
import { apiRequest } from "../lib/api";
import { dateMillis, formatDate } from "../lib/format";

export function MemberProfile({ active }) {
  const { user, profile, updatePhoto, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [renewingId, setRenewingId] = useState("");
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", address: "" });

  useEffect(() => {
    const openEditor = () => setEditing(true);
    window.addEventListener("amg:edit-profile", openEditor);
    return () => window.removeEventListener("amg:edit-profile", openEditor);
  }, []);

  useEffect(() => {
    setForm({ fullName: profile?.fullName || "", email: profile?.email || "", phone: profile?.phone || "", address: profile?.address || "" });
  }, [profile?.fullName, profile?.email, profile?.phone, profile?.address]);

  const renewLoan = async loan => {
    if (renewingId) return;
    setRenewingId(loan.id);
    try {
      const result = await apiRequest(`/loans/${encodeURIComponent(loan.id)}/renew`, { method: "POST" });
      showToast(result.message || "Loan renewed successfully.");
      await refreshMember();
    } catch (error) {
      showToast(error.message || "Could not renew this loan.", "error");
    } finally { setRenewingId(""); }
  };

  const saveProfile = async event => {
    event.preventDefault();
    setSaving(true);
    const saved = await updateProfile(form);
    setSaving(false);
    if (saved) setEditing(false);
  };
  const { myRequests, myLoans, myAttendance = [], refreshMember } = useLibrary();
  const { showToast } = useToast();
  const cardRef = useRef(null);

  useEffect(() => {
    if (active) void refreshMember();
  }, [active, refreshMember]);

  const downloadCard = async () => {
    if (!cardRef.current) return;
    try {
      // Wait briefly for the asynchronous QR generator before exporting both card sides.
      for (let attempt = 0; attempt < 25; attempt += 1) {
        const qrImage = cardRef.current.querySelector(".amg-front-qr .qr-holder img");
        if (qrImage?.complete && qrImage.naturalWidth > 0) break;
        if (cardRef.current.querySelector(".amg-front-qr .qr-status")?.textContent === "QR unavailable") break;
        await new Promise(resolve => window.setTimeout(resolve, 80));
      }

      // Wait for fonts and profile photos before taking the export snapshot.
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(
        [...cardRef.current.querySelectorAll("img")].map(image =>
          typeof image.decode === "function" ? image.decode().catch(() => {}) : Promise.resolve()
        )
      );

      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
        allowTaint: false,
        logging: false,
        windowWidth: 1200,
        windowHeight: 1000,
        scrollX: 0,
        scrollY: 0,
        onclone: clonedDocument => {
          // Render the card at its print width, independent of the phone's responsive layout.
          clonedDocument.documentElement.setAttribute("data-theme", "light");
          const exportStyles = clonedDocument.createElement("style");
          exportStyles.textContent = `
            #profileSection .card-preview-wrapper>.amg-card-pair,.amg-card-pair { display:grid!important; grid-template-columns:860px!important; gap:18px!important; width:860px!important; min-width:860px!important; max-width:860px!important; margin:0!important; padding:0!important; background:#fff!important; }
            #profileSection .card-preview-wrapper { width:860px!important; min-width:860px!important; max-width:860px!important; overflow:visible!important; }
            .amg-card-pair .amg-id-card { display:grid!important; width:860px!important; min-width:860px!important; max-width:860px!important; height:543px!important; min-height:543px!important; max-height:543px!important; aspect-ratio:auto!important; overflow:hidden!important; box-sizing:border-box!important; transform:none!important; break-inside:avoid!important; }
            .amg-card-pair .amg-id-front { grid-template-columns:minmax(0,1fr)!important; grid-template-rows:22% 1fr 23%!important; }
            .amg-card-pair .amg-front-top { display:grid!important; grid-template-columns:1fr 1.3fr auto!important; }
            .amg-card-pair .amg-front-main { display:grid!important; grid-template-columns:19% minmax(0,1fr) 18%!important; }
            .amg-card-pair .amg-front-bottom { display:grid!important; grid-template-columns:1.1fr 1fr auto!important; }
            .amg-card-pair .amg-id-back { display:grid!important; grid-template-columns:32% minmax(0,1fr)!important; }
            .amg-card-pair .amg-back-info { display:flex!important; flex-direction:column!important; justify-content:space-between!important; }
            .amg-card-pair *, .amg-card-pair *::before, .amg-card-pair *::after { animation:none!important; transition:none!important; }
          `;
          clonedDocument.head.appendChild(exportStyles);
        }
      });

      const link = document.createElement("a");
      link.download = "AMG-Library-" + (profile?.libraryNumber || "Member") + ".png";
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Member card export failed:", error);
      showToast("Could not download the card. Please try again after your profile photo has loaded.", "error");
    }
  };

  const items = [
    ...myRequests.map(item => ({ ...item, kind: "Request" })),
    ...myLoans.map(item => ({ ...item, kind: "Loan" }))
  ].sort((a, b) => dateMillis(b.created_at ?? b.createdAt) - dateMillis(a.created_at ?? a.createdAt));

  const stats = [
    ["Requests", myRequests.length],
    ["Approved", myRequests.filter(item => String(item.status).toLowerCase() === "approved").length],
    ["Active loans", myLoans.filter(item => ["active", "overdue"].includes(String(item.status).toLowerCase())).length],
    ["Returned", myLoans.filter(item => String(item.status).toLowerCase() === "returned").length]
  ];

  return (
    <section id="profileSection" className={"section" + (active ? " active" : "")}>
      <div className="section-header">
        <h2>My learner profile</h2>
        <p>Your membership information, card, requests and loan history.</p>
      </div>

      {user && profile && !profile.isApproved && profile.membershipStatus !== "rejected" ? (
        <div id="pendingApprovalNotice" className="notice notice-warning">
          Your registration is awaiting librarian approval. You can explore the catalogue while you wait.
        </div>
      ) : null}
      {user && profile?.membershipStatus === "rejected" ? (
        <div id="membershipDecisionNotice" className="notice notice-warning">
          Your membership application was denied. Please contact the librarian for assistance.
        </div>
      ) : null}

      <div className="profile-layout">
        <div className="card-preview-wrapper">
          <MemberCard ref={cardRef} profile={profile} />
          <div className="card-actions">
            <button className="btn btn-primary" type="button" onClick={downloadCard}>Download both sides</button>
            <label className="btn btn-outline upload-label">
              Update photo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void updatePhoto(file);
                }}
              />
            </label>
          </div>
        </div>

        <div className="panel">
          <div className="notice notice-success">
            <strong>Your 3-digit login ID: {profile?.loginCode || "Loading…"}</strong>
            <p className="muted">Use this ID, your full name or your email with your password to sign in. This is separate from your library membership number.</p>
          </div>
          <div className="profile-edit-panel">
            <div className="profile-edit-heading"><div><h3>Personal information</h3><p>Manage the details associated with your learner account.</p></div>{!editing ? <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>Edit profile</button> : null}</div>
            <p>Keep your contact details up to date. Your membership number and learner login ID remain protected.</p>
            {editing ? <form onSubmit={saveProfile}>
              <div className="profile-edit-grid">
                <label>Full name<input required minLength="2" maxLength="150" value={form.fullName} onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))}/></label>
                <label>Email address<input type="email" maxLength="255" value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))}/></label>
                <label>Phone number<input type="tel" maxLength="30" value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))}/></label>
                <label>Address<input maxLength="240" value={form.address} onChange={event => setForm(current => ({ ...current, address: event.target.value }))}/></label>
              </div>
              <div className="profile-edit-actions"><span className="profile-readonly">Login ID: {profile?.loginCode || "—"} · Membership: {profile?.libraryNumber || "Pending"}</span><div><button type="button" className="btn btn-outline" onClick={() => { setEditing(false); setForm({ fullName: profile?.fullName || "", email: profile?.email || "", phone: profile?.phone || "", address: profile?.address || "" }); }}>Cancel</button> <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div></div>
            </form> : <div className="profile-edit-actions"><span className="profile-readonly">{profile?.email || "No email"} · {profile?.phone || "No phone added"}</span><button type="button" onClick={() => setEditing(true)}>Edit details</button></div>}
          </div>
          <h3>My requests and loans</h3>
          <div id="myLoansList" className="stack-list">
            {items.length === 0 ? (
              <p className="muted">No requests or loans yet.</p>
            ) : items.map(item => (
              <div key={item.id} className="stack-item">
                <h4>{item.book_title ?? item.bookTitle ?? "Library book"}</h4>
                <span className={"member-circulation-status is-" + String(item.status || "pending").toLowerCase()}>{item.kind === "Request" ? (String(item.status).toLowerCase() === "approved" ? "Approved · Awaiting issue" : String(item.status).toLowerCase() === "fulfilled" ? "Issued" : String(item.status || "pending").replace(/^./, value => value.toUpperCase())) : (String(item.status).toLowerCase() === "overdue" ? "Overdue · Please return" : String(item.status).toLowerCase() === "returned" ? "Returned" : "On loan")}</span>
                <small>{item.request_number || item.loan_number || "Reference pending"}</small>
                {(item.created_at ?? item.createdAt) ? <small>Recorded: {formatDate(item.created_at ?? item.createdAt)}</small> : null}
                {(item.due_at ?? item.dueAt) ? <p>Due date: {formatDate(item.due_at ?? item.dueAt)}</p> : null}
                {item.kind === "Loan" && String(item.status).toLowerCase() === "active" && Number(item.renewals_used || 0) < 2 && new Date(item.due_at).getTime() >= Date.now() ? <button className="btn btn-outline btn-sm" type="button" disabled={renewingId === item.id} onClick={() => void renewLoan(item)}>{renewingId === item.id ? "Renewing…" : `Renew loan (${2 - Number(item.renewals_used || 0)} left)`}</button> : null}
              </div>
            ))}
          </div>
          <div className="section-header top-gap"><h3>My library activity</h3></div>
          <div id="learnerStats" className="stats-grid">
            {stats.map(([label, value]) => (
              <div key={label} className="stat-card">
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <section className="member-attendance-history">
            <div className="profile-edit-heading"><div><h3>My library visits</h3><p>Your check-in and check-out history, synced with the librarian's register.</p></div><span className="member-attendance-total">{myAttendance.length} recent visits</span></div>
            {myAttendance.length ? <div className="member-attendance-list">{myAttendance.slice(0,5).map(visit => <article key={visit.id} className="member-attendance-row"><span className={"member-attendance-dot" + (visit.status === "In library" ? " is-inside" : "")}></span><div><strong>{visit.status === "In library" ? "Currently in library" : "Library visit completed"}</strong><small>Arrived {new Date(visit.checkInAt).toLocaleString("en-KE", {dateStyle:"medium",timeStyle:"short"})}</small></div><div><strong>{visit.checkOutAt ? new Date(visit.checkOutAt).toLocaleTimeString("en-KE", {hour:"2-digit",minute:"2-digit"}) : "Not checked out"}</strong><small>{visit.durationMinutes != null ? visit.durationMinutes + " minutes" : "Visit in progress"}</small></div></article>)}</div> : <p className="muted member-attendance-empty">Your library visits will appear here after your first check-in.</p>}
          </section>
        </div>
      </div>
    </section>
  );
}
