// DESIGN-009 synthetic decision checks; not production code.
function referenceSuite(){
 const results=[];function test(name,ok){if(!ok)throw Error(name);results.push(name)}
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 function tokens(m){
  // A synthetic provider contract, not a real provider's format.
  if(m.contract!=="fixture-v1")return null;
  if(!valid(m.input)||!valid(m.output)||!valid(m.cached)||!valid(m.reasoning)||m.cached>m.input||m.reasoning>m.output||!valid(m.input+m.output))return null;
  return m.input+m.output;
 }
 const m={contract:"fixture-v1",input:100,output:30,cached:50,reasoning:20};
 test("LEDGER subset metrics not double counted",tokens(m)===130);
 test("LEDGER unknown contract",tokens({...m,contract:"unknown"})===null);
 test("LEDGER missing input unknown",tokens({...m,input:null})===null);
 test("LEDGER valid zero",tokens({...m,input:0,output:0,cached:0,reasoning:0})===0);
 test("LEDGER impossible cached subset",tokens({...m,cached:101})===null);
 test("LEDGER impossible reasoning subset",tokens({...m,reasoning:31})===null);
 test("LEDGER invalid numeric",tokens({...m,output:-1})===null);
 function cost(rows,unit){
  if(!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>r.unit!==unit||!valid(r.cost)||!["MEASURED","REPORTED"].includes(r.measurement)||!["PASS","FAIL","BLOCKED","TIMEOUT","PARTIAL"].includes(r.status)))return null;
  const total=rows.reduce((n,r)=>n+r.cost,0),accepted=rows.filter(r=>r.status==="PASS").length;
  return valid(total)&&accepted?total/accepted:null;
 }
 const rows=[{id:"a",unit:"USD-micro",cost:100,measurement:"REPORTED",status:"PASS"},{id:"b",unit:"USD-micro",cost:60,measurement:"REPORTED",status:"FAIL"}];
 test("LEDGER failed attempt included",cost(rows,"USD-micro")===160);
 test("LEDGER zero accepted undefined",cost([{...rows[0],status:"FAIL"}],"USD-micro")===null);
 test("LEDGER unknown cost not zero",cost([{...rows[0],cost:null}],"USD-micro")===null);
 test("LEDGER mixed units rejected",cost([rows[0],{...rows[1],unit:"subscription-credit"}],"USD-micro")===null);
 test("LEDGER duplicate task rejected",cost([rows[0],rows[0]],"USD-micro")===null);
 test("LEDGER estimates not billed",cost([{...rows[0],measurement:"ESTIMATED"}],"USD-micro")===null);
 function benefit(x){
  if(x.securityViolation||x.mandatoryFailure||x.qualityRegression)return "DISABLE";
  if(!x.comparable||!x.current||!x.qualityEstablished||!x.metricsComplete||!x.approved)return "SHADOW";
  if(!Number.isFinite(x.lowerBenefit)||!Number.isFinite(x.minimum)||x.minimum<0)return "SHADOW";
  if(x.lowerBenefit<=x.minimum)return "BASELINE";
  return "CANDIDATE";
 }
 const b={securityViolation:false,mandatoryFailure:false,qualityRegression:false,comparable:true,current:true,qualityEstablished:true,metricsComplete:true,approved:true,lowerBenefit:0.12,minimum:0.05};
 test("AOP benefit candidate",benefit(b)==="CANDIDATE");
 for(const k of ["securityViolation","mandatoryFailure","qualityRegression"])test("AOP hard veto "+k,benefit({...b,[k]:true})==="DISABLE");
 for(const k of ["comparable","current","qualityEstablished","metricsComplete","approved"])test("AOP missing "+k,benefit({...b,[k]:false})==="SHADOW");
 test("AOP insufficient net benefit",benefit({...b,lowerBenefit:0.02})==="BASELINE");
 test("AOP negative benefit",benefit({...b,lowerBenefit:-0.1})==="BASELINE");
 test("AOP invalid estimate",benefit({...b,lowerBenefit:NaN})==="SHADOW");
 function route(x){
  if(!x.policyKnown||!x.scopeAllowed)return "DENIED";
  if(x.deterministicSufficient)return "DETERMINISTIC";
  if(!x.hostSupportsSwitch||!x.officialInterface||!x.usageObservable||!x.budgetKnown||!x.profileCurrent||!x.approved)return "RECOMMEND_ONLY";
  if(x.paidApi&&!x.paidApiApproved)return "DENIED";
  if(!x.modelAllowed||!x.disclosureAllowed)return "DENIED";
  if(x.riskHigh&&!x.strongEnough)return "RECOMMEND_ONLY";
  return "CANDIDATE";
 }
 const r={policyKnown:true,scopeAllowed:true,deterministicSufficient:false,hostSupportsSwitch:true,officialInterface:true,usageObservable:true,budgetKnown:true,profileCurrent:true,approved:true,paidApi:false,paidApiApproved:false,modelAllowed:true,disclosureAllowed:true,riskHigh:false,strongEnough:true};
 test("AMRE eligible candidate",route(r)==="CANDIDATE");
 test("AMRE deterministic first",route({...r,deterministicSufficient:true})==="DETERMINISTIC");
 for(const k of ["hostSupportsSwitch","officialInterface","usageObservable","budgetKnown","profileCurrent","approved"])test("AMRE missing "+k,route({...r,[k]:false})==="RECOMMEND_ONLY");
 test("AMRE paid API not approved",route({...r,paidApi:true})==="DENIED");
 test("AMRE paid API separately approved",route({...r,paidApi:true,paidApiApproved:true})==="CANDIDATE");
 test("AMRE disclosure denied",route({...r,disclosureAllowed:false})==="DENIED");
 test("AMRE high risk insufficient model",route({...r,riskHigh:true,strongEnough:false})==="RECOMMEND_ONLY");
 function cascade(x){
  if(x.verdict==="PASS"&&x.current&&x.independent)return "STOP_ACCEPTED";
  if(!x.current||!x.independent)return "REVALIDATE";
  if(["ENVIRONMENT","PERMISSION","TOOL_UNAVAILABLE"].includes(x.failure))return "BLOCKED";
  if(!x.budget||!x.retryRemaining||!x.authorized)return "STOP_REVIEW";
  if(x.verdict==="FAIL"&&x.failure==="MODEL"&&x.strongerAllowed)return "ESCALATION_CANDIDATE";
  return "STOP_REVIEW";
 }
 const g={verdict:"FAIL",current:true,independent:true,failure:"MODEL",budget:true,retryRemaining:true,authorized:true,strongerAllowed:true};
 test("VGMC bounded escalation candidate",cascade(g)==="ESCALATION_CANDIDATE");
 test("VGMC verified success stops",cascade({...g,verdict:"PASS"})==="STOP_ACCEPTED");
 test("VGMC stale pass revalidate",cascade({...g,verdict:"PASS",current:false})==="REVALIDATE");
 test("VGMC self report revalidate",cascade({...g,independent:false})==="REVALIDATE");
 test("VGMC environment failure not model failure",cascade({...g,failure:"ENVIRONMENT"})==="BLOCKED");
 test("VGMC permission failure blocked",cascade({...g,failure:"PERMISSION"})==="BLOCKED");
 for(const k of ["budget","retryRemaining","authorized","strongerAllowed"])test("VGMC limit "+k,cascade({...g,[k]:false})==="STOP_REVIEW");
 function workers(x){
  if(!x.capabilitiesKnown||!x.resourceEnforced||!x.isolationReady||!x.policyAllowed||!x.budgetKnown)return 0;
  const vals=[x.ready,x.cpuSlots,x.memorySlots,x.policySlots,x.budgetSlots,x.independentSlots];
  if(vals.some(n=>!valid(n)))return 0;
  const n=Math.min(...vals);
  if(!n)return 0;
  if(!x.parallelApproved||!x.benefitEstablished||x.conflictUnknown)return 1;
  return n;
 }
 const w={capabilitiesKnown:true,resourceEnforced:true,isolationReady:true,policyAllowed:true,budgetKnown:true,ready:6,cpuSlots:4,memorySlots:2,policySlots:4,budgetSlots:3,independentSlots:3,parallelApproved:true,benefitEstablished:true,conflictUnknown:false};
 test("ARG/APC tightest bound",workers(w)===2);
 test("ARG/APC no memory",workers({...w,memorySlots:0})===0);
 test("ARG/APC unknown cap",workers({...w,capabilitiesKnown:false})===0);
 test("ARG/APC enforcement absent",workers({...w,resourceEnforced:false})===0);
 test("ARG/APC no isolation",workers({...w,isolationReady:false})===0);
 test("ARG/APC no parallel approval",workers({...w,parallelApproved:false})===1);
 test("ARG/APC benefit unknown single",workers({...w,benefitEstablished:false})===1);
 test("ARG/APC semantic conflict unknown single",workers({...w,conflictUnknown:true})===1);
 test("ARG/APC no ready work",workers({...w,ready:0})===0);
 function loop(x){if(!x.current||!x.comparable||!x.fingerprintKnown)return "UNKNOWN";if(!x.budgetRemaining)return "STOP_REVIEW";if(x.sameFailures>=x.threshold&&!x.newEvidence&&!x.changedInput)return "REVIEW";return "CONTINUE"}
 const l={current:true,comparable:true,fingerprintKnown:true,budgetRemaining:true,sameFailures:3,threshold:3,newEvidence:false,changedInput:false};
 test("LOOP repeat without progress review",loop(l)==="REVIEW");
 test("LOOP changed input continue",loop({...l,changedInput:true})==="CONTINUE");
 test("LOOP new evidence continue",loop({...l,newEvidence:true})==="CONTINUE");
 test("LOOP unknown signature",loop({...l,fingerprintKnown:false})==="UNKNOWN");
 test("LOOP budget stop",loop({...l,budgetRemaining:false})==="STOP_REVIEW");
 return results;
}
const results=referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for(const name of results)console.log('PASS '+name);
