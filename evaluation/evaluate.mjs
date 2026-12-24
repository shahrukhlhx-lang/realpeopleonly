const participants = ["human", "automated"];
const outcomes = ["supported", "criteria_unmet", "inconclusive"];
const versions = ["baseline", "candidate"];
const rowFields = ["id", "group", "participant", ...versions];

function hasFields(record, fields) {
  return record !== null && typeof record === "object" && !Array.isArray(record)
    && Object.keys(record).length === fields.length
    && fields.every(key => Object.hasOwn(record, key));
}

function isLabel(value) {
  return typeof value === "string" && /^[a-z][a-z0-9_-]{0,47}$/.test(value);
}

function tally() {
  const counts = {};
  for (const participant of participants) {
    counts[participant] = { total: 0 };
    for (const version of versions) {
      counts[participant][version] = { supported: 0, criteria_unmet: 0, inconclusive: 0 };
    }
  }
  return counts;
}

function add(counts, row) {
  const sample = counts[row.participant];
  sample.total++;
  for (const version of versions) sample[version][row[version]]++;
}

// The same cases run on both versions. Direct counts have a shared denominator.
function reviewGroup({ group, human, automated }) {
  const issues = [];
  if (human.total === 0 || automated.total === 0) issues.push("missing_comparison");
  if (human.candidate.supported < human.baseline.supported) issues.push("fewer_humans_supported");
  if (human.candidate.criteria_unmet > human.baseline.criteria_unmet) issues.push("more_humans_rejected");
  if (automated.candidate.supported > automated.baseline.supported) issues.push("more_automation_supported");
  for (const type of [human, automated]) {
    if (type.candidate.inconclusive > type.baseline.inconclusive) {
      issues.push(type === human ? "more_humans_uncertain" : "more_automation_uncertain");
    }
  }
  return issues.map(reason => ({ group, reason }));
}

export function evaluate(input) {
  if (!hasFields(input, ["cases"]) || !Array.isArray(input.cases) || input.cases.length === 0) {
    throw new TypeError("Expected one nonempty cases array.");
  }
  const ids = new Set();
  const groups = new Map();
  const totals = tally();
  for (const [index, row] of input.cases.entries()) {
    if (!hasFields(row, rowFields) || !isLabel(row.id) || !isLabel(row.group)
      || !participants.includes(row.participant)
      || !versions.every(version => outcomes.includes(row[version]))) {
      throw new TypeError("Invalid case at row " + (index + 1) + ".");
    }
    if (ids.has(row.id)) throw new TypeError("Duplicate case at row " + (index + 1) + ".");
    ids.add(row.id);
    if (!groups.has(row.group)) groups.set(row.group, tally());
    add(groups.get(row.group), row);
    add(totals, row);
  }
  const breakdown = [...groups.keys()].sort().map(group => ({ group, ...groups.get(group) }));
  const reasons = breakdown.flatMap(reviewGroup);
  if (totals.human.candidate.supported <= totals.human.baseline.supported) {
    reasons.push({ group: null, reason: "no_overall_human_gain" });
  }
  return {
    policy: "synthetic-01",
    decision: reasons.length ? "hold" : "ready_for_replication",
    reasons,
    totals,
    groups: breakdown
  };
}
