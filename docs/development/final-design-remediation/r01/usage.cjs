'use strict';
const {isDeepStrictEqual: equal} = require('node:util');
const text = x => typeof x === 'string' && x.trim().length > 0;
const amount = n => Number.isSafeInteger(n) && n >= 0;
const states = new Set(['PASS','FAIL','BLOCKED','TIMEOUT','CANCELLED','PARTIAL','NOT_RUN']);

// Collapse exact deliveries. Each correction replaces one earlier leaf in full.
function leaves(events, attempts) {
  const all = new Map(), replaced = new Set();
  for (const e of events) {
    if (!e || !text(e.id) || !attempts.has(e.attempt) || !text(e.charge) ||
        !text(e.unit) || !['API','SUBSCRIPTION'].includes(e.route) ||
        !['BILLED','MEASURED','REPORTED','ESTIMATED','UNKNOWN'].includes(e.kind) ||
        (e.kind === 'UNKNOWN' ? e.value !== null : !amount(e.value))) return null;
    if (all.has(e.id)) {
      if (!equal(all.get(e.id), e)) return null;
      continue;
    }
    if (e.supersedes !== undefined) {
      const old = all.get(e.supersedes);
      if (!old || replaced.has(old.id) ||
          ['attempt','charge','route','unit','kind'].some(k => old[k] !== e[k])) return null;
      replaced.add(old.id);
    }
    all.set(e.id, e);
  }
  const active = [...all.values()].filter(e => !replaced.has(e.id));
  if (new Set(active.map(e => e.charge)).size !== active.length) return null;
  return active;
}

// One evaluation cohort per call. Invalid structure returns null.
function aggregate({assignments, attempts, events, verdicts, experiment} = {}) {
  if (![assignments,attempts,events,verdicts].every(Array.isArray) || !assignments.length)
    return null;
  const jobs = new Map(), tries = new Map(), decisions = new Map();
  for (const a of assignments) {
    if (!a || !text(a.id) || jobs.has(a.id) || !states.has(a.status)) return null;
    jobs.set(a.id, a);
  }
  for (const t of attempts) {
    if (!t || !text(t.id) || tries.has(t.id) || !jobs.has(t.assignment) ||
        !states.has(t.status) || t.status === 'NOT_RUN') return null;
    tries.set(t.id, t);
  }
  for (const v of verdicts) {
    if (!v || !tries.has(v.attempt)) return null;
    if (decisions.has(v.attempt) && !equal(v, decisions.get(v.attempt))) return null;
    decisions.set(v.attempt, v);
  }
  // Never treat a subscription denominator as money.
  const monetary = unit => /^[A-Z]{3}-micro$/.test(unit);
  const active = leaves(events, tries);
  if (!active) return null;
  let accepted = 0, started = 0, unknown = 0;
  const groups = new Map();
  for (const a of jobs.values()) {
    const last = tries.get(a.final);
    if (a.status === 'NOT_RUN') {
      if (a.final != null || attempts.some(t => t.assignment === a.id)) return null;
      if (!text(a.zero_cost_evidence) || a.cost_conflict) unknown++;
      continue;
    }
    if (!last || last.assignment !== a.id || last.status !== a.status) return null;
    started++;
    const v = decisions.get(last.id);
    if (a.status === 'PASS' && v?.status === 'PASS' && v.independent === true &&
        v.current === true && v.mandatory === true && v.complete === true &&
        text(a.plan_digest) && a.plan_digest === v.plan_digest && text(v.evidence)) accepted++;
  }
  for (const t of attempts) {
    const rows = active.filter(e => e.attempt === t.id);
    if (!rows.length || !amount(t.expected_charges) || rows.length !== t.expected_charges ||
        rows.some(e => e.kind === 'UNKNOWN')) unknown++;
  }
  for (const e of active) {
    const key = JSON.stringify([e.route,e.unit,e.kind]);
    const group = groups.get(key) || {route:e.route,unit:e.unit,kind:e.kind,sum:0};
    group.sum = e.value === null ? null : group.sum + e.value;
    if (group.sum !== null && !amount(group.sum)) return null;
    groups.set(key, group);
  }
  const buckets = [...groups.values()];
  const g = buckets[0];
  const total = unknown || buckets.length > 1 ? null : !g ? 0 :
    g.route === 'API' && monetary(g.unit) &&
    ['BILLED','MEASURED','REPORTED'].includes(g.kind) ? g.sum : null;
  const registered = experiment?.approved === true && experiment.preregistered === true &&
    text(experiment.digest) && experiment.current === true;
  return {assigned:jobs.size, started, attempts:tries.size, accepted,
    success:accepted/jobs.size, buckets, unknown, total,
    perAccepted:total !== null && accepted ? total/accepted : null,
    scope:registered ? 'REGISTERED' : 'EXPLORATORY'};
}

// Legacy rows represent one assignment each. Never invent independent evidence.
function normalize(rows, unit) {
  if (!Array.isArray(rows) || rows.some(r => !r || (r.kind !== undefined &&
      r.measurement !== undefined && r.kind !== r.measurement))) return null;
  const data = {assignments:[],attempts:[],events:[],verdicts:[]};
  for (const r of rows) {
    const {id,status,plan_digest} = r;
    const idle = status === 'NOT_RUN';
    // Preserve contradictory NOT_RUN charges as unresolved, never as a free job.
    data.assignments.push({id,status,plan_digest,final:idle ? null : id,
      cost_conflict:idle && r.cost != null && r.cost !== 0,
      zero_cost_evidence:r.zero_cost_evidence});
    if (idle) continue;
    data.attempts.push({id,assignment:id,status,expected_charges:1});
    data.events.push({id,attempt:id,charge:id,route:r.route ?? 'API',unit:r.unit,
      value:r.cost ?? null,kind:r.cost == null ? 'UNKNOWN' : r.kind ?? r.measurement});
    data.verdicts.push({attempt:id,status,plan_digest,independent:r.independent,
      mandatory:r.mandatory,current:r.current,complete:r.complete,evidence:r.evidence});
  }
  const result = aggregate(data);
  if (!result) return null;
  if (unit !== undefined && result.buckets.some(b => b.unit !== unit)) return null;
  return result;
}

module.exports = {aggregate, normalize};
