// Prints the pilot results using the same scoring module as the browser app.
import pilot from "../pilot/assembly-line-2.project.json";
import questionSet from "../src/data/questions.json";
import { parseProject } from "../src/lib/project";
import { formatPct, riskScore, slGap, summarize } from "../src/lib/scoring";
import type { QuestionSet } from "../src/lib/types";

const project = parseProject(structuredClone(pilot));
const s = summarize(project, (questionSet as unknown as QuestionSet).questions);

console.log("TABLE I  Checklist maturity by assessment group");
console.table(
  Object.fromEntries(
    [...s.groups, { label: "Overall", ...s.overall }].map((g) => [
      g.label,
      { n: g.n, Yes: g.yes, Partial: g.partial, "Maturity (%)": formatPct(g.maturity) },
    ]),
  ),
);
console.log(`Asset-owner scope (Parts 1-3, n=${s.assetOwnerScope.n}): ${formatPct(s.assetOwnerScope.maturity)}\n`);

console.log("TABLE II  Zone-level security target and achieved values");
console.table(Object.fromEntries(project.zones.map((z) => [z.name, { "SL-T": z.slT, "SL-A": z.slA, Gap: slGap(z) }])));

console.log("TABLE III  Critical open hazards");
console.table(Object.fromEntries(s.criticalOpen.map((r) => [r.hazard, { L: r.likelihood, I: r.impact, R: riskScore(r) }])));
console.log(
  `Hazards: ${s.risksTotal} total, ${s.risksOpen} open, ${s.risksMitigated} mitigated, ${s.criticalTotal} critical`,
);
