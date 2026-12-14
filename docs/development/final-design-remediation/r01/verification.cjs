'use strict';
const {createHash} = require('node:crypto');
const {isDeepStrictEqual: equal} = require('node:util');
const text = x => typeof x === 'string' && x.trim().length > 0;
const ids = a => Array.isArray(a) && a.length > 0 && a.every(text) && new Set(a).size === a.length;
const bindings = ['plan_id','plan_revision','plan_digest','protected_oracle_digest',
  'input_snapshot_digest','tool_identity','environment_digest','policy_revision'];

// Reference serialization only. Plans contain JSON data with integer counts.
function digest({plan_digest, ...plan}) {
  const canonical = JSON.stringify(plan, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  return createHash('sha256').update(canonical).digest('hex');
}

// pin and evidence must come from the independent evaluator.
function verdict(plan, records, pin) {
  if (!plan || !Array.isArray(records) || !text(pin) || pin !== plan.plan_digest ||
      digest(plan) !== pin || !bindings.every(k => text(plan[k])) ||
      !ids(plan.requirement_ids) || !ids(plan.required_check_ids) ||
      plan.trusted !== true || plan.protected !== true || plan.scopeAllowed !== true)
    return 'BLOCKED';
  const rules = plan.expected_result_contract;
  const required = new Set(plan.required_check_ids);
  if (!rules || ![...required].every(id => Object.hasOwn(rules, id))) return 'BLOCKED';
  for (const rule of Object.values(rules)) {
    if (!rule || !text(rule.config_digest) || !ids(rule.case_ids) ||
        !Number.isSafeInteger(rule.minimum) || rule.minimum < 1 ||
        rule.case_ids.length < rule.minimum) return 'BLOCKED';
  }
  const seen = new Set(), evidence = new Set();
  let passed = 0, blocked = false, stale = false, failed = false;
  for (const r of records) {
    if (!r || !text(r.check_id) || seen.has(r.check_id) ||
        !Object.hasOwn(rules, r.check_id)) return 'BLOCKED';
    seen.add(r.check_id);
    const rule = rules[r.check_id];
    if (r.trusted !== true || r.independent !== true || r.artifact !== true ||
        r.complete !== true || !text(r.evidence_id) || evidence.has(r.evidence_id) ||
        !text(r.artifact_digest) || r.executed !== true) return 'BLOCKED';
    evidence.add(r.evidence_id);
    if (bindings.some(k => r[k] !== plan[k]) || r.config_digest !== rule.config_digest ||
        r.current !== true) {
      stale = true;
      continue;
    }
    if (r.state === 'FAIL') {
      failed = true;
      continue;
    }
    if (r.state !== 'PASS' || r.exit !== 0 || r.failed !== 0 || r.skippedRequired !== 0 ||
        !ids(r.case_ids) || r.collected !== r.case_ids.length || r.collected < rule.minimum ||
        !equal(new Set(r.case_ids), new Set(rule.case_ids)) ||
        (Object.hasOwn(r, 'minimum') && r.minimum !== rule.minimum)) {
      blocked = true;
      continue;
    }
    if (required.has(r.check_id)) passed++;
  }
  if (failed) return 'FAIL';
  if (blocked) return 'BLOCKED';
  if (stale) return 'STALE';
  if (passed === required.size) return 'PASS';
  return passed ? 'PARTIAL' : 'NOT_RUN';
}

module.exports = {digest, verdict};
