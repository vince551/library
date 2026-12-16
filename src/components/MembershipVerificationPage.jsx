import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import "../styles/membership-verification.css";

export function MembershipVerificationPage() {
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const membership = params.get("membership") || "";
    const signature = params.get("signature") || "";
    if (!membership || !signature) {
      setState({ loading: false, data: null, error: "This verification link is incomplete." });
      return;
    }
    let active = true;
    apiRequest("/members/verify?" + new URLSearchParams({ membership, signature }).toString())
      .then(data => { if (active) setState({ loading: false, data, error: "" }); })
      .catch(error => { if (active) setState({ loading: false, data: null, error: error.message || "We could not verify this card." }); });
    return () => { active = false; };
  }, []);

  const member = state.data?.membership;
  const active = Boolean(state.data?.verified);
  const issued = member?.issuedAt
    ? new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", year: "numeric" }).format(new Date(member.issuedAt))
    : "Not available";

  return (
    <main className="amg-verification-page">
      <section className="amg-verification-card" aria-live="polite">
        <img src="/images/logo.jpg" alt="AMG Library" className="amg-verification-logo" />
        <p className="amg-verification-eyebrow">AMG LIBRARY · MEMBER SERVICES</p>
        <h1>Membership verification</h1>
        {state.loading ? <p className="amg-verification-message">Checking membership status securely…</p> : null}
        {!state.loading && state.error ? <div className="amg-verification-result is-invalid"><strong>Unable to verify</strong><p>{state.error}</p></div> : null}
        {!state.loading && member ? <>
          <div className={"amg-verification-result " + (active ? "is-active" : "is-inactive")}>
            <strong>{active ? "Verified · Active membership" : "Not active"}</strong>
            <p>{state.data.message}</p>
          </div>
          <dl className="amg-verification-details">
            <div><dt>Cardholder</dt><dd>{member.fullName}</dd></div>
            <div><dt>Membership number</dt><dd>{member.membershipNumber}</dd></div>
            <div><dt>Current status</dt><dd>{String(member.status).toUpperCase()}</dd></div>
            <div><dt>Issue date</dt><dd>{issued}</dd></div>
          </dl>
        </> : null}
        <p className="amg-verification-footnote">This page confirms the membership status recorded by AMG Library at the time of checking. For assistance, contact the library directly.</p>
        <a className="amg-verification-home" href="/">AMG Library home</a>
      </section>
    </main>
  );
}
