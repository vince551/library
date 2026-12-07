import { forwardRef } from "react";
import "../styles/member-card-branding.css";
import { Barcode, QrCode } from "./Barcode";
import { avatarUrl, formatCardDate } from "../lib/format";

const RULES = [
  "This card remains the property of AMG Library.",
  "Present it when borrowing books or using library services.",
  "Do not lend this card to another person.",
  "Report a lost or damaged card to the librarian."
];

const displayDate = value => value ? formatCardDate(value) : "Not specified";

/** Branded, two-sided AMG membership identity card. */
export const MemberCard = forwardRef(function MemberCard({ profile, className = "amg-card-pair" }, ref) {
  const libraryNumber = profile?.libraryNumber || profile?.membership_number || profile?.membershipNumber || profile?.library_number || "";
  const photoURL = profile?.photoURL || profile?.photo_url || avatarUrl(libraryNumber || profile?.fullName);
  const issueDate = formatCardDate(profile?.approvedAt || profile?.decisionAt || profile?.approved_at);
  const expiryDate = profile?.expiresAt || profile?.expiryDate || profile?.expires_at || profile?.validUntil;
  const accountRole = String(profile?.role || "member").toLowerCase();
  const isStaff = accountRole === "librarian" || accountRole === "admin";
  const roleLabel = accountRole === "admin" ? "ADMINISTRATOR" : "LIBRARIAN";
  const rawStatus = String(profile?.membershipStatus || profile?.membership_status || profile?.status || (profile?.isApproved ? "active" : "pending")).toLowerCase();
  const status = rawStatus === "active" || profile?.isApproved ? "ACTIVE" : rawStatus === "suspended" ? "SUSPENDED" : rawStatus === "expired" ? "EXPIRED" : rawStatus === "rejected" || rawStatus === "denied" ? "REJECTED" : "PENDING";
  const fullName = profile?.fullName || profile?.full_name || "Member name";
  const school = profile?.school || "School not provided";
  const education = isStaff ? roleLabel : (profile?.eduLevel || profile?.edu_level || "Learner");
  const studyLevel = isStaff ? "AMG Library Team" : (profile?.studyLevel || profile?.study_level || "Study level not provided");

  return (
    <div ref={ref} className={className}>
      <article className="amg-id-card amg-id-front">
        <aside className="amg-id-brand-panel">
          <div className="amg-id-logo-wrap">
            <img className="amg-id-logo" src="/images/logo.png" alt="AMG Library logo" crossOrigin="anonymous" />
          </div>
          <div className="amg-id-brand-name">AMG LIBRARY</div>
          <div className="amg-id-tagline">LEARN · DISCOVER · GROW</div>
          <div className="amg-id-brand-meta">OFFICIAL {isStaff ? "STAFF" : "MEMBERSHIP"} IDENTITY</div>
          <div className="amg-id-stripes" aria-hidden="true" />
        </aside>

        <div className="amg-id-front-content">
          <div className="amg-id-front-heading">
            <div>
              <span className="amg-id-kicker">MEMBERSHIP IDENTIFICATION</span>
              <strong>{isStaff ? "LIBRARY STAFF CARD" : "LEARNER MEMBERSHIP CARD"}</strong>
            </div>
            <span className={"amg-id-status amg-id-status--" + status.toLowerCase()}>{status}</span>
          </div>

          <div className="amg-id-person">
            <img className="amg-id-photo" src={photoURL} alt={isStaff ? "Staff profile photo" : "Learner profile photo"} crossOrigin="anonymous" />
            <div className="amg-id-details">
              <h3>{fullName}</h3>
              <div className="amg-id-pills">
                <span>{education}</span>
                <span>{studyLevel}</span>
              </div>
              <small>{isStaff ? "STAFF IDENTIFICATION NO." : "MEMBERSHIP NUMBER"}</small>
              <strong>{libraryNumber || "Awaiting assignment"}</strong>
              <span className="amg-id-school">{school}</span>
            </div>
          </div>

          <div className="amg-id-qr-block">
            <span>SCAN TO IDENTIFY</span>
            {libraryNumber ? <QrCode value={libraryNumber} /> : <span className="amg-id-code-pending">ID PENDING</span>}
            <small>AMG MEMBER ID</small>
          </div>

          <div className="amg-id-front-barcode">
            {libraryNumber ? <Barcode value={libraryNumber} /> : null}
          </div>
          <div className="amg-id-front-footer">
            <span>Issued by AMG Library</span>
            <span>Keep this card safe</span>
          </div>
        </div>
      </article>

      <article className="amg-id-card amg-id-back">
        <header className="amg-id-back-brand">
          <div className="amg-id-back-brand-lockup">
            <img src="/images/logo.png" alt="AMG Library logo" crossOrigin="anonymous" />
            <div><strong>AMG LIBRARY</strong><small>MEMBERSHIP & IDENTITY SERVICES</small></div>
          </div>
          <span>{isStaff ? "STAFF ID · REVERSE" : "MEMBER ID · REVERSE"}</span>
        </header>

        <div className="amg-id-back-content">
          <section className="amg-id-rules">
            <h3>CARDHOLDER GUIDELINES</h3>
            <ol>{RULES.map(rule => <li key={rule}>{rule}</li>)}</ol>
          </section>
          <section className="amg-id-back-reference">
            <span className="amg-id-back-label">MEMBERSHIP REFERENCE</span>
            {libraryNumber ? <Barcode value={libraryNumber} height={42} width={1.25} /> : null}
            <strong>{libraryNumber || "Membership number pending"}</strong>
            <div className="amg-id-dates">
              <div><b>ISSUED</b><strong>{issueDate}</strong></div>
              {expiryDate ? <div><b>VALID UNTIL</b><strong>{displayDate(expiryDate)}</strong></div> : null}
            </div>
          </section>
        </div>

        <footer className="amg-id-back-footer">
          <div><strong>NEED HELP?</strong><span>Contact your AMG Library librarian</span></div>
          <b>LEARN · DISCOVER · GROW</b>
        </footer>
      </article>
    </div>
  );
});
