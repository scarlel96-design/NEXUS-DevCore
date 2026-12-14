// Audit helper. Run only on the reviewed reference sources.
const fs = require('node:fs'), vm = require('node:vm');
const git = (...args) => require('node:child_process').execFileSync('git',args,{encoding:'utf8'}).trim();
const base='8a95f6e2d78fb1ff7d77e865f168fdbc018265e7';
const read = p => fs.readFileSync('docs/'+p,'utf8').replaceAll('\r','');
const ref = (n,file='verify.js') => read('architecture/design-0'+String(n).padStart(2,'0')+'-reference/'+file);
const w=JSON.parse(ref(15,'work-breakdown.json')), ts=w.tasks, gs=w.gates;
const rows=p=>read(p).split('\n').filter(x=>/^\| [A-Z]+-\d{3} \|/.test(x)).map(x=>x.split('|').slice(1,-1).map(y=>y.trim()));
const rs=rows('requirements/DESIGN-002-SRS.md').map(([id,p,priority])=>({id,phase:+p,priority}));
const tr=rows('architecture/DESIGN-003-TRACEABILITY.md');
const source=ref(15);
if (!source.includes('const fs=require')) throw Error('Changed reference');
const validate=vm.runInNewContext(source.slice(0,source.indexOf('const fs=require'))+'\nvalidate');
const v=validate(w,rs), mapped=ts.flatMap(t=>t.requirements), order=v.order;
let n=0;
function check(name,ok){
 if(!ok)throw Error(name);
 console.log(++n,'PASS',name);
}
const unique=a=>new Set(a).size===a.length;
const dag=order.length===ts.length&&unique(order)&&ts.every(t=>order.includes(t.id)&&t.dependencies.every(d=>order.includes(d)&&order.indexOf(d)<order.indexOf(t.id)));
const planned=ts.every(t=>t.status==='PLANNED'&&t.authorization==='NONE');
const held=gs.every(g=>g.state==='HOLD'&&g.authorization==='NONE');
const covered=unique(mapped)&&mapped.length===rs.length&&rs.every(r=>ts.some(t=>t.phase===r.phase&&t.requirements.includes(r.id)));
console.log('D015 reconstructed',v.issues);
check('parsed',rs.length===131&&v.issues.length===0);
check('unique',unique(rs.map(r=>r.id)));
check('assignment',covered);
check('order',dag);
check('partitions',gs.length===8&&gs.every(g=>[...g.required,...g.optional].sort().join()===ts.filter(t=>t.phase===g.phase).map(t=>t.id).sort().join()));
check('mandatory',rs.filter(r=>r.priority==='M').every(r=>gs[r.phase].required.some(id=>ts.find(t=>t.id===id).requirements.includes(r.id))));
check('planned',planned);
check('held',held);
function negative(label,mutate,pattern){
 const copy=structuredClone(w);
 mutate(copy.tasks,copy.gates);
 check(label,validate(copy,rs).issues.some(i=>i.includes(pattern)));
}
negative('missing',t=>t[0].requirements.pop(),'coverage');
negative('duplicate',t=>t[1].requirements.push('SYS-001'),'coverage');
negative('phase',t=>t[9].requirements.push(t[0].requirements.pop()),'requirement phase');
negative('unknown edge',t=>t[0].dependencies.push('missing'),'dependency P0');
negative('cycle',t=>t[0].dependencies.push(t[1].id),'cycle');
negative('future',t=>t[0].dependencies.push(t[9].id),'dependency P0');
negative('mandatory moved',(t,g)=>g[0].optional.push(g[0].required.shift()),'mandatory gate');
negative('task permission',t=>t[0].authorization='YES','invalid task');
negative('gate permission',(t,g)=>g[0].authorization='YES','gate metadata');
negative('double membership',(t,g)=>g[0].optional.push(g[0].required[0]),'gate partition');
console.log('D016 reconstructed');
check('SRS unique',rs.length===131&&unique(rs.map(r=>r.id)));
check('trace',tr.length===131&&rs.every(r=>tr.some(([id,p,m,,,,at])=>r.id===id&&+p===r.phase&&m===r.priority&&at==='AT-'+id)));
check('tasks',ts.length===42&&unique(ts.map(t=>t.id)));
check('WBS coverage',covered);
check('edges',ts.flatMap(t=>t.dependencies).length===59&&ts.every(t=>unique(t.dependencies)));
check('DAG',dag);
check('gates',held);
check('tasks planned',planned);
const prior=git('rev-parse',base+'^');
const docs=git('ls-tree','-r','--name-only',prior,'docs').split('\n').filter(x=>/\/DESIGN-\d{3}-/.test(x)&&!x.includes('TRACEABILITY'));
check('15 prior designs '+prior,new Set(docs.map(p=>p.match(/DESIGN-\d+/)[0])).size===15);
const opt=gs.flatMap(g=>g.optional);
const conflicts=ts.filter(t=>!opt.includes(t.id)).flatMap(t=>t.dependencies.filter(d=>opt.includes(d)).map(d=>d+'>'+t.id));
check('optional predecessor '+conflicts,conflicts.join()==='P6-04>P7-01');
console.log('reconstructed',n,'grade counts',...['M','S','E'].map(k=>rs.filter(r=>r.priority===k).length));
// Extract two pure calculation functions. Do not write to source files.
function metric(i,name){
 const code=ref(i), start=code.indexOf('function '+name+'(');
 if(start<0)throw Error(name);
 return vm.runInNewContext('const valid=uint,num=finite;('+code.slice(start,code.indexOf('\n }',start)+3)+')',
 {uint:x=>Number.isSafeInteger(x)&&x>=0,finite:x=>Number.isFinite(x)&&x>=0});
}
const cost=metric(9,'cost'), summary=metric(14,'summarize');
const a={id:'a',cost:100,unit:'USD-micro',measurement:'REPORTED',kind:'REPORTED',status:'PASS',independent:true,current:true,mandatory:true};
for (const rows of [[a],[{...a,current:false}],[a,{...a,id:'b',status:'CANCELLED',cost:50}]]){
 console.log('OBS',JSON.stringify(rows.map(r=>[r.status,r.current,r.cost])),cost(rows,a.unit),summary(rows).perAccepted);
}
