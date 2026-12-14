// DESIGN-005 synthetic reference tests. Run: node verify.js
function referenceSuite(){
  // Synthetic decision rules, not a product implementation.
  function select(items,budget,overhead){
    const bad=()=>({status:"INVALID_REQUEST",ids:[]});
    if(!Number.isSafeInteger(budget)||budget<0||!Number.isSafeInteger(overhead)||overhead<0)return bad();
    const seen=new Set();
    for(const x of items){
      if(typeof x.id!=="string"||seen.has(x.id)||!Number.isSafeInteger(x.cost)||x.cost<0||!Number.isSafeInteger(x.rank)||x.rank<0)return bad();
      seen.add(x.id);
    }
    const required=items.filter(x=>x.required);
    if(required.some(x=>!x.allowed))return {status:"DENIED",ids:[]};
    if(required.some(x=>!x.current))return {status:"STALE",ids:[]};
    if(required.some(x=>!x.known))return {status:"INCOMPLETE",ids:[]};
    let used=overhead;
    for(const x of required){
      if(x.cost>budget-used)return {status:"INCOMPLETE",ids:[]};
      used+=x.cost;
    }
    if(used>budget)return {status:"INCOMPLETE",ids:[]};
    const ids=required.map(x=>x.id);
    const optional=items.filter(x=>!x.required&&x.allowed&&x.current&&x.known).sort((a,b)=>b.rank-a.rank||(a.id<b.id?-1:a.id>b.id?1:0));
    for(const x of optional)if(x.cost<=budget-used){ids.push(x.id);used+=x.cost;}
    return {status:"OK",ids,used,omitted:items.length-ids.length};
  }
  function outputView(records,run,capability,rawAvailable){
    // Input is already authorized, redacted and classified by a trusted adapter.
    if(!capability||!rawAvailable||records.some(r=>r.kind==="UNKNOWN"))return {mode:"POLICY_RAW",records:records.slice(),omissions:[],run};
    const keep=[],omissions=[];
    let previous=null;
    for(let i=0;i<records.length;i++){
      const r=records[i];
      if(r.kind==="ROUTINE"&&r.safeRepeat===true&&previous&&previous.kind==="ROUTINE"&&previous.safeRepeat===true&&r.text===previous.text&&r.stream===previous.stream){
        const last=omissions[omissions.length-1];
        if(last&&last.end===i)last.end=i+1;else omissions.push({start:i,end:i+1});
      }else keep.push({index:i,...r});
      previous=r;
    }
    return {mode:"SELECTIVE",records:keep,omissions,run};
  }
  function delta(before,after,reverse,complete,environmentSame){
    if(!complete||!environmentSame)return {mode:"FULL",affected:[]};
    const all=new Set([...Object.keys(before),...Object.keys(after)]);
    const changed=[...all].filter(k=>!Object.hasOwn(before,k)||!Object.hasOwn(after,k)||before[k]!==after[k]).sort();
    const affected=new Set(changed),queue=[...changed];
    for(let i=0;i<queue.length;i++){
      for(const dependent of (reverse[queue[i]]||[])){
        if(!affected.has(dependent)){affected.add(dependent);queue.push(dependent);}
      }
    }
    return {mode:"DELTA",changed,affected:[...affected].sort()};
  }
  const results=[];
  function test(name,condition){if(!condition)throw new Error(name);results.push(name);}
  const item=(id,cost,rank,required=false,extras={})=>({id,cost,rank,required,allowed:true,current:true,known:true,...extras});
  const req=item("r",4,0,true),a=item("a",3,8),b=item("b",2,5);
  test("BACS required first",select([a,req,b],8,1).ids.join(",")==="r,a");
  test("BACS exact budget",select([req,a],8,1).used===8);
  test("BACS mandatory overflow",select([req],4,1).status==="INCOMPLETE");
  test("BACS mandatory stale",select([{...req,current:false}],20,0).status==="STALE");
  test("BACS mandatory denied",select([{...req,allowed:false}],20,0).status==="DENIED");
  test("BACS mandatory unknown cost",select([{...req,known:false}],20,0).status==="INCOMPLETE");
  test("BACS optional denied excluded",select([req,{...a,allowed:false}],20,0).ids.join(",")==="r");
  test("BACS optional stale excluded",select([req,{...a,current:false}],20,0).ids.join(",")==="r");
  test("BACS optional unknown excluded",select([req,{...a,known:false}],20,0).ids.join(",")==="r");
  test("BACS deterministic tie",select([item("z",1,3),item("a",1,3)],1,0).ids[0]==="a");
  test("BACS duplicate IDs rejected",select([a,a],20,0).status==="INVALID_REQUEST");
  test("BACS negative budget rejected",select([a],-1,0).status==="INVALID_REQUEST");
  test("BACS framing overflow",select([],1,2).status==="INCOMPLETE");
  const routine={kind:"ROUTINE",safeRepeat:true,text:"progress",stream:"stdout"};
  const error={kind:"ERROR",text:"test failed",stream:"stderr"};
  const warning={kind:"WARNING",text:"warning",stream:"stderr"};
  const run={state:"EXITED",exitCode:1};
  let v=outputView([routine,routine,error,error,warning],run,true,true);
  test("NALC redundant routine only",v.records.length===4&&v.omissions.length===1&&v.omissions[0].start===1&&v.omissions[0].end===2);
  test("NALC repeated errors kept",v.records.filter(x=>x.kind==="ERROR").length===2);
  test("NALC exit failure preserved",v.run===run&&v.run.exitCode===1);
  test("NALC unsupported format fallback",outputView([routine,routine],run,false,true).mode==="POLICY_RAW");
  test("NALC no raw reference fallback",outputView([routine,routine],run,true,false).omissions.length===0);
  test("NALC unknown classification fallback",outputView([routine,routine,{kind:"UNKNOWN"}],run,true,true).mode==="POLICY_RAW");
  test("NALC stream boundary retained",outputView([routine,{...routine,stream:"stderr"}],run,true,true).omissions.length===0);
  test("NALC unapproved repeat retained",outputView([routine,{...routine,safeRepeat:false}],run,true,true).omissions.length===0);
  test("NALC no noncontiguous dedup",outputView([routine,error,routine],run,true,true).omissions.length===0);
  test("NALC empty failure remains failure",outputView([],run,true,true).run.exitCode===1);
  const reverse={a:["b"],b:["c"],c:["a"]};
  test("Delta transitive closure cycle",delta({a:"1",b:"1",c:"1"},{a:"2",b:"1",c:"1"},reverse,true,true).affected.join(",")==="a,b,c");
  test("Delta add and delete",delta({old:"1"},{new:"1"}, {},true,true).changed.join(",")==="new,old");
  test("Delta unchanged",delta({a:"1"},{a:"1"},reverse,true,true).affected.length===0);
  test("Delta unknown dependencies",delta({a:"1"},{a:"2"},reverse,false,true).mode==="FULL");
  test("Delta environment change",delta({a:"1"},{a:"1"},reverse,true,false).mode==="FULL");
  test("Delta old dependency invalidation on delete",delta({a:"1",b:"1"},{b:"1"},{a:["b"]},true,true).affected.join(",")==="a,b");
  return results;
}
const results = referenceSuite();
console.log(`${results.length}/${results.length} PASS`);
for (const name of results) console.log('PASS '+name);
