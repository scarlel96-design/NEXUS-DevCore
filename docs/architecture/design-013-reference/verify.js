// DESIGN-013 synthetic reference rules. Not a resource enforcement implementation.
function referenceSuite(){
 const results=[];function test(n,ok){if(!ok)throw Error(n);results.push(n)}
 const uint=n=>Number.isSafeInteger(n)&&n>=0;
 function admit(x){
  if(!x.authorized)return "DENIED";
  if(x.cancelled)return "CANCELLED";
  if(!x.requiredEnforcementReady)return "BLOCKED";
  const keys=["limit","reserved","requested","queueLength","queueLimit","active","workerLimit","now","deadline"];
  if(keys.some(k=>!uint(x[k]))||x.reserved>x.limit||x.queueLength>x.queueLimit||x.active>x.workerLimit)return "INVALID";
  if(x.now>=x.deadline)return "TIMEOUT";
  if(x.requested>x.limit)return "RESOURCE_LIMIT";
  if(x.requested>x.limit-x.reserved||x.active>=x.workerLimit)return x.queueLength<x.queueLimit?"WAIT":"RESOURCE_LIMIT";
  return "RESERVATION_CANDIDATE";
 }
 const r={authorized:true,cancelled:false,requiredEnforcementReady:true,limit:128,reserved:64,requested:32,queueLength:0,queueLimit:4,active:1,workerLimit:2,now:1,deadline:10};
 test("ADMIT available budget",admit(r)==="RESERVATION_CANDIDATE");
 test("ADMIT exact remaining budget",admit({...r,requested:64})==="RESERVATION_CANDIDATE");
 test("ADMIT unauthorized denied",admit({...r,authorized:false})==="DENIED");
 test("ADMIT cancelled",admit({...r,cancelled:true})==="CANCELLED");
 test("ADMIT mandatory enforcement absent",admit({...r,requiredEnforcementReady:false})==="BLOCKED");
 test("ADMIT expired deadline",admit({...r,now:10})==="TIMEOUT");
 test("ADMIT oversized request",admit({...r,requested:129})==="RESOURCE_LIMIT");
 test("ADMIT temporarily reserved memory wait",admit({...r,requested:65})==="WAIT");
 test("ADMIT worker full wait",admit({...r,active:2})==="WAIT");
 test("ADMIT queue full no unbounded wait",admit({...r,active:2,queueLength:4})==="RESOURCE_LIMIT");
 test("ADMIT invalid negative",admit({...r,requested:-1})==="INVALID");
 test("ADMIT invalid existing reservations",admit({...r,reserved:129})==="INVALID");
 test("ADMIT unsafe integer",admit({...r,requested:Number.MAX_SAFE_INTEGER+1})==="INVALID");
 function evict(entries,need){
  if(!uint(need)||new Set(entries.map(e=>e.id)).size!==entries.length||entries.some(e=>!uint(e.bytes)||!uint(e.last)))return {status:"INVALID",ids:[],freed:0};
  if(!need)return {status:"ENOUGH",ids:[],freed:0};
  const candidates=entries.filter(e=>e.kind==="DERIVED"&&e.rebuildable&&e.owned&&e.eligible&&!e.pinned&&!e.active&&!e.leased).sort((a,b)=>a.last-b.last||(a.id<b.id?-1:a.id>b.id?1:0));
  let freed=0;const ids=[];
  for(const e of candidates){if(!uint(freed+e.bytes))return {status:"INVALID",ids:[],freed:0};ids.push(e.id);freed+=e.bytes;if(freed>=need)break}
  return {status:freed>=need?"ENOUGH":"INSUFFICIENT",ids,freed};
 }
 const d={id:"a",kind:"DERIVED",bytes:30,last:1,rebuildable:true,owned:true,eligible:true,pinned:false,active:false,leased:false};
 test("EVICT oldest eligible first",evict([{...d,id:"b",last:2},d],30).ids.join(",")==="a");
 test("EVICT deterministic tie",evict([{...d,id:"b"},d],30).ids.join(",")==="a");
 test("EVICT no need no deletion",evict([d],0).ids.length===0);
 for(const kind of ["STATE","EVIDENCE","APPROVAL","MEMORY","BACKUP","AUDIT"])test("EVICT protects "+kind,evict([{...d,kind}],1).ids.length===0);
 for(const k of ["pinned","active","leased"])test("EVICT protects "+k,evict([{...d,[k]:true}],1).ids.length===0);
 for(const k of ["rebuildable","owned","eligible"])test("EVICT rejects missing "+k,evict([{...d,[k]:false}],1).ids.length===0);
 test("EVICT insufficient explicit",evict([d],31).status==="INSUFFICIENT");
 test("EVICT duplicate IDs invalid",evict([d,d],1).status==="INVALID");
 test("EVICT invalid size",evict([{...d,bytes:-1}],1).status==="INVALID");
 function publish(x){
  if(!x.authorized||!x.identityCurrent||!x.policyCurrent)return "DENIED";
  if(x.cancelled)return "CANCELLED";
  if(x.snapshot!==x.currentSnapshot||x.analyzer!==x.currentAnalyzer)return "STALE";
  if(!x.complete||!x.integrity||!x.dependenciesKnown)return "INCOMPLETE";
  if(!uint(x.free)||!uint(x.reserve)||!uint(x.required)||x.free<x.reserve||x.required>x.free-x.reserve)return "RESOURCE_LIMIT";
  return "PUBLISH_CANDIDATE";
 }
 const p={authorized:true,identityCurrent:true,policyCurrent:true,cancelled:false,snapshot:"s",currentSnapshot:"s",analyzer:"a",currentAnalyzer:"a",complete:true,integrity:true,dependenciesKnown:true,free:100,reserve:20,required:80};
 test("PUBLISH complete generation candidate",publish(p)==="PUBLISH_CANDIDATE");
 test("PUBLISH cancelled",publish({...p,cancelled:true})==="CANCELLED");
 test("PUBLISH stale source",publish({...p,currentSnapshot:"s2"})==="STALE");
 test("PUBLISH stale analyzer",publish({...p,currentAnalyzer:"a2"})==="STALE");
 for(const k of ["complete","integrity","dependenciesKnown"])test("PUBLISH missing "+k,publish({...p,[k]:false})==="INCOMPLETE");
 test("PUBLISH protected disk reserve",publish({...p,required:81})==="RESOURCE_LIMIT");
 test("PUBLISH invalid disk observation",publish({...p,free:null})==="RESOURCE_LIMIT");
 test("PUBLISH stale policy denied",publish({...p,policyCurrent:false})==="DENIED");
 function collect(chunks,cap){
  if(!uint(cap)||chunks.some(n=>!uint(n)))return {status:"INVALID",kept:0,omitted:0};
  let kept=0,omitted=0;
  for(const n of chunks){const take=Math.min(n,cap-kept);kept+=take;if(!uint(omitted+n-take))return {status:"INVALID",kept:0,omitted:0};omitted+=n-take}
  return {status:omitted?"INCOMPLETE":"COMPLETE",kept,omitted};
 }
 test("STREAM exact output boundary",collect([2,3,5],10).status==="COMPLETE");
 test("STREAM limited output explicit",collect([2,3,5],4).status==="INCOMPLETE");
 test("STREAM retained byte cap",collect([2,3,5],4).kept===4);
 test("STREAM omitted byte count",collect([2,3,5],4).omitted===6);
 test("STREAM zero cap explicit",collect([1],0).status==="INCOMPLETE");
 test("STREAM invalid size",collect([-1],4).status==="INVALID");
 function quantile(values,q){
  if(!values.length||values.some(n=>typeof n!=="number"||!Number.isFinite(n)||n<0)||!Number.isFinite(q)||q<=0||q>1)return null;
  const s=values.slice().sort((a,b)=>a-b);return s[Math.ceil(q*s.length)-1];
 }
 test("METRIC p95 nearest rank",quantile(Array.from({length:20},(_,i)=>i+1),.95)===19);
 test("METRIC p99 nearest rank",quantile([1,2,3],.99)===3);
 test("METRIC empty unknown",quantile([],.95)===null);
 test("METRIC missing value not zero",quantile([1,null],.95)===null);
 test("METRIC invalid quantile",quantile([1],0)===null);
 function gate(x){
  if(x.securityViolation||x.mandatoryOmission||x.evidenceLost)return "REJECT";
  if(!x.comparable||!x.complete||!x.qualityEstablished||!x.resourceMeasured||!Number.isFinite(x.p95)||!Number.isFinite(x.target)||x.p95<0||x.target<0)return "HOLD";
  return x.p95<=x.target?"CANDIDATE":"OPTIMIZE_OR_REVIEW";
 }
 const g={securityViolation:false,mandatoryOmission:false,evidenceLost:false,comparable:true,complete:true,qualityEstablished:true,resourceMeasured:true,p95:90,target:100};
 test("GATE measured candidate only",gate(g)==="CANDIDATE");
 for(const k of ["securityViolation","mandatoryOmission","evidenceLost"])test("GATE hard veto "+k,gate({...g,[k]:true})==="REJECT");
 for(const k of ["comparable","complete","qualityEstablished","resourceMeasured"])test("GATE missing "+k,gate({...g,[k]:false})==="HOLD");
 test("GATE slow candidate review",gate({...g,p95:101})==="OPTIMIZE_OR_REVIEW");
 test("GATE missing metric hold",gate({...g,p95:null})==="HOLD");
 return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
