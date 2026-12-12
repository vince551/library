import { useRef, useState } from "react";
import { useAuth } from "../store/AuthProvider";
import { NotificationBell } from "./NotificationBell";

const ITEMS = [
  { id: "heroSection", label: "Overview", icon: "⌂" },
  { id: "libShelfSection", label: "Lib Shelf", icon: "▤" },
  { id: "profileSection", label: "My Borrowing & Card", icon: "▣" },
  { id: "newsSection", label: "News & Events", icon: "◷" }
];

export function LearnerSidebar({ section, onNavigate }) {
  const { user, profile, logout, updatePhoto } = useAuth();
  const [open, setOpen] = useState(false);
  const avatarInput = useRef(null);
  const name = profile?.fullName || user?.full_name || "AMG Learner";
  const initials = name.trim().split(/\s+/).filter(Boolean).filter(Boolean).length ? name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase() : "AM";
  const navigate = id => { setOpen(false); onNavigate(id); };
  const changePhoto = async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await updatePhoto(file);
  };
  const avatar = profile?.photoURL
    ? <img src={profile.photoURL} alt="" />
    : initials;

  return <>
    <aside className={"amg-learner-sidebar" + (open ? " is-open" : "")} aria-label="Learner navigation">
      <button type="button" className="amg-sidebar-brand" onClick={() => navigate("heroSection")}>
        <img className="amg-sidebar-logo" src="/images/logo.jpg" alt="AMG Library" />
        <span><strong>AMG LIBRARY</strong><small>KIBRA · LEARNER SPACE</small></span>
      </button>
      <div className="amg-sidebar-label">YOUR WORKSPACE</div>
      <nav className="amg-sidebar-nav">
        {ITEMS.map(item => <button key={item.id} type="button" className={section === item.id ? "active" : ""} aria-current={section === item.id ? "page" : undefined} onClick={() => navigate(item.id)}>
          <span className="amg-sidebar-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>{section === item.id ? <i aria-hidden="true"/> : null}
        </button>)}
      </nav>
      <div className="amg-sidebar-bottom">
        <div className="amg-sidebar-member"><button type="button" className="amg-sidebar-avatar" aria-label="Change profile photo" onClick={() => avatarInput.current?.click()}>{avatar}</button><span><strong>{name}</strong><small>{profile?.isApproved ? "Approved member" : "Membership pending"}</small></span></div>
        <button type="button" className="amg-sidebar-logout" onClick={() => void logout()}><span aria-hidden="true">↪</span> Sign out</button>
      </div>
    </aside>
    {open ? <button type="button" className="amg-sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)}/> : null}

    <header className="amg-learner-mobilebar">
      <button type="button" className="amg-mobile-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "×" : "☰"}</button>
      <button type="button" className="amg-mobile-brand" onClick={() => navigate("heroSection")}><img src="/images/logo.jpg" alt="AMG Library" /><span>LEARNER SPACE</span></button>
      <div className="amg-mobile-account">
        <NotificationBell onNavigate={navigate}/>
        <button type="button" className="amg-top-avatar" aria-label="Change profile photo" onClick={() => avatarInput.current?.click()}>{avatar}</button>
      </div>
    </header>

    <header className="amg-learner-topbar">
      <button type="button" className="amg-mobile-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "×" : "☰"}</button>
      <div className="amg-top-heading"><span>AMG LEARNER SPACE</span><strong>{ITEMS.find(item => item.id === section)?.label || "Overview"}</strong></div>
      <div className="amg-top-account">
        <NotificationBell onNavigate={navigate}/>
        <div className="amg-top-profile">
          <button type="button" className="amg-top-avatar" aria-label="Change profile photo" onClick={() => avatarInput.current?.click()}>{avatar}</button>
          <button type="button" className="amg-top-profile-copy" onClick={() => navigate("profileSection")}><strong>{name}</strong><small>My profile</small></button>
        </div>
      </div>
    </header>
    <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={changePhoto}/>
  </>;
}
