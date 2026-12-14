// DESIGN-012 synthetic decisions; not an actual UI or browser test.
function referenceSuite(){
 const results=[];function test(n,ok){if(!ok)throw Error(n);results.push(n)}
 function usage(x){
  if(x.kind==="UNKNOWN"||x.value===null)return "UNKNOWN";
  if(!["MEASURED","REPORTED","ESTIMATED"].includes(x.kind)||typeof x.value!=="number"||!Number.isFinite(x.value)||x.value<0)return "INVALID";
  return x.kind;
 }
 test("UX measured zero distinct",usage({kind:"MEASURED",value:0})==="MEASURED");
 test("UX unknown not zero",usage({kind:"UNKNOWN",value:null})==="UNKNOWN");
 test("UX missing reported value unknown",usage({kind:"REPORTED",value:null})==="UNKNOWN");
 test("UX estimate labeled",usage({kind:"ESTIMATED",value:25})==="ESTIMATED");
 test("UX invalid measurement",usage({kind:"MEASURED",value:-1})==="INVALID");
 function view(x){
  if(!x.allowed)return "DENIED";
  if(!x.current)return "STALE";
  if(!x.verified)return "UNVERIFIED";
  if(!["PASS","PARTIAL","FAIL","BLOCKED","NOT_RUN","STALE"].includes(x.verdict))return "UNKNOWN";
  if(x.verdict==="PASS"&&!x.evidenceAvailable)return "UNVERIFIED";
  return x.verdict;
 }
 const v={allowed:true,current:true,verified:true,verdict:"PASS",evidenceAvailable:true};
 test("UX verified scoped pass",view(v)==="PASS");
 test("UX self report not pass",view({...v,verified:false})==="UNVERIFIED");
 test("UX stale pass not current",view({...v,current:false})==="STALE");
 test("UX denied result hidden",view({...v,allowed:false})==="DENIED");
 test("UX missing evidence not pass",view({...v,evidenceAvailable:false})==="UNVERIFIED");
 test("UX unknown verdict",view({...v,verdict:"OK"})==="UNKNOWN");
 for(const status of ["PARTIAL","FAIL","BLOCKED","NOT_RUN","STALE"])test("UX explicit "+status,view({...v,verdict:status})===status);
 function setup(x){
  if(x.cancelled)return "NO_CHANGE";
  if(!x.scopeAllowed||!x.planPresent||!x.approved||!x.backupReady)return "BLOCKED";
  if(x.planDigest!==x.approvedDigest||x.base!==x.current)return "STALE";
  return "APPLY_CANDIDATE";
 }
 const s={cancelled:false,scopeAllowed:true,planPresent:true,approved:true,backupReady:true,planDigest:"p",approvedDigest:"p",base:"b",current:"b"};
 test("SETUP approved plan candidate",setup(s)==="APPLY_CANDIDATE");
 test("SETUP cancellation no change",setup({...s,cancelled:true})==="NO_CHANGE");
 for(const k of ["scopeAllowed","planPresent","approved","backupReady"])test("SETUP missing "+k,setup({...s,[k]:false})==="BLOCKED");
 test("SETUP stale plan",setup({...s,approvedDigest:"old"})==="STALE");
 test("SETUP concurrent change",setup({...s,current:"new"})==="STALE");
 function comparePixels(a,b){
  if(!Number.isSafeInteger(a.width)||!Number.isSafeInteger(a.height)||a.width<=0||a.height<=0||a.width!==b.width||a.height!==b.height||!Number.isSafeInteger(a.width*a.height*4)||a.rgba.length!==a.width*a.height*4||b.rgba.length!==a.rgba.length)return null;
  let changed=0;
  for(let i=0;i<a.rgba.length;i+=4){if(a.rgba.slice(i,i+4).some((x,j)=>x!==b.rgba[i+j]))changed++}
  return {changed,total:a.width*a.height,ratio:changed/(a.width*a.height)};
 }
 const im={width:2,height:2,rgba:[0,0,0,255,0,0,0,255,0,0,0,255,0,0,0,255]};
 const changed={...im,rgba:[255,0,0,255,...im.rgba.slice(4)]};
 test("PIXEL identical images",comparePixels(im,im).changed===0);
 test("PIXEL single pixel detected",comparePixels(im,changed).changed===1);
 test("PIXEL ratio denominator",comparePixels(im,changed).ratio===0.25);
 test("PIXEL dimension mismatch",comparePixels(im,{...im,width:1})===null);
 test("PIXEL truncated data",comparePixels(im,{...im,rgba:[0]})===null);
 function visual(x){
  if(!x.authorized||!x.protectedBaseline||!x.planTrusted||!x.captureAvailable)return "BLOCKED";
  if(!x.sameEnvironment||!x.currentInputs)return "STALE";
  if(!Array.isArray(x.required)||!x.required.length||new Set(x.required).size!==x.required.length)return "BLOCKED";
  if(x.required.some(k=>x.checks[k]==="FAIL"))return "FAIL";
  if(x.required.some(k=>x.checks[k]==="BLOCKED"))return "BLOCKED";
  if(x.required.some(k=>x.checks[k]==="STALE"))return "STALE";
  if(x.required.some(k=>x.checks[k]!=="PASS"))return x.required.some(k=>x.checks[k]==="PASS")?"PARTIAL":"NOT_RUN";
  return "SCOPED_PASS_CANDIDATE";
 }
 const q={authorized:true,protectedBaseline:true,planTrusted:true,captureAvailable:true,sameEnvironment:true,currentInputs:true,required:["pixels","interaction","layout","accessibility","intent"],checks:{pixels:"PASS",interaction:"PASS",layout:"PASS",accessibility:"PASS",intent:"PASS"}};
 test("VISUAL scoped candidate only",visual(q)==="SCOPED_PASS_CANDIDATE");
 test("VISUAL identical image disabled action fails",visual({...q,checks:{...q.checks,interaction:"FAIL"}})==="FAIL");
 test("VISUAL identical image accessibility fails",visual({...q,checks:{...q.checks,accessibility:"FAIL"}})==="FAIL");
 test("VISUAL overflow fails",visual({...q,checks:{...q.checks,layout:"FAIL"}})==="FAIL");
 test("VISUAL unknown intent not pass",visual({...q,checks:{...q.checks,intent:"UNKNOWN"}})==="PARTIAL");
 test("VISUAL pixel only partial",visual({...q,checks:{pixels:"PASS"}})==="PARTIAL");
 test("VISUAL empty results not run",visual({...q,checks:{}})==="NOT_RUN");
 test("VISUAL empty plan blocked",visual({...q,required:[]})==="BLOCKED");
 test("VISUAL duplicate check blocked",visual({...q,required:["pixels","pixels"]})==="BLOCKED");
 for(const k of ["authorized","protectedBaseline","planTrusted","captureAvailable"])test("VISUAL missing "+k,visual({...q,[k]:false})==="BLOCKED");
 test("VISUAL environment mismatch stale",visual({...q,sameEnvironment:false})==="STALE");
 test("VISUAL changed candidate stale",visual({...q,currentInputs:false})==="STALE");
 test("VISUAL required blocked",visual({...q,checks:{...q.checks,interaction:"BLOCKED"}})==="BLOCKED");
 test("VISUAL required stale",visual({...q,checks:{...q.checks,interaction:"STALE"}})==="STALE");
 function baseline(x){
  if(!x.authorized||!x.independentReview||!x.provenance||!x.candidateCurrent||!x.scopeAllowed||!x.backupReady)return "BLOCKED";
  if(x.expectedRevision!==x.currentRevision)return "STALE";
  return "UPDATE_CANDIDATE";
 }
 const b={authorized:true,independentReview:true,provenance:true,candidateCurrent:true,scopeAllowed:true,backupReady:true,expectedRevision:4,currentRevision:4};
 test("BASELINE reviewed update candidate",baseline(b)==="UPDATE_CANDIDATE");
 for(const k of ["authorized","independentReview","provenance","candidateCurrent","scopeAllowed","backupReady"])test("BASELINE missing "+k,baseline({...b,[k]:false})==="BLOCKED");
 test("BASELINE revision conflict",baseline({...b,currentRevision:5})==="STALE");
 function disclosure(x){
  if(!x.allowed||!x.classified||!x.redactionComplete||!x.recipientKnown)return "DENIED";
  if(x.external&&!x.externalApproved)return "DENIED";
  return "CANDIDATE";
 }
 const d={allowed:true,classified:true,redactionComplete:true,recipientKnown:true,external:false,externalApproved:false};
 test("CAPTURE authorized local candidate",disclosure(d)==="CANDIDATE");
 test("CAPTURE external not approved",disclosure({...d,external:true})==="DENIED");
 test("CAPTURE approved external candidate",disclosure({...d,external:true,externalApproved:true})==="CANDIDATE");
 for(const k of ["allowed","classified","redactionComplete","recipientKnown"])test("CAPTURE missing "+k,disclosure({...d,[k]:false})==="DENIED");
 return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
