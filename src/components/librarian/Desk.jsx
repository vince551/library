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
  { id:"borrowRequestsTab",title:"Circulation desk",description:"Review requests and manage book returns.",icon:"↗",tone:"blue",countKey:"requests" },
  { id:"pendingLearnersTab",title:"Member approvals",description:"Review new membership applications.",icon:"✓",tone:"green",countKey:"pendingMembers" },
  { id:"allLearnersTab",title:"Members",description:"Manage member profiles and account status.",icon:"◎",tone:"green",countKey:"members" },
  { id:"cardsAdminTab",title:"Library cards",description:"View and download individual member cards.",icon:"▣",tone:"violet",countKey:"members" },
  { id:"booksAdminTab",title:"Book inventory",description:"Register print books and manage copies.",icon:"▤",tone:"amber",countKey:"books" },
  { id:"attendanceTab",title:"Attendance",description:"Check learners in and monitor occupancy.",icon:"⌁",tone:"rose",countKey:"inside" },
  { id:"ebooksTab",title:"Digital library",description:"Publish and manage PDF reading resources.",icon:"▧",tone:"violet",countKey:"ebooks" },
  { id:"newsAdminTab",title:"News & events",description:"Keep the library community informed.",icon:"✳",tone:"slate",countKey:null },
  { id:"statisticsTab",title:"Reports & analytics",description:"Review library activity and performance.",icon:"▥",tone:"blue",countKey:null }
];
const MODULE_TITLES=Object.fromEntries(MODULES.map(item=>[item.id,item.title]));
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
  const {profile,user}=useAuth();
  const {members,books,ebooks,requests,attendanceSummary,refreshAdmin}=useLibrary();
  const [tab,setTab]=useState(null);
  const [cardMember,setCardMember]=useState(null);
  useEffect(()=>{if(active) void refreshAdmin();},[active,refreshAdmin]);
  const pendingRequests=requests.filter(r=>String(r.status||"").toLowerCase()==="pending").length;
  const pendingMembers=members.filter(m=>String(m.status||"").toLowerCase()==="pending").length;
  const inside=Number(attendanceSummary.currentlyInside)||0;
  const availableCopies=books.reduce((sum,book)=>sum+Number(book.available||0),0);
  const staffName=profile?.fullName||user?.email||"Librarian";
  const counts={requests:pendingRequests,pendingMembers,members:members.length,books:books.length,inside,ebooks:ebooks.length};
  const renderPage=()=>{
    switch(tab){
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
    {tab===null?<div className="workspace-home">
      <header className="workspace-hero"><div className="workspace-hero-copy"><span className="workspace-eyebrow">AMG LIBRARY · STAFF WORKSPACE</span><h2>Good work starts with a well-run library.</h2><p>Welcome back, {staffName}. Your workspace brings the essential library operations together in one calm, focused place.</p></div><div className="workspace-hero-meta"><span>YOUR WORKSPACE</span><strong>{formatToday()}</strong></div></header>
      <div className="workspace-metrics" aria-label="Library overview">
        <div className="workspace-metric"><strong>{members.length}</strong><span>Registered members</span></div><div className="workspace-metric"><strong>{books.length}</strong><span>Physical book titles</span></div><div className="workspace-metric"><strong>{pendingRequests}</strong><span>Requests to review</span></div><div className="workspace-metric"><strong>{availableCopies}</strong><span>Available copies</span></div>
      </div>
      <StatisticsTab active/>
      <div className="workspace-section-heading"><div><span className="eyebrow">WORKSPACE</span><h3>What would you like to manage?</h3></div><p>Choose a workspace to get started.</p></div>
      <div className="workspace-module-grid" aria-label="Librarian workspaces">{MODULES.map(item=><button key={item.id} className={"workspace-module workspace-module--"+item.tone} type="button" onClick={()=>setTab(item.id)} aria-label={"Open "+item.title}>
        <span className="workspace-module-top"><span className="workspace-module-icon" aria-hidden="true">{item.icon}</span>{item.countKey?<span className="workspace-module-count">{counts[item.countKey]}</span>:null}</span><strong>{item.title}</strong><small>{item.description}</small><span className="workspace-module-arrow" aria-hidden="true">→</span>
      </button>)}</div>
    </div>:<div className="workspace-panel">
      <div className="workspace-panel-heading"><button className="workspace-back" type="button" onClick={()=>setTab(null)}><span aria-hidden="true">←</span> Overview</button><div><h2>{MODULE_TITLES[tab]||"Workspace"}</h2><p>AMG Library staff workspace</p></div></div>
      {renderPage()}
    </div>}
    <CardModal member={cardMember} onClose={()=>setCardMember(null)}/>
  </section>;
}
