// DESIGN-006 synthetic reference checks; not production authorization.
function referenceSuite(){
  // Synthetic policy decisions. Trusted facts are supplied by the fixture.
  const results=[];
  function test(name,condition){if(!condition)throw new Error(name);results.push(name);}
  function freshness(r,c){
    if(r.project!==c.project||!c.allowed)return "DENIED";
    if(r.lifecycle!=="ACTIVE"||c.tombstones.includes(r.id))return "EXCLUDED";
    if(r.scope==="WORKSPACE"&&r.workspace!==c.workspace)return "STALE";
    if(r.policy!==c.policy)return "STALE";
    if(r.expiry!==null&&r.expiry<=c.now)return "EXCLUDED";
    if(!r.complete||!c.complete)return "UNKNOWN";
    for(const [key,value] of Object.entries(r.inputs)){
      if(!Object.hasOwn(c.inputs,key))return "UNKNOWN";
      if(c.inputs[key]!==value)return "STALE";
    }
    return "CURRENT";
  }
  function reuse(r,c){
    const f=freshness(r,c);
    if(f!=="CURRENT")return f;
    if(r.fact!=="VERIFIED")return "ADVISORY";
    if(!r.evidence||!c.evidence.includes(r.evidence))return "UNVERIFIED";
    return "VERIFIED_VIEW";
  }
  const c={project:"p",workspace:"w",policy:"v1",now:10,allowed:true,complete:true,inputs:{code:"a",env:"e"},evidence:["e1"],tombstones:[]};
  const r={id:"m1",project:"p",workspace:"w",scope:"WORKSPACE",policy:"v1",expiry:null,lifecycle:"ACTIVE",complete:true,inputs:{code:"a",env:"e"},fact:"VERIFIED",evidence:"e1"};
  test("EBPM verified view",reuse(r,c)==="VERIFIED_VIEW");
  test("EBPM assertion advisory",reuse({...r,fact:"ASSERTED"},c)==="ADVISORY");
  test("EBPM hypothesis advisory",reuse({...r,fact:"HYPOTHESIS"},c)==="ADVISORY");
  test("EBPM missing evidence",reuse({...r,evidence:null},c)==="UNVERIFIED");
  test("EBPM evidence not validated",reuse(r,{...c,evidence:[]})==="UNVERIFIED");
  test("EBPM cross-project denied",reuse(r,{...c,project:"other"})==="DENIED");
  test("EBPM disclosure denied",reuse(r,{...c,allowed:false})==="DENIED");
  test("EBPM quarantined excluded",reuse({...r,lifecycle:"QUARANTINED"},c)==="EXCLUDED");
  test("EBPM superseded excluded",reuse({...r,lifecycle:"SUPERSEDED"},c)==="EXCLUDED");
  test("EBPM deleted tombstone excluded",reuse(r,{...c,tombstones:["m1"]})==="EXCLUDED");
  test("EBPM expired excluded",reuse({...r,expiry:10},c)==="EXCLUDED");
  test("GAMV different workspace stale",reuse(r,{...c,workspace:"w2"})==="STALE");
  test("GAMV code change stale",reuse(r,{...c,inputs:{code:"b",env:"e"}})==="STALE");
  test("GAMV environment change stale",reuse(r,{...c,inputs:{code:"a",env:"f"}})==="STALE");
  test("GAMV policy change stale",reuse(r,{...c,policy:"v2"})==="STALE");
  test("GAMV missing input unknown",reuse(r,{...c,inputs:{code:"a"}})==="UNKNOWN");
  test("GAMV incomplete manifest unknown",reuse({...r,complete:false},c)==="UNKNOWN");
  test("GAMV unrelated input may change",reuse(r,{...c,inputs:{...c.inputs,unrelated:"z"}})==="VERIFIED_VIEW");
  function experience(e,x){
    if(e.project!==x.project||!x.allowed||e.deleted)return "EXCLUDED";
    if(e.error!==x.error||e.operation!==x.operation)return "UNRELATED";
    if(e.environment!==x.environment||e.inputs!==x.inputs||!e.verified)return "ADVISORY";
    return "MATCHED_ADVISORY";
  }
  const exp={project:"p",error:"E",operation:"build",environment:"e",inputs:"a",verified:true,deleted:false};
  const query={...exp,allowed:true};
  test("FAER exact experience remains advisory",experience(exp,query)==="MATCHED_ADVISORY");
  test("FAER environment mismatch advisory",experience(exp,{...query,environment:"f"})==="ADVISORY");
  test("FAER different error unrelated",experience(exp,{...query,error:"F"})==="UNRELATED");
  test("FAER other project excluded",experience(exp,{...query,project:"other"})==="EXCLUDED");
  function importPacket(p,c){
    const fail=status=>({status,grants:[]});
    const keys=["schema_version","packet_id","project_id","workspace_id","snapshot_digest","task_id","reported_state","constraint_refs","evidence_refs","pending_steps","authorization"];
    if(!p||typeof p!=="object"||Array.isArray(p)||Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k)))return fail("INVALID");
    if(p.schema_version!=="0.1.0")return fail("UNSUPPORTED");
    if(p.authorization!=="NONE")return fail("DENIED");
    const stringKeys=["packet_id","project_id","workspace_id","snapshot_digest","task_id"];
    if(stringKeys.some(k=>typeof p[k]!=="string"||!p[k]||p[k].length>256))return fail("INVALID");
    if(!["PENDING","RUNNING","PARTIAL","BLOCKED","COMPLETED","UNKNOWN"].includes(p.reported_state))return fail("INVALID");
    if(["constraint_refs","evidence_refs","pending_steps"].some(k=>!Array.isArray(p[k])||p[k].length>100||p[k].some(v=>typeof v!=="string"||!v||v.length>256)||new Set(p[k]).size!==p[k].length))return fail("INVALID");
    if(!c.allowed||p.project_id!==c.project||p.workspace_id!==c.workspace)return fail("DENIED");
    if(c.seen.includes(p.packet_id))return fail("DUPLICATE");
    if(p.snapshot_digest!==c.snapshot)return fail("STALE");
    if(c.required.some(k=>!p.constraint_refs.includes(k)))return fail("INCOMPLETE");
    if(p.constraint_refs.some(k=>!c.constraints.includes(k)))return fail("UNRESOLVED");
    if(p.evidence_refs.some(k=>!c.evidence.includes(k)))return fail("UNVERIFIED");
    return {status:"IMPORTED_UNVERIFIED",grants:[],reported_state:p.reported_state,verdict:"NOT_RUN"};
  }
  const p={schema_version:"0.1.0",packet_id:"h1",project_id:"p",workspace_id:"w",snapshot_digest:"s1",task_id:"t1",reported_state:"COMPLETED",constraint_refs:["r1"],evidence_refs:["e1"],pending_steps:["s2"],authorization:"NONE"};
  const dest={...c,snapshot:"s1",seen:[],required:["r1"],constraints:["r1"]};
  test("PAHP valid import never grants authority",importPacket(p,dest).status==="IMPORTED_UNVERIFIED"&&importPacket(p,dest).grants.length===0);
  test("PAHP completed claim never PASS",importPacket(p,dest).verdict==="NOT_RUN");
  test("PAHP explicit authorization rejected",importPacket({...p,authorization:"APPROVED"},dest).status==="DENIED");
  test("PAHP unknown grant field rejected",importPacket({...p,grants:["write"]},dest).status==="INVALID");
  test("PAHP incompatible version rejected",importPacket({...p,schema_version:"2.0.0"},dest).status==="UNSUPPORTED");
  test("PAHP cross project denied",importPacket({...p,project_id:"other"},dest).status==="DENIED");
  test("PAHP cross workspace denied",importPacket({...p,workspace_id:"other"},dest).status==="DENIED");
  test("PAHP stale snapshot",importPacket({...p,snapshot_digest:"old"},dest).status==="STALE");
  test("PAHP replay duplicate",importPacket(p,{...dest,seen:["h1"]}).status==="DUPLICATE");
  test("PAHP missing mandatory constraint",importPacket({...p,constraint_refs:[]},dest).status==="INCOMPLETE");
  test("PAHP unresolved constraint",importPacket({...p,constraint_refs:["r1","unknown"]},dest).status==="UNRESOLVED");
  test("PAHP unknown evidence",importPacket({...p,evidence_refs:["fake"]},dest).status==="UNVERIFIED");
  test("PAHP duplicate references rejected",importPacket({...p,evidence_refs:["e1","e1"]},dest).status==="INVALID");
  test("PAHP nested instruction object rejected",importPacket({...p,pending_steps:[{execute:"anything"}]},dest).status==="INVALID");
  test("PAHP denied disclosure",importPacket(p,{...dest,allowed:false}).status==="DENIED");
  function recover(events){
    // Fixture models an already validated committed event sequence.
    const committed=events.filter(e=>e.committed);
    if(!committed.length)return {state:"UNKNOWN",replay:false};
    const last=committed[committed.length-1];
    return {state:last.state==="STARTED"?"INTERRUPTED":last.state,replay:false};
  }
  test("Recovery uncommitted changes ignored",recover([{state:"CHECKPOINT",committed:true},{state:"COMPLETED",committed:false}]).state==="CHECKPOINT");
  test("Recovery started run interrupted",recover([{state:"STARTED",committed:true}]).state==="INTERRUPTED");
  test("Recovery never auto replays",recover([{state:"STARTED",committed:true}]).replay===false);
  test("Recovery empty log unknown",recover([]).state==="UNKNOWN");
  return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
