'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {aggregate,normalize} = require('./usage.cjs');
const {digest,verdict} = require('./verification.cjs');
const {cost} = require('../../../architecture/design-009-reference/verify.js');
const {summarize,gate} = require('../../../architecture/design-014-reference/verify.js');

const counts = {};
function check(group, name, got, expected) {
  assert.deepStrictEqual(got, expected, name);
  counts[group] = (counts[group] || 0) + 1;
  console.log(group, 'PASS', name, JSON.stringify(got));
}

const rule = {minimum:2,config_digest:'cfg',case_ids:['one','two']};
const context = {plan_id:'quality',plan_revision:'2',protected_oracle_digest:'oracle',
  input_snapshot_digest:'tree',tool_identity:'tool',environment_digest:'env',policy_revision:'p'};
const plan = {...context,protected:true,trusted:true,scopeAllowed:true,
  requirement_ids:['VER-004','VER-005'],required_check_ids:['a','b'],
  expected_result_contract:{a:rule,b:rule,extra:rule}};
const pin = digest(plan);
plan.plan_digest = pin;
function record(id) {
  return {...context,plan_digest:pin,check_id:id,evidence_id:'e-'+id,artifact_digest:'hash-'+id,
    trusted:true,independent:true,artifact:true,complete:true,executed:true,current:true,
    state:'PASS',exit:0,collected:2,case_ids:['one','two'],config_digest:'cfg',failed:0,skippedRequired:0};
}
const a = record('a'), b = record('b'), extra = record('extra');
const verify = (name, rows, expected, p=plan, anchor=pin) =>
  check(expected === 'PASS' ? 'VER_OK' : 'VER_NEG',name,verdict(p,rows,anchor),expected);
verify('ordered independently',[b,a],'PASS');
verify('optional plus required',[a,b,extra],'PASS');
verify('equal size replacement',[a,extra],'PARTIAL');
verify('missing',[a],'PARTIAL');
verify('duplicate',[a,b,b],'BLOCKED');
verify('zero',[],'NOT_RUN');
verify('old full pass',[a,b].map(r=>({...r,plan_revision:'1',plan_digest:'old'})),'STALE');
for (const k of [...Object.keys(context),'plan_digest','config_digest'])
  verify(k,[a,{...b,[k]:'changed'}],'STALE');
for (const [k,v] of Object.entries({minimum:1,executed:false,skippedRequired:1,
    evidence_id:'',independent:false,artifact_digest:'',complete:false,case_ids:['one','other']}))
  verify(k,[a,{...b,[k]:v}],'BLOCKED');
verify('copied evidence',[a,{...b,evidence_id:a.evidence_id}],'BLOCKED');
verify('self PASS',[{check_id:'a',state:'PASS'},b],'BLOCKED');
verify('true failure plus optional',[a,extra,{...b,state:'FAIL',exit:1}],'FAIL');
verify('forged minimum and reduced cases',[a,{...b,minimum:1,collected:1,case_ids:['one']}],'BLOCKED');
const weaker = {...plan,required_check_ids:['a']};
weaker.plan_digest = digest(weaker);
verify('self resealed plan',[{...a,plan_digest:weaker.plan_digest}],'BLOCKED',weaker);
verify('no pin',[a,b],'BLOCKED',plan,null);
verify('stale evidence',[a,{...b,current:false}],'STALE');

const proof = {complete:true,plan_digest:pin,evidence:'independent-fixture'};
const legacy = {id:'a',cost:100,unit:'USD-micro',measurement:'REPORTED',kind:'REPORTED',
  status:'PASS',independent:true,current:true,mandatory:true};
const inputs = [[legacy],[{...legacy,current:false}],[legacy,{...legacy,id:'b',status:'CANCELLED',cost:50}]];
const original = fs.readFileSync('docs/development/final-design-audit/r01/crosscheck.log','utf8')
  .split(/\r?\n/).filter(l=>l.startsWith('OBS '));
assert.equal(original.length,3);
for (const [i,rows] of inputs.entries()) {
  const input = JSON.stringify(rows.map(r=>[r.status,r.current,r.cost]));
  assert.ok(original[i].startsWith('OBS '+input+' '));
  // Preserve every observation field. Supply new proof fields independently.
  const enriched = rows.map(r=>({...r,...proof}));
  const want = [100,null,150][i];
  check('CROSS',input,[cost(enriched,legacy.unit),summarize(enriched).perAccepted],[want,want]);
}
const base = {
  assignments:[{id:'job',status:'PASS',final:'t',plan_digest:pin}],
  attempts:[{id:'t',assignment:'job',status:'PASS',expected_charges:1}],
  events:[{id:'u',charge:'invoice/1',attempt:'t',unit:'USD-micro',route:'API',kind:'REPORTED',value:100}],
  verdicts:[{attempt:'t',status:verdict(plan,[a,b],pin),independent:true,current:true,mandatory:true,...proof}],
  experiment:{approved:true,preregistered:true,current:true,digest:'registered'}
};
function usage(name, change, prop, expected, group='COST_NEG') {
  const d = structuredClone(base);
  change(d);
  const result = aggregate(d);
  check(group,name,prop ? result[prop] : result,expected);
}
const ok = (...args)=>usage(...args,'COST_OK');
ok('current PASS',()=>{},'perAccepted',100);
ok('approved registered cohort',()=>{},'scope','REGISTERED');
check('COST_NEG','unverified bare row',normalize([legacy]).accepted,0);
for (const k of ['current','independent','mandatory','complete'])
  usage('verdict '+k,d=>d.verdicts[0][k]=false,'accepted',0);
usage('zero accepted',d=>d.verdicts[0].status='FAIL','perAccepted',null);
usage('stale plan',d=>d.verdicts[0].plan_digest='old','accepted',0);
usage('old attempt not final',d=>{
  d.attempts.push({...d.attempts[0],id:'last',status:'FAIL'});
  Object.assign(d.assignments[0],{final:'last',status:'FAIL'});
},'accepted',0);
function retry(d,status) {
  d.attempts.unshift({...d.attempts[0],id:'first',status});
  d.events.push({...d.events[0],attempt:'first',id:'prev',charge:'invoice/0',value:60});
}
for (const state of ['FAIL','CANCELLED','TIMEOUT','PASS'])
  ok('retry after '+state,d=>{
    retry(d,state);
    if (state==='PASS') d.verdicts.push({...d.verdicts[0],attempt:'first'});
  },'perAccepted',160);
ok('repeated verdict',d=>d.verdicts.push({...d.verdicts[0]}),'accepted',1);
usage('contradictory verdict',d=>d.verdicts.push({...d.verdicts[0],status:'FAIL'}),null,null);
const idle = {id:'idle',status:'NOT_RUN'};
ok('proved no cost',d=>d.assignments.push({...idle,zero_cost_evidence:'no dispatch'}),'total',100);
ok('assigned denominator',d=>d.assignments.push(idle),'success',0.5);
usage('idle unknown',d=>d.assignments.push(idle),'total',null);
usage('missing event',d=>d.events=[],'total',null);
usage('partial coverage',d=>d.attempts[0].expected_charges=2,'total',null);
usage('unknown cost',d=>Object.assign(d.events[0],{kind:'UNKNOWN',value:null}),'total',null);
usage('estimate',d=>d.events[0].kind='ESTIMATED','total',null);
usage('subscription',d=>d.events[0].route='SUBSCRIPTION','total',null);
for (const [key,value] of [['unit','EUR-micro'],['route','SUBSCRIPTION'],['kind','BILLED']])
  usage('mixed '+key,d=>{retry(d,'FAIL');d.events[1][key]=value},'total',null);
ok('duplicate delivery',d=>d.events.push({...d.events[0]}),'total',100);
usage('conflicting duplicate',d=>d.events.push({...d.events[0],value:1}),null,null);
usage('same charge new id',d=>d.events.push({...d.events[0],id:'other'}),null,null);
function correct(d) { d.events.push({...d.events[0],id:'fix',supersedes:'u',value:80}); }
ok('correction',correct,'perAccepted',80);
usage('fork',d=>{correct(d);d.events.push({...d.events[1],id:'fork'})},null,null);
usage('orphan correction',d=>d.events[0].supersedes='missing',null,null);
usage('orphan attempt',d=>d.attempts[0].assignment='other',null,null);
usage('no plan',d=>delete d.experiment,'scope','EXPLORATORY');
usage('not approved',d=>d.experiment.approved=false,'scope','EXPLORATORY');
usage('unregistered',d=>d.experiment.preregistered=false,'scope','EXPLORATORY');
usage('overflow',d=>{retry(d,'FAIL');d.events[0].value=Number.MAX_SAFE_INTEGER},null,null);
const quality = {metric:'cost',securityViolation:false,falsePass:false,mandatoryOmission:false,
  evidenceLoss:false,licenseVerified:true,oracleValid:true,comparable:true,complete:true,
  preregistered:true,current:true,independent:true,qualityLower:0,benefitLower:.2,margin:.03,minimum:.05};
check('COST_NEG','gate rejects exploratory',gate(quality,aggregate({...base,experiment:null})),'HOLD');
check('COST_NEG','gate rejects gaps',gate(quality,aggregate({...base,events:[]})),'HOLD');
check('COST_OK','candidate only',gate(quality,aggregate(base)),'ADOPTION_CANDIDATE');
console.log('COUNTS',JSON.stringify(counts));
