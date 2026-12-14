// DESIGN-016 synthetic gate checks; no production authorization.
function suite(){
 const results=[];function test(n,ok){if(!ok)throw Error(n);results.push(n)}
 function gate(x){
  if(x.veto||x.failedMandatory)return "NO_GO";
  if(!x.current||!x.independent||!x.scopeMatches||!x.prerequisitesPassed||!x.mandatoryComplete||!x.evidenceAvailable||!x.optionalDispositionRecorded)return "HOLD";
  return "PASS_CANDIDATE";
 }
 const g={veto:false,failedMandatory:false,current:true,independent:true,scopeMatches:true,prerequisitesPassed:true,mandatoryComplete:true,evidenceAvailable:true,optionalDispositionRecorded:true};
 test("GATE complete candidate",gate(g)==="PASS_CANDIDATE");
 for(const k of ["veto","failedMandatory"])test("GATE "+k,gate({...g,[k]:true})==="NO_GO");
 for(const k of ["current","independent","scopeMatches","prerequisitesPassed","mandatoryComplete","evidenceAvailable","optionalDispositionRecorded"])test("GATE missing "+k,gate({...g,[k]:false})==="HOLD");
 function approval(r,a,now){
  if(!a||!a.trusted||a.revoked||a.consumed||!Number.isSafeInteger(now)||!Number.isSafeInteger(a.notBefore)||!Number.isSafeInteger(a.expiry)||now<a.notBefore||now>=a.expiry)return false;
  return ["kind","subject","scope","target","policy","epoch"].every(k=>typeof r[k]==="string"&&r[k].length>0&&a[k]===r[k]);
 }
 const r={kind:"RELEASE",subject:"owner",scope:"cli",target:"sha256:fixture",policy:"p1",epoch:"1"},a={...r,trusted:true,revoked:false,consumed:false,notBefore:1,expiry:10};
 test("AUTH matching scoped approval",approval(r,a,5));
 for(const k of ["kind","subject","scope","target","policy","epoch"])test("AUTH binding "+k,!approval(r,{...a,[k]:"other"},5));
 test("AUTH no approval",!approval(r,null,5));
 test("AUTH expired",!approval(r,a,10));
 test("AUTH future",!approval(r,a,0));
 test("AUTH revoked",!approval(r,{...a,revoked:true},5));
 test("AUTH consumed",!approval(r,{...a,consumed:true},5));
 test("AUTH untrusted",!approval(r,{...a,trusted:false},5));
 function merge(x){if(x.failed)return "NO_GO";return x.approved&&x.baseCurrent&&x.diffCurrent&&x.scopeAllowed&&x.combinedVerified&&x.protectedOracle&&x.evidenceCurrent?"MERGE_CANDIDATE":"HOLD"}
 const m={failed:false,approved:true,baseCurrent:true,diffCurrent:true,scopeAllowed:true,combinedVerified:true,protectedOracle:true,evidenceCurrent:true};
 test("MERGE current integrated candidate",merge(m)==="MERGE_CANDIDATE");
 test("MERGE failed mandatory",merge({...m,failed:true})==="NO_GO");
 for(const k of ["approved","baseCurrent","diffCurrent","scopeAllowed","combinedVerified","protectedOracle","evidenceCurrent"])test("MERGE missing "+k,merge({...m,[k]:false})==="HOLD");
 function release(x){if(x.veto||x.mandatoryFailed)return "NO_GO";return x.allGatesVerified&&x.releaseApproval&&x.artifactBound&&x.sourceBound&&x.sbom&&x.license&&x.signature&&x.installRecovery&&x.claimsVerified&&x.independent&&x.current?"PUBLISH_CANDIDATE":"NO_GO"}
 const p={veto:false,mandatoryFailed:false,allGatesVerified:true,releaseApproval:true,artifactBound:true,sourceBound:true,sbom:true,license:true,signature:true,installRecovery:true,claimsVerified:true,independent:true,current:true};
 test("RELEASE publication candidate only",release(p)==="PUBLISH_CANDIDATE");
 for(const k of ["veto","mandatoryFailed"])test("RELEASE veto "+k,release({...p,[k]:true})==="NO_GO");
 for(const k of ["allGatesVerified","releaseApproval","artifactBound","sourceBound","sbom","license","signature","installRecovery","claimsVerified","independent","current"])test("RELEASE missing "+k,release({...p,[k]:false})==="NO_GO");
 function claim(x){if(!x.evidence||!x.current||!x.scopeMatches||!x.unitKnown||!x.limitationsShown)return "HOLD";if(x.kind==="HYPOTHESIS")return "HYPOTHESIS_ONLY";if(x.kind==="MEASURED"||x.kind==="REPORTED")return "CLAIM_CANDIDATE";return "HOLD"}
 const c={evidence:true,current:true,scopeMatches:true,unitKnown:true,limitationsShown:true,kind:"MEASURED"};
 test("CLAIM measured scoped",claim(c)==="CLAIM_CANDIDATE");
 test("CLAIM reported labeled",claim({...c,kind:"REPORTED"})==="CLAIM_CANDIDATE");
 test("CLAIM hypothesis not measurement",claim({...c,kind:"HYPOTHESIS"})==="HYPOTHESIS_ONLY");
 test("CLAIM estimated not verified performance",claim({...c,kind:"ESTIMATED"})==="HOLD");
 for(const k of ["evidence","current","scopeMatches","unitKnown","limitationsShown"])test("CLAIM missing "+k,claim({...c,[k]:false})==="HOLD");
 return results;
}
const results=suite();
console.log(`${results.length}/${results.length} PASS`);
for(const n of results)console.log('PASS '+n);
