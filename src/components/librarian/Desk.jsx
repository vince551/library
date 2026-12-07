import { useEffect, useState } from "react";
import { useAuth } from "../../store/AuthProvider";
import { useLibrary } from "../../store/LibraryProvider";
import { CardModal } from "../CardModal";
import { AllLearnersTab, BorrowRequestsTab, PendingLearnersTab } from "./MembershipTabs";
import { BooksTab } from "./BooksTab";
import { AttendanceTab } from "./AttendanceTab";
import { EbooksTab, NewsAdminTab } from "./ContentTabs";
import { StatisticsTab } from "./StatisticsTab";

const MODULES = [
  { id:"overview",title:"Dashboard",icon:"▦",group:"workspace" },
  { id:"borrowRequestsTab",title:"Borrowing Desk",icon:"↗",group:"workspace",countKey:"requests" },
  { id:"pendingLearnersTab",title:"Applications",icon:"✓",group:"workspace",countKey:"pendingMembers" },
  { id:"allLearnersTab",title:"Member Directory",icon:"◎",group:"workspace",countKey:"members" },
  { id:"cardsAdminTab",title:"Membership Cards",icon:"▣",group:"workspace",countKey:"members" },
  { id:"booksAdminTab",title:"Book Collection",icon:"▤",group:"collection",countKey:"books" },
  { id:"ebooksTab",title:"E-Library",icon:"▧",group:"collection",countKey:"ebooks" },
  { id:"attendanceTab",title:"Attendance",icon:"⌁",group:"operations",countKey:"inside" },
  { id:"newsAdminTab",title:"News & events",icon:"✳",group:"operations" },
  { id:"statisticsTab",title:"Insights & Reports",icon:"▥",group:"operations" }
];
const MODULE_TITLES=Object.fromEntries(MODULES.map(item=>[item.id,item.title]));
const GROUPS=[{id:"workspace",label:"LIBRARY"},{id:"collection",label:"COLLECTION"},{id:"operations",label:"MANAGEMENT"}];
const formatToday=()=>new Intl.DateTimeFormat("en-KE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());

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
  const [cardMember,setCardMember]=useState(null);
  const [mobileMenu,setMobileMenu]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);
  const [profileSaving,setProfileSaving]=useState(false);
  const [profileForm,setProfileForm]=useState({fullName:profile?.fullName||"",email:profile?.email||"",phone:profile?.phone||"",address:profile?.address||""});
  useEffect(()=>{if(active) void refreshAdmin();},[active,refreshAdmin]);
  useEffect(()=>{setMobileMenu(false);},[tab]);
  useEffect(()=>{setProfileForm({fullName:profile?.fullName||"",email:profile?.email||"",phone:profile?.phone||"",address:profile?.address||""});},[profile]);
  const pendingRequests=requests.filter(r=>String(r.status||"").toLowerCase()==="pending").length;
  const pendingMembers=members.filter(m=>String(m.status||"").toLowerCase()==="pending").length;
  const inside=Number(attendanceSummary.currentlyInside)||0;
  const availableCopies=books.reduce((sum,book)=>sum+Number(book.available||0),0);
  const staffName=profile?.fullName||user?.email||"Librarian";
  const initials=staffName.split(/[\s@.]+/).filter(Boolean).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"L";
  const counts={requests:pendingRequests,pendingMembers,members:members.length,books:books.length,inside,ebooks:ebooks.length};
  const renderPage=()=>{
    switch(tab){
      case "overview":return <div className="workspace-home">
        <header className="workspace-hero workspace-hero-compact"><div className="workspace-hero-copy"><span className="workspace-eyebrow">AMG LIBRARY KIBRA · STAFF WORKSPACE</span><h2>Good to see you, {staffName.split(" ")[0]}.</h2><p>Here is your library at a glance.</p></div><div className="workspace-hero-meta"><span>TODAY</span><strong>{formatToday()}</strong></div></header>
        <div className="workspace-metrics" aria-label="Library overview">
          <div className="workspace-metric"><strong>{members.length}</strong><span>Registered members</span></div><div className="workspace-metric"><strong>{books.length}</strong><span>Physical book titles</span></div><div className="workspace-metric"><strong>{pendingRequests}</strong><span>Requests to review</span></div><div className="workspace-metric"><strong>{availableCopies}</strong><span>Available copies</span></div>
        </div>
        <StatisticsTab active compact/>
      </div>;
      case "borrowRequestsTab":return <BorrowRequestsTab active/>;
      case "pendingLearnersTab":return <PendingLearnersTab active/>;
      case "allLearnersTab":return <AllLearnersTab active onViewCard={setCardMember}/>;
      case "cardsAdminTab":return <CardsTab members={members} onViewCard={setCardMember}/>;
      case "booksAdminTab":return <BooksTab active/>;
      case "attendanceTab":return <AttendanceTab active/>;
      case "ebooksTab":return <EbooksTab active/>;
      case "newsAdminTab":return <NewsAdminTab active/>;
      case "statisticsTab":return <StatisticsTab active/>;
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
              <span className="amg-admin-nav-icon" aria-hidden="true">{item.icon}</span><span className="amg-admin-nav-label">{item.title}</span>{item.countKey?<span className="amg-admin-nav-count">{counts[item.countKey]}</span>:null}
            </button>)}
          </div>)}
        </nav>
        <div className="amg-admin-sidebar-bottom"><div className="amg-admin-account"><button className="amg-admin-avatar amg-admin-avatar-button" type="button" title="Edit profile" aria-label="Edit your profile" onClick={()=>setProfileOpen(true)}>{profile?.photoURL?<img src={profile.photoURL} alt="" />:initials}</button><span className="amg-admin-account-copy"><strong>{staffName}</strong><small>Librarian</small></span><button className="amg-admin-logout" type="button" onClick={()=>void logout()}><span aria-hidden="true">↪</span> Logout</button></div>
        </div>
      </aside>
      {mobileMenu?<button className="amg-admin-scrim" type="button" aria-label="Close navigation" onClick={()=>setMobileMenu(false)}/>:null}
      <main className="amg-admin-main">
        <header className="amg-admin-topbar"><button type="button" className="amg-admin-mobile-toggle" aria-label="Open navigation" aria-expanded={mobileMenu} onClick={()=>setMobileMenu(true)}>☰</button>
          <div className="amg-admin-breadcrumb"><span>Workspace</span><b>/</b><strong>{MODULE_TITLES[tab]}</strong></div>
          <div className="amg-admin-topbar-meta"><span className="amg-admin-status-dot"/><span>Library workspace</span></div>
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
