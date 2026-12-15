import { useLibrary } from "../../store/LibraryProvider";
import { useState } from "react";

const tabClass=active=>"tab-content"+(active?" active":"");
const memberStatus=member=>{
  const status=String(member.status||member.membershipStatus||"").toLowerCase();
  if(status==="active")return "Active";
  if(status==="suspended")return "Suspended";
  if(status==="rejected"||status==="denied")return "Rejected";
  if(status==="pending")return "Pending";
  return "Unknown";
};

export function BorrowRequestsTab({active,onOpenIssueDesk}) {
  const {requests,processRequest}=useLibrary();
  const [processingId,setProcessingId]=useState(null);
  const decide=async(request,decision)=>{
    if(processingId!==null)return;
    setProcessingId(request.id);
    try{await processRequest(request.id,decision);}
    finally{setProcessingId(null);}
  };
  return <div id="borrowRequestsTab" className={tabClass(active)}>
    <div className="admin-page-intro"><div><span className="eyebrow">CIRCULATION</span><h3>Borrowing requests</h3><p className="muted">Review member requests, approve eligible loans and send approved requests to the issue desk.</p></div><span className="admin-result-count">{requests.length} requests</span></div>
    <div className="table-responsive"><table className="data-table">
      <thead><tr><th>Request #</th><th>Learner</th><th>Book</th><th>Category</th><th>Requested</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{requests.length===0?<tr><td colSpan="7">No borrowing requests are available.</td></tr>:requests.map(request=><tr key={request.id}>
        <td data-label="Request #"><strong>{request.request_number||"—"}</strong></td>
        <td data-label="Learner">{request.user_name??request.userName??"—"}</td>
        <td data-label="Book">{request.book_title??request.bookTitle??"—"}</td>
        <td data-label="Category">{request.book_category??request.bookCategory??"—"}</td>
        <td data-label="Requested">{request.created_at?new Date(request.created_at).toLocaleDateString("en-KE"):"—"}</td>
        <td data-label="Status"><span className={"circulation-status is-"+String(request.status||"pending").toLowerCase()}>{String(request.status||"pending").replace(/^./,value=>value.toUpperCase())}</span></td>
        <td data-label="Actions">{String(request.status).toLowerCase()==="pending"?<div className="circulation-request-actions"><button className="btn btn-sm btn-success" type="button" onClick={()=>void decide(request,"Approved")} disabled={processingId===request.id}>{processingId===request.id?"Updating…":"Approve"}</button><button className="btn btn-sm btn-danger" type="button" onClick={()=>void decide(request,"Declined")} disabled={processingId===request.id}>Decline</button></div>:String(request.status).toLowerCase()==="approved"?<div className="circulation-request-actions"><span>Awaiting issue</span><button className="btn btn-sm btn-primary" type="button" onClick={()=>onOpenIssueDesk?.(request)}>Open issue desk</button></div>:String(request.status).toLowerCase()==="fulfilled"?<span>Issued to member</span>:String(request.status).toLowerCase()==="declined"?<span>Request declined</span>:<span>Processed</span>}</td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}

export function PendingLearnersTab({active}) {
  const {members,reviewLearner}=useLibrary();
  const pending=members.filter(member=>String(member.status||"").toLowerCase()==="pending");
  const decide=(member,decision)=>{
    const name=member.full_name||"this member";
    const action=decision==="Approved"?"approve":"reject";
    if(!window.confirm(`Are you sure you want to ${action} ${name}'s membership?`))return;
    void reviewLearner(member.id,decision);
  };
  return <div id="pendingLearnersTab" className={tabClass(active)}>
    <div className="admin-page-intro"><div><span className="eyebrow">MEMBERSHIP</span><h3>Applications awaiting approval</h3><p className="muted">Review applications before activating library membership.</p></div><span className="admin-result-count">{pending.length} pending</span></div>
    <div className="table-responsive"><table className="data-table">
      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>School</th><th>Education level</th><th>Study level</th><th>Gender</th><th>Guardian</th><th>Guardian phone</th><th>Applied</th><th>Actions</th></tr></thead>
      <tbody>{pending.length===0?<tr><td colSpan="11">There are no pending membership applications.</td></tr>:pending.map(member=><tr key={member.id}>
        <td data-label="Name">{member.full_name||"—"}</td><td data-label="Email">{member.email||"—"}</td><td data-label="Phone">{member.phone||"—"}</td>
        <td data-label="School">{member.school||"—"}</td><td data-label="Education level">{member.edu_level||"—"}</td><td data-label="Study level">{member.study_level||"—"}</td>
        <td data-label="Gender">{member.gender||"—"}</td><td data-label="Guardian">{member.guardian_name?`${member.guardian_name}${member.guardian_relation?" · "+member.guardian_relation:""}`:"—"}</td>
        <td data-label="Guardian phone">{member.guardian_phone||"—"}</td><td data-label="Applied">{member.created_at?new Date(member.created_at).toLocaleDateString("en-KE"):"—"}</td>
        <td data-label="Actions"><button className="btn btn-sm btn-success" type="button" onClick={()=>decide(member,"Approved")}>Approve</button><button className="btn btn-sm btn-danger" type="button" onClick={()=>decide(member,"Denied")}>Reject</button></td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}

export function AllLearnersTab({active,onViewCard}) {
  const {members,changeMemberStatus,updateMemberDateOfBirth}=useLibrary();
  const [editingDob,setEditingDob]=useState("");
  const [dobValue,setDobValue]=useState("");
  const [savingDob,setSavingDob]=useState(false);
  const updateStatus=member=>{
    const action=member.status==="suspended"?"reactivate":"suspend";
    if(!window.confirm(`Are you sure you want to ${action} ${member.full_name}'s account?`))return;
    void changeMemberStatus(member);
  };
  const saveDob=async member=>{
    if(!dobValue||savingDob)return;
    setSavingDob(true);
    const ok=await updateMemberDateOfBirth(member.id,dobValue);
    setSavingDob(false);
    if(ok)setEditingDob("");
  };
  return <div id="allLearnersTab" className={tabClass(active)}>
    <div className="admin-page-intro"><div><span className="eyebrow">MEMBERSHIP DIRECTORY</span><h3>Registered members</h3><p className="muted">Manage member records, membership status and profile details.</p></div><span className="admin-result-count">{members.length} members</span></div>
    <div className="table-responsive"><table className="data-table">
      <thead><tr><th>Membership #</th><th>Name</th><th>Date of birth</th><th>Email</th><th>Phone</th><th>School</th><th>Education level</th><th>Study level</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{members.length===0?<tr><td colSpan="10">No member accounts have been registered yet.</td></tr>:members.map(member=><tr key={member.id}>
        <td data-label="Membership #">{member.membership_number||"Not issued"}</td><td data-label="Name">{member.full_name||"—"}</td>
        <td data-label="Date of birth">{editingDob===member.id?<div className="stack-list">
          <input aria-label={`Date of birth for ${member.full_name}`} type="date" value={dobValue} max={new Date().toISOString().slice(0,10)} onChange={event=>setDobValue(event.target.value)}/>
          <div className="button-row"><button className="btn btn-sm btn-success" type="button" disabled={!dobValue||savingDob} onClick={()=>void saveDob(member)}>{savingDob?"Saving…":"Save DOB"}</button><button className="btn btn-sm btn-outline" type="button" disabled={savingDob} onClick={()=>setEditingDob("")}>Cancel</button></div>
        </div>:<div className="button-row"><span>{member.date_of_birth?new Date(member.date_of_birth).toLocaleDateString("en-CA",{timeZone:"UTC"}):"Not recorded"}</span><button className="btn btn-sm btn-outline" type="button" onClick={()=>{setEditingDob(member.id);setDobValue(member.date_of_birth?String(member.date_of_birth).slice(0,10):"");}}>{member.date_of_birth?"Edit":"Add DOB"}</button></div>}</td>
        <td data-label="Email">{member.email||"—"}</td><td data-label="Phone">{member.phone||"—"}</td><td data-label="School">{member.school||"—"}</td>
        <td data-label="Education level">{member.edu_level||"—"}</td><td data-label="Study level">{member.study_level||"—"}</td><td data-label="Status">{memberStatus(member)}</td>
        <td data-label="Actions">{member.status==="active"?<button className="btn btn-sm btn-danger" type="button" onClick={()=>updateStatus(member)}>Suspend</button>:member.status==="suspended"?<button className="btn btn-sm btn-success" type="button" onClick={()=>updateStatus(member)}>Reactivate</button>:"—"}</td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}
