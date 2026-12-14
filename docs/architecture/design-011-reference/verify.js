// DESIGN-011 synthetic decisions; not a plugin runtime or security boundary.
function referenceSuite(){
 const results=[];function test(n,ok){if(!ok)throw Error(n);results.push(n)}
 const cap=["source.read","artifact.read","analysis.submit","model.request","visual.capture"];
 function manifest(m){
  if(!m||typeof m!=="object"||Array.isArray(m))return false;
  const keys=["schema_version","plugin_id","version","api_versions","runtime","requested_capabilities","limits","package_digest"];
  if(Object.keys(m).length!==keys.length||keys.some(k=>!Object.hasOwn(m,k)))return false;
  if(m.schema_version!=="0.1.0"||typeof m.plugin_id!=="string"||m.plugin_id.length>128||!/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(m.plugin_id)||typeof m.version!=="string"||!/^\d+\.\d+\.\d+$/.test(m.version)||!["declarative","process","wasm"].includes(m.runtime))return false;
  if(!Array.isArray(m.api_versions)||!m.api_versions.length||m.api_versions.length>16||m.api_versions.some(v=>typeof v!=="string"||!/^\d+\.\d+$/.test(v))||new Set(m.api_versions).size!==m.api_versions.length)return false;
  if(!Array.isArray(m.requested_capabilities)||m.requested_capabilities.length>cap.length||m.requested_capabilities.some(v=>!cap.includes(v))||new Set(m.requested_capabilities).size!==m.requested_capabilities.length)return false;
  if(typeof m.package_digest!=="string"||!/^sha256:[0-9a-f]{64}$/.test(m.package_digest))return false;
  const l=m.limits,limits=["memory_bytes","timeout_ms","output_bytes"];
  return !!l&&typeof l==="object"&&!Array.isArray(l)&&Object.keys(l).length===limits.length&&limits.every(k=>Number.isSafeInteger(l[k])&&l[k]>0);
 }
 const m={schema_version:"0.1.0",plugin_id:"example.syntax",version:"0.1.0",api_versions:["0.1"],runtime:"process",requested_capabilities:["source.read","analysis.submit"],limits:{memory_bytes:67108864,timeout_ms:5000,output_bytes:1048576},package_digest:"sha256:"+"0".repeat(64)};
 test("MANIFEST valid shape",manifest(m));
 for(const [k,v] of [["schema_version","1.0.0"],["plugin_id","../escape"],["version","latest"],["runtime","native"],["api_versions",[]],["requested_capabilities",["process.execute"]],["package_digest","fake"]])test("MANIFEST invalid "+k,!manifest({...m,[k]:v}));
 test("MANIFEST duplicate capability",!manifest({...m,requested_capabilities:["source.read","source.read"]}));
 test("MANIFEST unknown field",!manifest({...m,granted_capabilities:["source.read"]}));
 test("MANIFEST invalid limit",!manifest({...m,limits:{...m.limits,memory_bytes:0}}));
 test("MANIFEST unknown limit field",!manifest({...m,limits:{...m.limits,network:true}}));
 function admit(m,x){
  if(!manifest(m))return "INVALID";
  if(!x.sourceTrusted||!x.digestVerified||!x.licenseReviewed||!x.dependenciesPinned||!x.dependencyGraphValid||!x.packageSafe||!x.approved||!x.platformSupported||!x.apiTested||!x.policyCurrent)return "BLOCKED";
  if(!x.hostApi.some(v=>m.api_versions.includes(v)))return "UNSUPPORTED";
  if(!x.runtimeAllowed||!x.isolationVerified||!x.limitsEnforced)return "BLOCKED";
  return "STAGE_CANDIDATE";
 }
 const a={sourceTrusted:true,digestVerified:true,licenseReviewed:true,dependenciesPinned:true,dependencyGraphValid:true,packageSafe:true,approved:true,platformSupported:true,apiTested:true,policyCurrent:true,hostApi:["0.1"],runtimeAllowed:true,isolationVerified:true,limitsEnforced:true};
 test("ADMIT eligible staging only",admit(m,a)==="STAGE_CANDIDATE");
 for(const k of ["sourceTrusted","digestVerified","licenseReviewed","dependenciesPinned","dependencyGraphValid","packageSafe","approved","platformSupported","apiTested","policyCurrent","runtimeAllowed","isolationVerified","limitsEnforced"])test("ADMIT missing "+k,admit(m,{...a,[k]:false})==="BLOCKED");
 test("ADMIT incompatible API",admit(m,{...a,hostApi:["2.0"]})==="UNSUPPORTED");
 function call(r,x){
  if(!x.bound||!x.active||!x.current||!x.scopeAllowed||!x.targetAllowed||!x.disclosureAllowed||!x.isolationCurrent||!x.budgetRemaining||!x.requested.includes(r.cap)||!x.granted.includes(r.cap)||!x.policyCaps.includes(r.cap)||r.plugin!==x.plugin||r.workspace!==x.workspace||r.digest!==x.digest||r.epoch!==x.epoch)return "DENIED";
  if(!x.schemaValid)return "INVALID_REQUEST";
  return "CANDIDATE";
 }
 const r={plugin:m.plugin_id,workspace:"w",digest:m.package_digest,epoch:2,cap:"source.read"},g={bound:true,active:true,current:true,scopeAllowed:true,targetAllowed:true,disclosureAllowed:true,isolationCurrent:true,budgetRemaining:true,requested:m.requested_capabilities,granted:["source.read"],policyCaps:["source.read"],plugin:r.plugin,workspace:r.workspace,digest:r.digest,epoch:2,schemaValid:true};
 test("CALL approved capability candidate",call(r,g)==="CANDIDATE");
 for(const k of ["bound","active","current","scopeAllowed","targetAllowed","disclosureAllowed","isolationCurrent","budgetRemaining"])test("CALL missing "+k,call(r,{...g,[k]:false})==="DENIED");
 test("CALL manifest request not grant",call({...r,cap:"analysis.submit"},g)==="DENIED");
 test("CALL unrequested grant denied",call({...r,cap:"artifact.read"},{...g,granted:["artifact.read"],policyCaps:["artifact.read"]})==="DENIED");
 test("CALL policy deny",call(r,{...g,policyCaps:[]})==="DENIED");
 for(const k of ["plugin","workspace","digest","epoch"])test("CALL binding mismatch "+k,call(r,{...g,[k]:"other"})==="DENIED");
 test("CALL invalid argument",call(r,{...g,schemaValid:false})==="INVALID_REQUEST");
 function deps(graph){
  const visiting=new Set(),done=new Set();
  function visit(n){if(!Object.hasOwn(graph,n)||visiting.has(n))return false;if(done.has(n))return true;visiting.add(n);for(const d of graph[n])if(!visit(d))return false;visiting.delete(n);done.add(n);return true}
  return Object.keys(graph).every(visit);
 }
 test("DEPS acyclic pinned graph",deps({a:["b"],b:[]}));
 test("DEPS missing node",!deps({a:["b"]}));
 test("DEPS cycle",!deps({a:["b"],b:["a"]}));
 test("DEPS self cycle",!deps({a:["a"]}));
 function fault(x){if(x.violation||x.invalidOutput)return "QUARANTINE";if(x.timeout||x.crash||x.resourceExceeded)return "STOP_AND_REPORT";return "RESULT_CANDIDATE"}
 const f={violation:false,invalidOutput:false,timeout:false,crash:false,resourceExceeded:false};
 test("FAULT normal result candidate",fault(f)==="RESULT_CANDIDATE");
 test("FAULT permission violation quarantine",fault({...f,violation:true})==="QUARANTINE");
 test("FAULT invalid output quarantine",fault({...f,invalidOutput:true})==="QUARANTINE");
 for(const k of ["timeout","crash","resourceExceeded"])test("FAULT stop "+k,fault({...f,[k]:true})==="STOP_AND_REPORT");
 function update(x){
  if(!x.approved||!x.identityValid||!x.packageVerified||!x.backupReady||!x.compatible||!x.policyCurrent||!x.revisionCurrent)return "BLOCKED";
  if(x.older&&!x.recoveryApproved)return "BLOCKED";
  if(x.newCaps.some(c=>!x.oldCaps.includes(c))&&!x.expansionApproved)return "REVIEW_REQUIRED";
  return "STAGE_DISABLED";
 }
 const u={approved:true,identityValid:true,packageVerified:true,backupReady:true,compatible:true,policyCurrent:true,revisionCurrent:true,older:false,recoveryApproved:false,newCaps:["source.read"],oldCaps:["source.read"],expansionApproved:false};
 test("UPDATE stage disabled",update(u)==="STAGE_DISABLED");
 for(const k of ["approved","identityValid","packageVerified","backupReady","compatible","policyCurrent","revisionCurrent"])test("UPDATE missing "+k,update({...u,[k]:false})==="BLOCKED");
 test("UPDATE downgrade blocked",update({...u,older:true})==="BLOCKED");
 test("UPDATE recovery stage only",update({...u,older:true,recoveryApproved:true})==="STAGE_DISABLED");
 test("UPDATE expanded permission review",update({...u,newCaps:["source.read","artifact.read"]})==="REVIEW_REQUIRED");
 test("UPDATE approved expansion still disabled",update({...u,newCaps:["artifact.read"],expansionApproved:true})==="STAGE_DISABLED");
 function activation(x){return x.staged&&x.packageCurrent&&x.testsPassed&&x.grantsRebound&&x.approved&&x.policyCurrent&&x.dependenciesCurrent?"ACTIVATION_CANDIDATE":"BLOCKED"}
 const v={staged:true,packageCurrent:true,testsPassed:true,grantsRebound:true,approved:true,policyCurrent:true,dependenciesCurrent:true};
 test("ACTIVATE candidate only",activation(v)==="ACTIVATION_CANDIDATE");
 for(const k of Object.keys(v))test("ACTIVATE missing "+k,activation({...v,[k]:false})==="BLOCKED");
 return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
