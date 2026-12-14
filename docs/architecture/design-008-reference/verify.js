// DESIGN-008 synthetic decision checks; not a security boundary.
function referenceSuite(){
 // All inputs represent synthetic observations from trusted enforcement points.
 const results=[];function test(name,ok){if(!ok)throw Error(name);results.push(name)}
 function authorize(r,c){
  if(!c.authenticated||!c.policyKnown||!c.auditReady||!c.hostAllows||!c.osAllows||!c.policyAllows||!c.scopeAllows||c.explicitDeny)return "DENIED";
  if(r.project!==c.project||r.workspace!==c.workspace)return "DENIED";
  if(!r.requiredIsolation.every(x=>c.enforcedIsolation.includes(x)))return "BLOCKED";
  if(!c.approvalRequired)return "CANDIDATE";
  const a=c.approval;
  if(!a||!a.trusted||a.revoked||!Number.isSafeInteger(c.now)||!Number.isSafeInteger(a.start)||!Number.isSafeInteger(a.expiry)||c.now<a.start||c.now>=a.expiry||a.generation!==c.generation)return "DENIED";
  if(a.singleUse&&a.consumed)return "DENIED";
  for(const k of ["subject","project","workspace","operation","targetDigest","policyDigest"])if(typeof r[k]!=="string"||r[k]!==a[k])return "DENIED";
  return "CANDIDATE";
 }
 const r={subject:"u",project:"p",workspace:"w",operation:"process.execute",targetDigest:"cmd-a",policyDigest:"p1",requiredIsolation:["fs","network"]};
 const a={subject:r.subject,project:r.project,workspace:r.workspace,operation:r.operation,targetDigest:r.targetDigest,policyDigest:r.policyDigest,trusted:true,revoked:false,start:1,expiry:20,generation:2,singleUse:true,consumed:false};
 const c={authenticated:true,policyKnown:true,auditReady:true,hostAllows:true,osAllows:true,policyAllows:true,scopeAllows:true,explicitDeny:false,project:"p",workspace:"w",enforcedIsolation:["fs","network"],approvalRequired:true,approval:a,now:10,generation:2};
 test("CAP valid candidate",authorize(r,c)==="CANDIDATE");
 for(const key of ["authenticated","policyKnown","auditReady","hostAllows","osAllows","policyAllows","scopeAllows"])test("CAP missing "+key,authorize(r,{...c,[key]:false})==="DENIED");
 test("CAP explicit deny",authorize(r,{...c,explicitDeny:true})==="DENIED");
 test("CAP other workspace",authorize({...r,workspace:"w2"},c)==="DENIED");
 test("CAP missing enforcement dimension",authorize(r,{...c,enforcedIsolation:["fs"]})==="BLOCKED");
 test("CAP missing approval",authorize(r,{...c,approval:null})==="DENIED");
 for(const key of ["subject","project","workspace","operation","targetDigest","policyDigest"])test("CAP approval mismatch "+key,authorize(r,{...c,approval:{...a,[key]:"other"}})==="DENIED");
 test("CAP expired",authorize(r,{...c,now:20})==="DENIED");
 test("CAP not yet valid",authorize(r,{...c,now:0})==="DENIED");
 test("CAP revoked",authorize(r,{...c,approval:{...a,revoked:true}})==="DENIED");
 test("CAP consumed",authorize(r,{...c,approval:{...a,consumed:true}})==="DENIED");
 test("CAP restored generation rejected",authorize(r,{...c,generation:3})==="DENIED");
 test("CAP untrusted approval",authorize(r,{...c,approval:{...a,trusted:false}})==="DENIED");
 test("CAP preapproved read",authorize({...r,operation:"file.read",requiredIsolation:[]},{...c,approvalRequired:false,approval:null})==="CANDIDATE");
 function disclose(d,x){
  if(!x.allowed||!x.destinationKnown||!x.scopeCurrent||!x.policyCurrent||!x.classificationComplete)return "DENIED";
  if(d.sensitivity==="SECRET"||d.sensitivity==="UNKNOWN")return "DENIED";
  if(!["PUBLIC","PROJECT","CONFIDENTIAL"].includes(d.sensitivity))return "DENIED";
  if(d.sensitivity==="CONFIDENTIAL"&&(!x.explicitDisclosure||!x.protectedChannel))return "DENIED";
  if(x.external&&!x.externalApproved)return "DENIED";
  if(x.secretDetected||x.redactionFailed)return "DENIED";
  return "CANDIDATE";
 }
 const d={sensitivity:"PROJECT"},x={allowed:true,destinationKnown:true,scopeCurrent:true,policyCurrent:true,classificationComplete:true,explicitDisclosure:true,protectedChannel:true,external:true,externalApproved:true,secretDetected:false,redactionFailed:false};
 test("DATA approved project disclosure",disclose(d,x)==="CANDIDATE");
 test("DATA secret denied",disclose({sensitivity:"SECRET"},x)==="DENIED");
 test("DATA unknown denied",disclose({sensitivity:"UNKNOWN"},x)==="DENIED");
 test("DATA confidential explicit approval required",disclose({sensitivity:"CONFIDENTIAL"},{...x,explicitDisclosure:false})==="DENIED");
 test("DATA confidential protected channel required",disclose({sensitivity:"CONFIDENTIAL"},{...x,protectedChannel:false})==="DENIED");
 test("DATA external approval required",disclose(d,{...x,externalApproved:false})==="DENIED");
 test("DATA unknown recipient",disclose(d,{...x,destinationKnown:false})==="DENIED");
 test("DATA detected secret",disclose(d,{...x,secretDetected:true})==="DENIED");
 test("DATA redaction failure",disclose(d,{...x,redactionFailed:true})==="DENIED");
 test("DATA read-only host still disclosure",disclose(d,{...x,allowed:false,external:false})==="DENIED");
 test("DATA classification incomplete",disclose(d,{...x,classificationComplete:false})==="DENIED");
 test("DATA stale policy",disclose(d,{...x,policyCurrent:false})==="DENIED");
 function toolAccess(t,c){
  if(!c.bound||!c.allowed||t.workspace!==c.workspace||!c.registryTrusted||t.schemaDigest!==c.schemaDigest||t.descriptionDigest!==c.descriptionDigest||!c.inputValid||!c.readOnly)return "DENIED";
  return "CANDIDATE";
 }
 const t={workspace:"w",schemaDigest:"s",descriptionDigest:"d"},m={bound:true,allowed:true,workspace:"w",registryTrusted:true,schemaDigest:"s",descriptionDigest:"d",inputValid:true,readOnly:true};
 test("MCP registered read candidate",toolAccess(t,m)==="CANDIDATE");
 test("MCP schema drift denied",toolAccess({...t,schemaDigest:"s2"},m)==="DENIED");
 test("MCP description drift denied",toolAccess({...t,descriptionDigest:"d2"},m)==="DENIED");
 test("MCP write denied",toolAccess(t,{...m,readOnly:false})==="DENIED");
 test("MCP unbound connection denied",toolAccess(t,{...m,bound:false})==="DENIED");
 test("MCP other workspace denied",toolAccess({...t,workspace:"w2"},m)==="DENIED");
 test("MCP invalid arguments denied",toolAccess(t,{...m,inputValid:false})==="DENIED");
 function protectedEvidence(v){return v.protectedOracle&&v.independentExecution&&v.authorizedWriter&&v.artifactAvailable&&v.currentInputs&&v.currentPolicy?"CANDIDATE":"BLOCKED"}
 const v={protectedOracle:true,independentExecution:true,authorizedWriter:true,artifactAvailable:true,currentInputs:true,currentPolicy:true};
 test("EVIDENCE candidate",protectedEvidence(v)==="CANDIDATE");
 for(const key of Object.keys(v))test("EVIDENCE missing "+key,protectedEvidence({...v,[key]:false})==="BLOCKED");
 function update(u){if(!u.trustedSource||!u.signatureValid||!u.digestMatches||!u.compatible||!u.backupReady||!u.authorized||!u.freshMetadata||!u.dependenciesApproved)return "BLOCKED";if(u.older&&!u.recoveryApproved)return "BLOCKED";return "STAGE_ONLY"}
 const u={trustedSource:true,signatureValid:true,digestMatches:true,compatible:true,backupReady:true,authorized:true,freshMetadata:true,dependenciesApproved:true,older:false,recoveryApproved:false};
 test("UPDATE stage only",update(u)==="STAGE_ONLY");
 for(const key of ["trustedSource","signatureValid","digestMatches","compatible","backupReady","authorized","freshMetadata","dependenciesApproved"])test("UPDATE missing "+key,update({...u,[key]:false})==="BLOCKED");
 test("UPDATE unauthorized downgrade",update({...u,older:true})==="BLOCKED");
 test("UPDATE approved recovery stage",update({...u,older:true,recoveryApproved:true})==="STAGE_ONLY");
 return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
