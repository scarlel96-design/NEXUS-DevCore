// DESIGN-010 synthetic decision checks. Not a production adapter.
function referenceSuite(){
 const tests=[];function test(n,ok){if(!ok)throw Error(n);tests.push(n)}
 function capability(c){
  if(!c.official||!c.versionKnown||!c.evidenceCurrent)return "UNKNOWN";
  if(c.explicitUnsupported)return "UNSUPPORTED";
  if(!c.tested)return "UNKNOWN";
  if(!c.allowed||!c.prerequisites)return "RESTRICTED";
  return "SUPPORTED";
 }
 const c={official:true,versionKnown:true,evidenceCurrent:true,explicitUnsupported:false,tested:true,allowed:true,prerequisites:true};
 test("CAP tested current feature",capability(c)==="SUPPORTED");
 for(const k of ["official","versionKnown","evidenceCurrent","tested"])test("CAP missing "+k,capability({...c,[k]:false})==="UNKNOWN");
 test("CAP official unsupported",capability({...c,explicitUnsupported:true,tested:false})==="UNSUPPORTED");
 test("CAP policy restricted",capability({...c,allowed:false})==="RESTRICTED");
 test("CAP missing prerequisite",capability({...c,prerequisites:false})==="RESTRICTED");
 function negotiate(offered,supported){return supported.find(v=>offered.includes(v))||null}
 test("WIRE preferred common version",negotiate(["1.0","0.1"],["1.0","0.1"])==="1.0");
 test("WIRE older supported version",negotiate(["0.1"],["1.0","0.1"])==="0.1");
 test("WIRE no common version",negotiate(["2.0"],["1.0","0.1"])===null);
 function expose(t,s){
  return s.bound&&s.current&&t.capability==="SUPPORTED"&&t.allowed&&t.readOnly&&t.phase<=s.phase&&(!t.experimental||s.experimentalApproved);
 }
 const t={capability:"SUPPORTED",allowed:true,readOnly:true,phase:1,experimental:false},s={bound:true,current:true,phase:1,experimentalApproved:false};
 test("ACD permitted tool",expose(t,s));
 test("ACD denied tool hidden",!expose({...t,allowed:false},s));
 test("ACD unknown feature hidden",!expose({...t,capability:"UNKNOWN"},s));
 test("ACD future phase hidden",!expose({...t,phase:3},s));
 test("ACD write tool hidden",!expose({...t,readOnly:false},s));
 test("ACD experimental disabled",!expose({...t,experimental:true},s));
 test("ACD stale binding hidden",!expose(t,{...s,current:false}));
 function invoke(r,x){
  if(!x.bound||!x.allowed||!x.disclosure||!x.current||r.workspace!==x.workspace||!x.readOnly||!x.registered)return "DENIED";
  if(!x.validArgs)return "INVALID_REQUEST";
  if(r.version!==x.version)return "UNSUPPORTED";
  return "CANDIDATE";
 }
 const r={workspace:"w",version:"0.1"},x={bound:true,allowed:true,disclosure:true,current:true,workspace:"w",readOnly:true,registered:true,validArgs:true,version:"0.1"};
 test("MCP authorized query candidate",invoke(r,x)==="CANDIDATE");
 for(const k of ["bound","allowed","disclosure","current","readOnly","registered"])test("MCP missing "+k,invoke(r,{...x,[k]:false})==="DENIED");
 test("MCP cross workspace denied",invoke({...r,workspace:"other"},x)==="DENIED");
 test("MCP invalid arguments",invoke(r,{...x,validArgs:false})==="INVALID_REQUEST");
 test("MCP version mismatch",invoke({...r,version:"2"},x)==="UNSUPPORTED");
 function install(p,x){
  if(!x.approved||!x.scopeAllowed||!x.official||!x.backupReady||!x.safeWrite||!x.auditReady)return "BLOCKED";
  if(p.base!==x.current||p.planDigest!==x.approvedDigest)return "STALE";
  if(x.existing&&!x.owned)return "CONFLICT";
  if(x.owned&&x.matchesDesired)return "NO_CHANGE";
  return "STAGE_CANDIDATE";
 }
 const p={base:"b",planDigest:"p"},i={approved:true,scopeAllowed:true,official:true,backupReady:true,safeWrite:true,auditReady:true,current:"b",approvedDigest:"p",existing:false,owned:false,matchesDesired:false};
 test("RIM approved install stage only",install(p,i)==="STAGE_CANDIDATE");
 for(const k of ["approved","scopeAllowed","official","backupReady","safeWrite","auditReady"])test("RIM missing "+k,install(p,{...i,[k]:false})==="BLOCKED");
 test("RIM concurrent edit stale",install(p,{...i,current:"other"})==="STALE");
 test("RIM changed plan stale",install(p,{...i,approvedDigest:"other"})==="STALE");
 test("RIM existing user entry conflict",install(p,{...i,existing:true})==="CONFLICT");
 test("RIM idempotent own entry",install(p,{...i,existing:true,owned:true,matchesDesired:true})==="NO_CHANGE");
 function remove(entry,current){
  if(!current.approved||!current.safeWrite||!current.scopeAllowed)return "BLOCKED";
  if(!current.present)return "NO_CHANGE";
  if(!entry.owned||entry.path!==current.path||entry.key!==current.key||entry.installed!==current.value)return "CONFLICT";
  return entry.hadBefore?"RESTORE_ENTRY_CANDIDATE":"REMOVE_ENTRY_CANDIDATE";
 }
 const e={owned:true,path:"config",key:"nexus",installed:"v",hadBefore:false},z={approved:true,safeWrite:true,scopeAllowed:true,present:true,path:"config",key:"nexus",value:"v",unrelated:"user edit"};
 test("REMOVE owned unchanged only",remove(e,z)==="REMOVE_ENTRY_CANDIDATE");
 test("REMOVE unrelated edit not overwritten",remove(e,{...z,unrelated:"new"})==="REMOVE_ENTRY_CANDIDATE");
 test("REMOVE user edited own entry conflict",remove(e,{...z,value:"user"})==="CONFLICT");
 test("REMOVE no ownership conflict",remove({...e,owned:false},z)==="CONFLICT");
 test("REMOVE different key conflict",remove(e,{...z,key:"other"})==="CONFLICT");
 test("REMOVE already absent no change",remove(e,{...z,present:false})==="NO_CHANGE");
 test("REMOVE previous entry restoration candidate",remove({...e,hadBefore:true},z)==="RESTORE_ENTRY_CANDIDATE");
 test("REMOVE approval absent blocked",remove(e,{...z,approved:false})==="BLOCKED");
 function recover(j,x){
  if(!j.trusted||!x.scopeAllowed)return "BLOCKED";
  if(j.state==="VERIFIED")return "NO_CHANGE";
  if(x.current===j.before)return "ABORT_UNAPPLIED";
  if(x.current===j.after&&x.backupValid&&x.rollbackApproved)return "ROLLBACK_CANDIDATE";
  return "CONFLICT";
 }
 const j={trusted:true,state:"APPLYING",before:"old",after:"new"},y={scopeAllowed:true,current:"new",backupValid:true,rollbackApproved:true};
 test("RECOVER expected applied state",recover(j,y)==="ROLLBACK_CANDIDATE");
 test("RECOVER not applied",recover(j,{...y,current:"old"})==="ABORT_UNAPPLIED");
 test("RECOVER intervening edit preserved",recover(j,{...y,current:"user"})==="CONFLICT");
 test("RECOVER invalid backup conflict",recover(j,{...y,backupValid:false})==="CONFLICT");
 test("RECOVER verified no rollback",recover({...j,state:"VERIFIED"},y)==="NO_CHANGE");
 test("RECOVER untrusted journal blocked",recover({...j,trusted:false},y)==="BLOCKED");
 function wrap(run,view){
  if(!run.started)return {status:"NOT_STARTED",childExit:null};
  if(!["EXITED","SIGNALED","TIMEOUT","CANCELLED","UNKNOWN"].includes(run.state))return {status:"UNKNOWN",childExit:null};
  if(run.state==="EXITED"&&(!Number.isSafeInteger(run.exit)||run.exit<0))return {status:"UNKNOWN",childExit:null};
  return {status:run.state,childExit:run.state==="EXITED"?run.exit:null,viewStatus:view.ok?"READY":"UNAVAILABLE",reexecute:false};
 }
 test("CLI failed child exit retained",wrap({started:true,state:"EXITED",exit:7},{ok:true}).childExit===7);
 test("CLI failed view never reexecutes",wrap({started:true,state:"EXITED",exit:7},{ok:false}).reexecute===false);
 test("CLI failed view separate",wrap({started:true,state:"EXITED",exit:0},{ok:false}).viewStatus==="UNAVAILABLE");
 test("CLI timeout no fabricated exit",wrap({started:true,state:"TIMEOUT"},{ok:true}).childExit===null);
 test("CLI not started distinct",wrap({started:false},{ok:false}).status==="NOT_STARTED");
 return tests;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
