import { forwardRef } from "react";
import "../styles/member-card-branding.css";
import { Barcode, QrCode } from "./Barcode";
import { avatarUrl, formatCardDate } from "../lib/format";

const RULES = [
  "This card remains the property of AMG Library.",
  "Present it when borrowing books or using library services.",
  "This card is personal and must not be shared.",
  "Report a lost or damaged card to the librarian."
];

const displayDate = value => value ? formatCardDate(value) : "Not specified";

export const MemberCard = forwardRef(function MemberCard({ profile, className = "amg-card-pair" }, ref) {
  const libraryNumber = profile?.libraryNumber || profile?.membership_number || profile?.membershipNumber || profile?.library_number || "";
  const photoURL = profile?.photoURL || profile?.photo_url || avatarUrl(libraryNumber || profile?.fullName);
  const issueDate = formatCardDate(profile?.approvedAt || profile?.decisionAt || profile?.approved_at);
  const expiryDate = profile?.expiresAt || profile?.expiryDate || profile?.expires_at || profile?.validUntil;
  const accountRole = String(profile?.role || "member").toLowerCase();
  const isStaff = accountRole === "librarian" || accountRole === "admin";
  const roleLabel = accountRole === "admin" ? "ADMINISTRATOR" : "LIBRARIAN";
  const rawStatus = String(profile?.membershipStatus || profile?.membership_status || profile?.status || "").toLowerCase();
  const isApproved = Boolean(profile?.isApproved ?? profile?.is_approved ?? ["active", "approved"].includes(rawStatus));
  const status = isApproved || rawStatus === "active" || rawStatus === "approved" ? "ACTIVE" : rawStatus === "suspended" ? "SUSPENDED" : rawStatus === "expired" ? "EXPIRED" : rawStatus === "rejected" || rawStatus === "denied" ? "REJECTED" : "PENDING";
  const fullName = profile?.fullName || profile?.full_name || "Member name";
  const school = profile?.school || "School not provided";
  const education = isStaff ? roleLabel : (profile?.eduLevel || profile?.edu_level || "Learner");
  const studyLevel = isStaff ? "AMG Library Team" : (profile?.studyLevel || profile?.study_level || "Study level not provided");

  return (
    <div ref={ref} className={className}>
      <article className="amg-id-card amg-id-front">
        <header className="amg-front-top">
          <div className="amg-front-brand">
            <span className="amg-logo-frame"><img src="/images/logo.jpg" alt="AMG Library" crossOrigin="anonymous" /></span>
            <span className="amg-brand-copy"><strong>AMG LIBRARY</strong><small>LEARN · DISCOVER · GROW</small></span>
          </div>
          <div className="amg-front-title"><small>OFFICIAL IDENTIFICATION</small><strong>{isStaff ? "STAFF MEMBERSHIP CARD" : "LIBRARY MEMBERSHIP CARD"}</strong></div>
          <span className={"amg-id-status amg-id-status--" + status.toLowerCase()}>{status}</span>
        </header>

        <div className="amg-front-main">
          <div className="amg-front-portrait"><img src={photoURL} alt="Member portrait" crossOrigin="anonymous" /></div>
          <div className="amg-front-details">
            <span className="amg-field-label">CARDHOLDER</span>
            <h3>{fullName}</h3>
            <div className="amg-member-tags"><span>{education}</span><span>{studyLevel}</span></div>
            <div className="amg-member-number"><small>{isStaff ? "STAFF IDENTIFICATION NUMBER" : "MEMBERSHIP NUMBER"}</small><strong>{libraryNumber || "PENDING ASSIGNMENT"}</strong></div>
            <div className="amg-member-school"><small>SCHOOL / INSTITUTION</small><strong>{school}</strong></div>
          </div>
          <div className="amg-front-qr">
            <span>SCAN MEMBER ID</span>
            {libraryNumber ? <QrCode value={!isStaff && profile?.verificationUrl ? profile.verificationUrl : libraryNumber} size={92} /> : <div className="amg-qr-pending">ID PENDING</div>}
            <small>AMG · {libraryNumber || "MEMBER"}</small>
          </div>
        </div>

        <footer className="amg-front-bottom">
          <div className="amg-front-barcode">{libraryNumber ? <Barcode value={libraryNumber} height={29} width={1.35} /> : null}</div>
          <div className="amg-front-dates"><span><small>ISSUED</small><strong>{issueDate}</strong></span>{expiryDate ? <span><small>VALID UNTIL</small><strong>{displayDate(expiryDate)}</strong></span> : null}</div>
          <div className="amg-front-footer-note">PROPERTY OF AMG LIBRARY</div>
        </footer>
      </article>

      <article className="amg-id-card amg-id-back">
        <section className="amg-back-art">
          <div className="amg-back-art-logo"><img src="/images/logo.jpg" alt="AMG Library logo" crossOrigin="anonymous" /></div>
          <div className="amg-back-art-name">AMG<br />LIBRARY</div>
          <div className="amg-book-shelf" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <strong>LEARN · DISCOVER · GROW</strong>
        </section>
        <section className="amg-back-info">
          <header><small>AMG LIBRARY</small><h3>MEMBERSHIP INFORMATION</h3></header>
          <div className="amg-back-guidelines">
            <h4>CARDHOLDER GUIDELINES</h4>
            <ol>{RULES.map(rule => <li key={rule}>{rule}</li>)}</ol>
          </div>
          <div className="amg-back-contact">
            <span className="amg-contact-mark">i</span>
            <div><strong>NEED ASSISTANCE?</strong><small>Please contact the AMG Library librarian for help with your membership.</small></div>
          </div>
          <footer><span>THIS CARD IS NON-TRANSFERABLE</span><span>AMG LIBRARY · MEMBER SERVICES</span></footer>
        </section>
      </article>
    </div>
  );
});
