// DESIGN-014 synthetic metric and decision checks; not an actual benchmark.
function referenceSuite(){
 const tests=[];function test(n,ok){if(!ok)throw Error(n);tests.push(n)}
 const num=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
 const near=(a,b)=>Math.abs(a-b)<1e-9;
 const a={id:"a",status:"PASS",complete:true,evidence:"verified-fixture",plan_digest:"fixture",independent:true,current:true,mandatory:true,cost:100,unit:"USD-micro",kind:"REPORTED"},b={...a,id:"b",status:"FAIL",cost:50};
 test("AGG includes failed task cost",summarize([a,b]).perAccepted===150);
 test("AGG all assigned denominator",summarize([a,b]).success===.5);
 test("AGG zero accepted undefined",summarize([b]).perAccepted===null);
 test("AGG unknown cost not zero",summarize([a,{...b,cost:null}]).total===null);
 test("AGG estimated cost separated",summarize([a,{...b,kind:"ESTIMATED"}]).total===null);
 test("AGG mixed units rejected",summarize([a,{...b,unit:"credit"}]).total===null);
 test("AGG duplicate IDs invalid",summarize([a,a])===null);
 test("AGG self report not accepted",summarize([{...a,independent:false}]).accepted===0);
 test("AGG stale pass not accepted",summarize([{...a,current:false}]).accepted===0);
 test("AGG mandatory missing not accepted",summarize([{...a,mandatory:false}]).accepted===0);
 for(const status of ["BLOCKED","TIMEOUT","CANCELLED","PARTIAL","NOT_RUN"])test("AGG "+status+" retained",summarize([a,{...b,status}]).attempted===2&&summarize([a,{...b,status}]).accepted===1);
 function savings(base,candidate){return num(base)&&base>0&&num(candidate)?1-candidate/base:null}
 test("METRIC positive saving",near(savings(100,80),.2));
 test("METRIC negative saving",near(savings(100,120),-.2));
 test("METRIC zero denominator",savings(0,0)===null);
 test("METRIC unknown numerator",savings(100,null)===null);
 function factorial(x){
  const k=["A00","A01","A02","A03"];
  if(k.some(k=>!num(x[k])))return null;
  return {output:((x.A01-x.A00)+(x.A03-x.A02))/2,search:((x.A02-x.A00)+(x.A03-x.A01))/2,interaction:x.A03-x.A01-x.A02+x.A00,combined:x.A03-x.A00};
 }
 const f={A00:100,A01:90,A02:80,A03:60};
 test("FACTOR output main effect",factorial(f).output===-15);
 test("FACTOR search main effect",factorial(f).search===-25);
 test("FACTOR interaction",factorial(f).interaction===-10);
 test("FACTOR combined effect",factorial(f).combined===-40);
 test("FACTOR missing cell rejected",factorial({...f,A03:null})===null);
 test("FACTOR antagonism",factorial({...f,A03:85}).interaction===15);
 function paired(rows){
  if(!rows.length||new Set(rows.map(x=>x.id)).size!==rows.length||rows.some(x=>typeof x.baseline!=="boolean"||typeof x.candidate!=="boolean"))return null;
  const gain=rows.filter(x=>!x.baseline&&x.candidate).length,loss=rows.filter(x=>x.baseline&&!x.candidate).length;
  return {n:rows.length,gain,loss,difference:(gain-loss)/rows.length,discordance:(gain+loss)/rows.length};
 }
 const p=[{id:"a",baseline:true,candidate:true},{id:"b",baseline:true,candidate:false},{id:"c",baseline:false,candidate:true},{id:"d",baseline:false,candidate:true}];
 test("PAIR difference",paired(p).difference===.25);
 test("PAIR discordance",paired(p).discordance===.75);
 test("PAIR both directions",paired(p).gain===2&&paired(p).loss===1);
 test("PAIR missing pair rejected",paired([{id:"a",baseline:true}])===null);
 test("PAIR duplicate independent unit rejected",paired([p[0],p[0]])===null);
 function powerApprox(q,margin){
  if(!num(q)||q>1||!num(margin)||margin<=0||margin>=1||q===0)return null;
  return Math.ceil((1.6448536269514722+.8416212335729143)**2*q/margin**2);
 }
 test("POWER 5 pp approximate",powerApprox(.2,.05)===495);
 test("POWER 3 pp approximate",powerApprox(.2,.03)===1374);
 test("POWER 2 pp approximate",powerApprox(.2,.02)===3092);
 test("POWER invalid margin",powerApprox(.2,0)===null);
 function oracle(x){return x.correct==="PASS"&&x.nop==="FAIL"&&x.alternate==="PASS"&&x.mutant==="FAIL"&&x.protected&&x.current?"CANDIDATE":"HOLD"}
 const o={correct:"PASS",nop:"FAIL",alternate:"PASS",mutant:"FAIL",protected:true,current:true};
 test("ORACLE discrimination candidate",oracle(o)==="CANDIDATE");
 for(const k of ["correct","nop","alternate","mutant"])test("ORACLE wrong "+k,oracle({...o,[k]:"UNKNOWN"})==="HOLD");
 test("ORACLE unprotected hold",oracle({...o,protected:false})==="HOLD");
 test("ORACLE stale hold",oracle({...o,current:false})==="HOLD");
 // The gate below also handles registered cost comparisons.
 const g={securityViolation:false,falsePass:false,mandatoryOmission:false,evidenceLoss:false,licenseVerified:true,oracleValid:true,comparable:true,complete:true,preregistered:true,current:true,independent:true,qualityLower:-.01,benefitLower:.12,margin:.03,minimum:.05};
 test("GATE evidence candidate not approval",gate(g)==="ADOPTION_CANDIDATE");
 for(const k of ["securityViolation","falsePass","mandatoryOmission","evidenceLoss"])test("GATE veto "+k,gate({...g,[k]:true})==="REJECT");
 for(const k of ["licenseVerified","oracleValid","comparable","complete","preregistered","current","independent"])test("GATE missing "+k,gate({...g,[k]:false})==="HOLD");
 test("GATE noninferiority boundary",gate({...g,qualityLower:-.03})==="HOLD_QUALITY");
 test("GATE benefit boundary",gate({...g,benefitLower:.05})==="HOLD_BENEFIT");
 test("GATE unknown estimate",gate({...g,benefitLower:null})==="HOLD");
 return tests;
}
const {normalize}=require('../../development/final-design-remediation/r01/usage.cjs');
function summarize(rows){
 const result=normalize(rows);
 // Historical field name. It counted assigned rows, including NOT_RUN.
 return result && {...result,attempted:result.assigned};
}
function gate(x, ledger){
  const num=n=>typeof n==="number" && Number.isFinite(n) && n>=0;
  if(x.securityViolation||x.falsePass||x.mandatoryOmission||x.evidenceLoss)return "REJECT";
  if(x.metric==="cost" && (ledger?.scope!=="REGISTERED" ||
      !num(ledger.perAccepted) || ledger.unknown!==0))return "HOLD";
  if(!x.licenseVerified||!x.oracleValid||!x.comparable||!x.complete||!x.preregistered||!x.current||!x.independent)return "HOLD";
  if(!Number.isFinite(x.qualityLower)||!Number.isFinite(x.benefitLower)||!num(x.margin)||!num(x.minimum)||x.margin>=1||x.minimum>=1)return "HOLD";
  if(x.qualityLower<=-x.margin)return "HOLD_QUALITY";
  if(x.benefitLower<=x.minimum)return "HOLD_BENEFIT";
  return "ADOPTION_CANDIDATE";
 }
module.exports={summarize,gate};
if(require.main===module){
 const results=referenceSuite();
 console.log(`${results.length}/${results.length} PASS`);
 for(const name of results)console.log('PASS '+name);
}
