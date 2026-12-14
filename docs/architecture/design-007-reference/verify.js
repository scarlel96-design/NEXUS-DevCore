// DESIGN-007 synthetic decision checks; not product code.
function referenceSuite(){
 const checks=[];function test(name,ok){if(!ok)throw Error(name);checks.push(name)}
 function order(tasks){
  const ids=new Set(tasks.map(t=>t.id));if(ids.size!==tasks.length)return "INVALID";
  if(tasks.some(t=>t.deps.some(d=>!ids.has(d))))return "MISSING";
  const pending=new Map(tasks.map(t=>[t.id,new Set(t.deps)])),out=[];
  while(pending.size){const ready=[...pending].filter(([k,v])=>!v.size).map(([k])=>k).sort();if(!ready.length)return "CYCLE";const next=ready[0];pending.delete(next);out.push(next);for(const v of pending.values())v.delete(next)}
  return out.join(",");
 }
 test("DTOE deterministic order",order([{id:"c",deps:["a","b"]},{id:"b",deps:[]},{id:"a",deps:[]}])==="a,b,c");
 test("DTOE cycle rejected",order([{id:"a",deps:["b"]},{id:"b",deps:["a"]}])==="CYCLE");
 test("DTOE self-cycle rejected",order([{id:"a",deps:["a"]}])==="CYCLE");
 test("DTOE missing dependency",order([{id:"a",deps:["x"]}])==="MISSING");
 test("DTOE duplicate task",order([{id:"a",deps:[]},{id:"a",deps:[]}])==="INVALID");
 const levels=["QUICK","STANDARD","STRICT","CRITICAL","RELEASE"];
 function plan(x){const n=Math.max(levels.indexOf(x.floor),levels.indexOf(x.request),x.critical?3:0,x.unknown?2:0,x.release?4:0);if(!levels.includes(x.floor)||!levels.includes(x.request))return "BLOCKED";return levels[n]}
 const q={floor:"QUICK",request:"QUICK",critical:false,unknown:false,release:false};
 test("AVE quick permitted",plan(q)==="QUICK");
 test("AVE policy floor",plan({...q,floor:"STRICT"})==="STRICT");
 test("AVE critical escalation",plan({...q,critical:true})==="CRITICAL");
 test("AVE uncertainty escalation",plan({...q,unknown:true})==="STRICT");
 test("AVE release floor",plan({...q,release:true})==="RELEASE");
 test("AVE invalid policy blocked",plan({...q,floor:"bad"})==="BLOCKED");
 function verdict(p,records){
  if(!p.trusted||!p.protected||!p.scopeAllowed||!p.required.length||new Set(p.required).size!==p.required.length)return "BLOCKED";
  if(new Set(records.map(r=>r.id)).size!==records.length)return "BLOCKED";
  let pass=0,stale=0,blocked=0,fail=0;
  for(const id of p.required){
   const r=records.find(r=>r.id===id);if(!r)continue;
   if(!r.trusted||!r.artifact||!r.complete){blocked++;continue}
   if(r.snapshot!==p.snapshot||r.policy!==p.policy||r.plan!==p.id){stale++;continue}
   if(r.state==="BLOCKED"||r.state==="TIMEOUT"||r.state==="CANCELLED"){blocked++;continue}
   if(r.state==="FAIL"){fail++;continue}
   if(r.state==="PASS"&&r.exit===0&&r.collected>=r.minimum&&r.minimum>0&&r.skippedRequired===0&&r.failed===0){pass++;continue}
   if(r.state==="PASS"){blocked++;continue}
  }
  if(fail)return "FAIL";if(blocked)return "BLOCKED";if(stale)return "STALE";
  if(pass===p.required.length)return "PASS";return pass?"PARTIAL":"NOT_RUN";
 }
 const p={id:"v1",trusted:true,protected:true,scopeAllowed:true,required:["a","b"],snapshot:"s",policy:"p"};
 const a={id:"a",trusted:true,artifact:true,complete:true,snapshot:"s",policy:"p",plan:"v1",state:"PASS",exit:0,collected:2,minimum:2,skippedRequired:0,failed:0}, b={...a,id:"b"};
 test("VER all mandatory passed",verdict(p,[a,b])==="PASS");
 test("VER no results not run",verdict(p,[])==="NOT_RUN");
 test("VER missing mandatory partial",verdict(p,[a])==="PARTIAL");
 test("VER current failure",verdict(p,[a,{...b,state:"FAIL",exit:1}])==="FAIL");
 test("VER timeout blocked",verdict(p,[a,{...b,state:"TIMEOUT"}])==="BLOCKED");
 test("VER stale input",verdict(p,[a,{...b,snapshot:"old"}])==="STALE");
 test("VER stale policy",verdict(p,[a,{...b,policy:"old"}])==="STALE");
 test("VER wrong plan",verdict(p,[a,{...b,plan:"other"}])==="STALE");
 test("VER self report blocked",verdict(p,[a,{...b,trusted:false}])==="BLOCKED");
 test("VER missing artifact blocked",verdict(p,[a,{...b,artifact:false}])==="BLOCKED");
 test("VER incomplete evidence blocked",verdict(p,[a,{...b,complete:false}])==="BLOCKED");
 test("VER zero tests blocked",verdict(p,[a,{...b,collected:0}])==="BLOCKED");
 test("VER required skipped blocked",verdict(p,[a,{...b,skippedRequired:1}])==="BLOCKED");
 test("VER contradictory failures blocked",verdict(p,[a,{...b,failed:1}])==="BLOCKED");
 test("VER nonzero exit cannot pass",verdict(p,[a,{...b,exit:1}])==="BLOCKED");
 test("VER modified verifier blocked",verdict({...p,protected:false},[a,b])==="BLOCKED");
 test("VER empty plan blocked",verdict({...p,required:[]},[])==="BLOCKED");
 test("VER duplicate evidence blocked",verdict(p,[a,a,b])==="BLOCKED");
 test("VER unauthorized scope blocked",verdict({...p,scopeAllowed:false},[a,b])==="BLOCKED");
 test("VER stale failure not current failure",verdict(p,[a,{...b,state:"FAIL",snapshot:"old"}])==="STALE");
 function cache(e,c){return e.complete&&c.complete&&e.available&&e.trusted&&e.verdict==="PASS"&&["scope","inputs","tool","env","policy","plan","oracle"].every(k=>typeof e[k]==="string"&&e[k]===c[k])?"CANDIDATE":"MISS"}
 const e={complete:true,available:true,trusted:true,verdict:"PASS",scope:"w",inputs:"i",tool:"t",env:"e",policy:"p",plan:"v",oracle:"o"};
 test("EAVC match candidate only",cache(e,e)==="CANDIDATE");
 for(const k of ["scope","inputs","tool","env","policy","plan","oracle"])test("EAVC changed "+k,cache(e,{...e,[k]:"changed"})==="MISS");
 test("EAVC unknown dependency",cache(e,{...e,complete:false})==="MISS");
 test("EAVC artifact unavailable",cache({...e,available:false},e)==="MISS");
 test("EAVC untrusted evidence",cache({...e,trusted:false},e)==="MISS");
 function next(t,x){
  if(!x.authorized||t.revision!==x.revision)return "DENIED";
  if(x.to==="READY")return t.state==="PENDING"&&x.dependenciesCurrent?"READY":"BLOCKED";
  if(x.to==="RUNNING")return ["READY","CLAIMED"].includes(t.state)&&x.dependenciesCurrent&&x.scopeAllowed?"RUNNING":"BLOCKED";
  if(x.to==="VERIFYING")return t.state==="RUNNING"&&x.scopeAllowed?"VERIFYING":"BLOCKED";
  if(x.to==="COMPLETED")return ["VERIFYING","REVIEW_REQUIRED","MERGE_READY"].includes(t.state)&&x.verdict==="PASS"&&x.current&&x.scopeAllowed&&(!x.reviewRequired||x.reviewApproved)&&(!x.mergeRequired||x.mergeConfirmed)?"COMPLETED":"BLOCKED";
  return "INVALID";
 }
 const t={state:"VERIFYING",revision:2},x={authorized:true,revision:2,to:"COMPLETED",dependenciesCurrent:true,scopeAllowed:true,verdict:"PASS",current:true,reviewRequired:false,reviewApproved:false,mergeRequired:false,mergeConfirmed:false};
 test("WRK simple task completion",next(t,x)==="COMPLETED");
 test("WRK partial not completed",next(t,{...x,verdict:"PARTIAL"})==="BLOCKED");
 test("WRK stale verdict blocked",next(t,{...x,current:false})==="BLOCKED");
 test("WRK review gate",next(t,{...x,reviewRequired:true})==="BLOCKED");
 test("WRK merge not confirmed",next(t,{...x,mergeRequired:true})==="BLOCKED");
 test("WRK stale revision denied",next(t,{...x,revision:1})==="DENIED");
 test("WRK scope violation blocked",next(t,{...x,scopeAllowed:false})==="BLOCKED");
 test("WRK unmet dependency blocked",next({...t,state:"PENDING"},{...x,to:"READY",dependenciesCurrent:false})==="BLOCKED");
 test("WRK direct running to completed blocked",next({...t,state:"RUNNING"},x)==="BLOCKED");
 function submit(lease,s){return lease.owner===s.owner&&lease.epoch===s.epoch&&lease.expires>s.now&&s.workspace===lease.workspace&&s.authorized?"CANDIDATE":"DENIED"}
 const l={owner:"a",epoch:4,expires:20,workspace:"w"},s={owner:"a",epoch:4,now:10,workspace:"w",authorized:true};
 test("Lease matching submission candidate",submit(l,s)==="CANDIDATE");
 test("Lease stale epoch denied",submit(l,{...s,epoch:3})==="DENIED");
 test("Lease expiry denied",submit(l,{...s,now:20})==="DENIED");
 test("Lease other worker denied",submit(l,{...s,owner:"b"})==="DENIED");
 test("Lease other workspace denied",submit(l,{...s,workspace:"w2"})==="DENIED");
 function integration(c){if(!c.authorized)return "DENIED";if(c.base!==c.currentBase||c.candidate!==c.testedCandidate)return "STALE";if(!c.textClean||c.combinedVerdict!=="PASS")return "BLOCKED";return "CANDIDATE"}
 const m={authorized:true,base:"b",currentBase:"b",candidate:"c",testedCandidate:"c",textClean:true,combinedVerdict:"PASS"};
 test("SCPE combined verified candidate",integration(m)==="CANDIDATE");
 test("SCPE clean text merge semantic failure",integration({...m,combinedVerdict:"FAIL"})==="BLOCKED");
 test("SCPE target changed stale",integration({...m,currentBase:"new"})==="STALE");
 test("SCPE tested tree mismatch stale",integration({...m,testedCandidate:"other"})==="STALE");
 test("SCPE no approval denied",integration({...m,authorized:false})==="DENIED");
 return checks;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
