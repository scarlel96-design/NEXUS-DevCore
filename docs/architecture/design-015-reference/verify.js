// DESIGN-015 structural WBS validation. No product tests.
function validate(w,rs){
 const issues=[],ids=new Set(w.tasks.map(t=>t.id)),reqMap=new Map(rs.map(r=>[r.id,r])),seen=new Map();
 if(ids.size!==w.tasks.length)issues.push("duplicate task");
 for(const t of w.tasks){if(!Number.isInteger(t.phase)||t.phase<0||t.phase>7||!t.title||!t.deliverable||!t.acceptance||t.authorization!=="NONE"||t.status!=="PLANNED")issues.push("invalid task "+t.id);
 for(const d of t.dependencies){const dep=w.tasks.find(x=>x.id===d);if(!dep||dep.phase>t.phase)issues.push("dependency "+t.id+" "+d)}
 for(const id of t.requirements){if(!reqMap.has(id)||reqMap.get(id).phase!==t.phase)issues.push("requirement phase "+id);seen.set(id,(seen.get(id)||0)+1)}
 }
 for(const r of rs)if(seen.get(r.id)!==1)issues.push("coverage "+r.id);
 const pending=new Map(w.tasks.map(t=>[t.id,new Set(t.dependencies)]));let order=[];
 while(pending.size){const ready=[...pending].filter(([_,ds])=>!ds.size).map(([id])=>id).sort();if(!ready.length){issues.push("cycle or missing dependency");break}for(const id of ready){pending.delete(id);order.push(id);for(const ds of pending.values())ds.delete(id)}}
 if(w.gates.length!==8||new Set(w.gates.map(g=>g.phase)).size!==8)issues.push("gate count");
 for(const g of w.gates){if(g.id!=="G"+g.phase||g.previous!==(g.phase?"G"+(g.phase-1):null)||g.authorization!=="NONE"||g.state!=="HOLD")issues.push("gate metadata");const assigned=[...g.required,...g.optional];const phaseTasks=w.tasks.filter(t=>t.phase===g.phase);if(new Set(assigned).size!==assigned.length||assigned.length!==phaseTasks.length||phaseTasks.some(t=>!assigned.includes(t.id)))issues.push("gate partition");for(const t of phaseTasks)if(t.requirements.some(id=>reqMap.get(id)?.priority==="M")&&!g.required.includes(t.id))issues.push("mandatory gate "+t.id)}
 if(w.authorization!=="NONE")issues.push("authorization");
 return {issues,order,requirements:seen.size};
}
const fs=require('node:fs');
const w=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'work-breakdown.json'),'utf8'));
const srs=fs.readFileSync(require('node:path').join(__dirname,'../../requirements/DESIGN-002-SRS.md'),'utf8');
const reqs=srs.split('\n').map(l=>l.match(/^\| ([A-Z]{2,4}-\d{3}) \| ([0-7]) \| ([MSE]) \|/)).filter(Boolean).map(m=>({id:m[1],phase:Number(m[2]),priority:m[3]}));
const v=validate(w,reqs);if(reqs.length!==131||v.issues.length)throw Error(JSON.stringify(v.issues));
console.log(JSON.stringify({requirements:v.requirements,packages:w.tasks.length,order:v.order,gates:w.gates.length},null,2));
