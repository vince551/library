import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../store/AuthProvider";
import { useLibrary } from "../../store/LibraryProvider";
import { CardModal } from "../CardModal";
import { AllLearnersTab, BorrowRequestsTab, PendingLearnersTab } from "./MembershipTabs";
import { BooksTab } from "./BooksTab";
import { AttendanceTab } from "./AttendanceTab";
import { EbooksTab, NewsAdminTab } from "./ContentTabs";
import { StatisticsTab } from "./StatisticsTab";
import { SecurityCenterTab } from "./SecurityCenterTab";

const MODULES = [
  { id:"overview",title:"Dashboard",icon:"grid",group:"workspace" },
  { id:"borrowRequestsTab",title:"Borrowing Desk",icon:"arrow-left-right",group:"workspace",countKey:"requests" },
  { id:"pendingLearnersTab",title:"Applications",icon:"clipboard-check",group:"workspace",countKey:"pendingMembers" },
  { id:"allLearnersTab",title:"Member Directory",icon:"users",group:"workspace",countKey:"members" },
  { id:"cardsAdminTab",title:"Membership Cards",icon:"id-card",group:"workspace",countKey:"members" },
  { id:"booksAdminTab",title:"Book Collection",icon:"book-open",group:"collection",countKey:"books" },
  { id:"ebooksTab",title:"E-Library",icon:"library",group:"collection",countKey:"ebooks" },
  { id:"attendanceTab",title:"Attendance",icon:"calendar-check",group:"operations",countKey:"inside" },
  { id:"newsAdminTab",title:"News & events",icon:"newspaper",group:"operations" },
  { id:"statisticsTab",title:"Insights & Reports",icon:"chart",group:"operations" },
  { id:"securityCenterTab",title:"Security & Audit",icon:"shield",group:"operations" }
];
const MODULE_TITLES=Object.fromEntries(MODULES.map(item=>[item.id,item.title]));
const GROUPS=[{id:"workspace",label:"LIBRARY"},{id:"collection",label:"COLLECTION"},{id:"operations",label:"MANAGEMENT"}];
const formatToday=()=>new Intl.DateTimeFormat("en-KE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());

function NavIcon({name}) {
  const paths={grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,users:<><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,book:<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></>,card:<><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M6 16c.7-1.5 3.3-1.5 4 0M13 10h5M13 14h5"/></>,check:<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 11 2 2 5-5M8 17h8"/></>,swap:<><path d="m16 3 4 4-4 4M4 7h16M8 21l-4-4 4-4M20 17H4"/></>,calendar:<><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18m-13 5 2 2 4-4"/></>,news:<><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/></>,chart:<><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-7"/></>,shield:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,library:<><path d="M4 5.5 8 3l4 2.5L8 8 4 5.5ZM4 12l4-2.5 4 2.5L8 14.5 4 12ZM4 18.5 8 16l4 2.5L8 21l-4-2.5ZM14 5h6M14 12h6M14 19h6"/></>};
  const key=name==="book-open"?"book":name==="id-card"?"card":name==="clipboard-check"?"check":name==="arrow-left-right"?"swap":name==="calendar-check"?"calendar":name==="newspaper"?"news":name;
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[key]||paths.grid}</g></svg>;
}

function CardsTab({members,onViewCard}) {
  const eligible=members.filter(member=>String(member.status||"").toLowerCase()==="active");
  return <div id="cardsAdminTab" className="tab-content active admin-cards-page">
    <div className="admin-page-intro"><div><span className="eyebrow">MEMBER SERVICES</span><h3>Library membership cards</h3><p className="muted">Preview or download a member's official AMG Library card.</p></div><span className="admin-result-count">{eligible.length} active cards</span></div>
    <div className="table-responsive"><table className="data-table">
      <thead><tr><th>Membership #</th><th>Member</th><th>School</th><th>Education level</th><th>Card actions</th></tr></thead>
      <tbody>{eligible.length===0?<tr><td colSpan="5">No active member cards are available yet.</td></tr>:eligible.map(member=><tr key={member.id}>
        <td data-label="Membership #"><strong>{member.membership_number||"Not issued"}</strong></td><td data-label="Member">{member.full_name||"—"}</td>
        <td data-label="School">{member.school||"—"}</td><td data-label="Education level">{member.edu_level||"—"}</td>
        <td data-label="Card actions"><button className="btn btn-sm btn-primary" type="button" onClick={()=>onViewCard(member)}>Preview / download card</button></td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}

export function Desk({active}) {
  const {profile,user,logout,updateProfile,updatePhoto}=useAuth();
  const {members,books,ebooks,requests,attendanceSummary,refreshAdmin}=useLibrary();
  const [tab,setTab]=useState("overview");
  const [circulationHandoff,setCirculationHandoff]=useState(null);
  const [cardMember,setCardMember]=useState(null);
  const [mobileMenu,setMobileMenu]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);
  const [profileSaving,setProfileSaving]=useState(false);
  const [notifications,setNotifications]=useState([]);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [profileForm,setProfileForm]=useState({fullName:profile?.fullName||"",email:profile?.email||"",phone:profile?.phone||"",address:profile?.address||""});
  const handleOpenIssueDesk=useCallback(request=>{setCirculationHandoff(request);setTab("attendanceTab");},[]);
  const handleHandoffHandled=useCallback(()=>setCirculationHandoff(null),[]);
  const refreshNotifications=async()=>{
    try{const result=await apiRequest("/notifications");setNotifications(result.notifications||[]);}
    catch(error){console.error("Could not load database notifications:",error.message);}
  };
  useEffect(()=>{
    if(!active)return;
    void refreshAdmin();
    void refreshNotifications();
    const poll=window.setInterval(()=>{void refreshAdmin();void refreshNotifications();},30000);
    return()=>window.clearInterval(poll);
  },[active,refreshAdmin]);
  useEffect(()=>{setMobileMenu(false);},[tab]);
  useEffect(()=>{setProfileForm({fullName:profile?.fullName||"",email:profile?.email||"",phone:profile?.phone||"",address:profile?.address||""});},[profile]);
  const pendingRequests=requests.filter(r=>String(r.status||"").toLowerCase()==="pending").length;
  const pendingMembers=members.filter(m=>String(m.status||"").toLowerCase()==="pending").length;
  const inside=Number(attendanceSummary.currentlyInside)||0;
  const availableCopies=books.reduce((sum,book)=>sum+Number(book.available||0),0);
  const staffName=profile?.fullName||user?.email||"Librarian";
  const initials=staffName.split(/[\s@.]+/).filter(Boolean).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"L";
  const counts={requests:pendingRequests,pendingMembers,members:members.length,books:books.length,inside,ebooks:ebooks.length};
  const unreadNotifications=notifications.filter(item=>!item.read_at).length;
  const openNotification=async item=>{const target=item.link==="pendingLearnersTab"?"pendingLearnersTab":item.link==="borrowRequestsTab"?"borrowRequestsTab":null;if(target)setTab(target);if(!item.read_at){try{await apiRequest(`/notifications/${encodeURIComponent(item.id)}/read`,{method:"PATCH"});await refreshNotifications();}catch(error){console.error("Could not mark notification read:",error.message);}}setNotificationsOpen(false);};
  const markAllRead=async()=>{try{await apiRequest("/notifications/read-all",{method:"PATCH"});await refreshNotifications();}catch(error){console.error("Could not mark notifications read:",error.message);}};
  const clearNotifications=async()=>{try{await apiRequest("/notifications",{method:"DELETE"});setNotifications([]);}catch(error){console.error("Could not clear notifications:",error.message);}};
  const renderPage=()=>{
    switch(tab){
      case "overview":return <div className="workspace-home">
        <header className="workspace-hero workspace-hero-compact"><div className="workspace-hero-copy"><span className="workspace-eyebrow">AMG LIBRARY KIBRA · STAFF WORKSPACE</span><h2>Good to see you, {staffName.split(" ")[0]}.</h2><p>Here is your library at a glance.</p></div><div className="workspace-hero-meta"><span>TODAY</span><strong>{formatToday()}</strong></div></header>
        <div className="workspace-metrics" aria-label="Library overview">
          <div className="workspace-metric"><strong>{members.length}</strong><span>Registered members</span></div><div className="workspace-metric"><strong>{books.length}</strong><span>Physical book titles</span></div><div className="workspace-metric"><strong>{pendingRequests}</strong><span>Requests to review</span></div><div className="workspace-metric"><strong>{availableCopies}</strong><span>Available copies</span></div>
        </div>
        <StatisticsTab active compact/>
      </div>;
      case "borrowRequestsTab":return <BorrowRequestsTab active onOpenIssueDesk={handleOpenIssueDesk}/>;
      case "pendingLearnersTab":return <PendingLearnersTab active/>;
      case "allLearnersTab":return <AllLearnersTab active onViewCard={setCardMember}/>;
      case "cardsAdminTab":return <CardsTab members={members} onViewCard={setCardMember}/>;
      case "booksAdminTab":return <BooksTab active/>;
      case "attendanceTab":return <AttendanceTab active handoffRequest={circulationHandoff} onHandoffHandled={handleHandoffHandled}/>;
      case "ebooksTab":return <EbooksTab active/>;
      case "newsAdminTab":return <NewsAdminTab active/>;
      case "statisticsTab":return <StatisticsTab active/>;
      case "securityCenterTab":return <SecurityCenterTab active/>;
      default:return null;
    }
  };
  return <section id="librarianSection" className={"section"+(active?" active":"")}>
    <div className="amg-admin-shell">
      <aside className={"amg-admin-sidebar"+(mobileMenu?" is-open":"")}>
        <div className="amg-admin-brand"><img src="/images/logo.png" alt="AMG Library Kibra logo" className="amg-admin-brand-logo" onError={event=>{event.currentTarget.style.display="none";}}/><span><strong>AMG Library <span>Kibra</span></strong><small>LIBRARIAN WORKSPACE</small></span></div>
        <nav className="amg-admin-nav" aria-label="Librarian navigation">
          {GROUPS.map(group=><div className="amg-admin-nav-group" key={group.id}>
            <p className="amg-admin-nav-caption">{group.label}</p>
            {MODULES.filter(item=>item.group===group.id).map(item=><button key={item.id} type="button" className={"amg-admin-nav-item"+(tab===item.id?" active":"")} aria-current={tab===item.id?"page":undefined} onClick={()=>setTab(item.id)}>
              <span className="amg-admin-nav-icon"><NavIcon name={item.icon}/></span><span className="amg-admin-nav-label">{item.title}</span>{item.countKey?<span className="amg-admin-nav-count">{counts[item.countKey]}</span>:null}
            </button>)}
          </div>)}
        </nav>
        <div className="amg-admin-sidebar-bottom"><div className="amg-admin-account"><button className="amg-admin-avatar amg-admin-avatar-button" type="button" title="Edit profile" aria-label="Edit your profile" onClick={()=>setProfileOpen(true)}>{profile?.photoURL?<img src={profile.photoURL} alt="" />:initials}</button><span className="amg-admin-account-copy"><strong>{staffName}</strong><small>Librarian</small></span><button className="amg-admin-logout" type="button" onClick={()=>void logout()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-8h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7"/></svg> Logout</button></div>
        </div>
      </aside>
      {mobileMenu?<button className="amg-admin-scrim" type="button" aria-label="Close navigation" onClick={()=>setMobileMenu(false)}/>:null}
      <main className="amg-admin-main">
        <header className="amg-admin-topbar"><button type="button" className="amg-admin-mobile-toggle" aria-label="Open navigation" aria-expanded={mobileMenu} onClick={()=>setMobileMenu(true)}><span className="amg-menu-lines"/></button>
          <div className="amg-admin-breadcrumb"><span>Workspace</span><b>/</b><strong>{MODULE_TITLES[tab]}</strong></div>
          <div className="amg-admin-topbar-actions"><div className="amg-notifications"><button type="button" className="amg-notification-bell" aria-label={`Notifications${unreadNotifications?`, ${unreadNotifications} unread`:""}`} aria-expanded={notificationsOpen} onClick={()=>setNotificationsOpen(value=>!value)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{unreadNotifications>0?<span className="amg-notification-badge">{unreadNotifications>99?"99+":unreadNotifications}</span>:null}</button>{notificationsOpen?<div className="amg-notification-panel" role="dialog" aria-label="Notifications"><div className="amg-notification-heading"><div><strong>Notifications</strong><small>{unreadNotifications} unread</small></div><div className="amg-notification-tools"><button type="button" onClick={markAllRead} disabled={!unreadNotifications}>Mark all read</button><button type="button" onClick={clearNotifications} disabled={!notifications.length}>Clear all</button><button type="button" aria-label="Close notifications" onClick={()=>setNotificationsOpen(false)}>×</button></div></div><div className="amg-notification-list">{notifications.length===0?<p className="amg-notification-empty">You are all caught up. New learner applications and borrowing requests will appear here.</p>:notifications.map(item=><div key={item.id} className={`amg-notification-item${item.read_at?"":" is-unread"}`}><button type="button" className="amg-notification-open" onClick={()=>void openNotification(item)}><span className="amg-notification-dot"/><span className="amg-notification-copy"><strong>{item.title}</strong><span>{item.message}</span><small>{new Date(item.created_at).toLocaleString("en-KE")}</small></span></button><button type="button" className="amg-notification-dismiss" aria-label="Clear notification" onClick={()=>void apiRequest(`/notifications/${encodeURIComponent(item.id)}`,{method:"DELETE"}).then(refreshNotifications).catch(error=>console.error(error))}>×</button></div>)}</div></div>:null}</div><button type="button" className="amg-admin-top-avatar" title="Edit profile" aria-label="Edit librarian profile" onClick={()=>setProfileOpen(true)}>{profile?.photoURL?<img src={profile.photoURL} alt=""/>:initials}</button></div>
        </header>
        <div className="amg-admin-page">{tab!=="overview"?<div className="amg-admin-page-heading"><div><span className="amg-admin-page-kicker">AMG LIBRARY KIBRA / ADMINISTRATION</span><h1>{MODULE_TITLES[tab]}</h1><p>{"Manage "+MODULE_TITLES[tab].toLowerCase()+" for your library."}</p></div></div>:null}
          <div className="amg-admin-page-content">{renderPage()}</div>
        </div>
      </main>
    </div>
    <CardModal member={cardMember} onClose={()=>setCardMember(null)}/>
    {profileOpen?<div className="amg-profile-overlay" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setProfileOpen(false);}}><section className="amg-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="amg-profile-title"><header className="amg-profile-dialog-head"><div><span className="amg-admin-page-kicker">ACCOUNT SETTINGS</span><h2 id="amg-profile-title">My profile</h2><p>Update your librarian account details.</p></div><button type="button" className="amg-profile-close" aria-label="Close profile" onClick={()=>setProfileOpen(false)}>×</button></header><form onSubmit={async event=>{event.preventDefault();setProfileSaving(true);const ok=await updateProfile(profileForm);setProfileSaving(false);if(ok)setProfileOpen(false);}}><div className="amg-profile-photo-row"><div className="amg-profile-photo">{profile?.photoURL?<img src={profile.photoURL} alt="Profile" />:initials}</div><label className="amg-profile-photo-action">Change photo<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void updatePhoto(file);}}/></label><small>JPEG, PNG or WebP · up to 5 MB</small></div><div className="amg-profile-fields"><label>Full name<input required minLength="2" maxLength="150" value={profileForm.fullName} onChange={event=>setProfileForm(current=>({...current,fullName:event.target.value}))}/></label><label>Email address<input type="email" value={profileForm.email} onChange={event=>setProfileForm(current=>({...current,email:event.target.value}))} placeholder="name@example.com"/></label><label>Phone number<input type="tel" maxLength="30" value={profileForm.phone} onChange={event=>setProfileForm(current=>({...current,phone:event.target.value}))} placeholder="+254..."/></label><label>Address<input maxLength="240" value={profileForm.address} onChange={event=>setProfileForm(current=>({...current,address:event.target.value}))} placeholder="Your address"/></label></div><footer className="amg-profile-actions"><button type="button" className="amg-profile-cancel" onClick={()=>setProfileOpen(false)}>Cancel</button><button type="submit" className="amg-profile-save" disabled={profileSaving}>{profileSaving?"Saving…":"Save changes"}</button></footer></form></section></div>:null}
  </section>;
}
