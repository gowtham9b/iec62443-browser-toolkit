import { describe, expect, it } from "vitest";
import pilot from "../pilot/assembly-line-2.project.json";
import questionSet from "../src/data/questions.json";
import { parseProject } from "../src/lib/project";
import { riskScore, slGap, summarize } from "../src/lib/scoring";
import { estimateSlT } from "../src/lib/slEstimator";
import type { QuestionSet } from "../src/lib/types";

const questions = (questionSet as unknown as QuestionSet).questions;
const project = parseProject(structuredClone(pilot));
const summary = summarize(project, questions);
const round1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);

describe("pilot project reproduces the paper", () => {
  it("has 107 questions split 3 / 20 / 55 / 29 and a response for each", () => {
    expect(questions).toHaveLength(107);
    expect(summary.groups.map((g) => g.total)).toEqual([3, 20, 55, 29]);
    expect(Object.keys(project.responses).sort()).toEqual(questions.map((q) => q.id).sort());
  });

  it("matches Table I", () => {
    const rows = [...summary.groups, summary.overall].map((g) => [g.n, g.yes, g.partial, round1(g.maturity)]);
    expect(rows).toEqual([
      [3, 1, 2, 66.7],
      [20, 8, 6, 55.0],
      [55, 14, 20, 43.6],
      [29, 11, 9, 53.4],
      [107, 34, 37, 49.1],
    ]);
  });

  it("derives the 47.4% figure as the asset-owner scope (Parts 1-3)", () => {
    expect(summary.assetOwnerScope.n).toBe(78);
    expect(round1(summary.assetOwnerScope.maturity)).toBe(47.4);
  });

  it("matches Table II and the SL-T estimator agrees with each zone's target", () => {
    expect(project.zones.map((z) => [z.name, z.slT, z.slA, slGap(z)])).toEqual([
      ["Enterprise", 2, 2, 0],
      ["Site Business", 2, 2, 0],
      ["DMZ", 3, 2, 1],
      ["Operations", 3, 2, 1],
      ["Control", 3, 3, 0],
    ]);
    for (const z of project.zones) expect(estimateSlT(z.threatProfile!).level).toBe(z.slT);
  });

  it("matches Table III and the hazard counts", () => {
    expect(summary.criticalOpen.map((r) => [r.hazard, r.likelihood, r.impact, riskScore(r)])).toEqual([
      ["Vendor remote access jump server", 4, 5, 20],
      ["Engineering workstation USB exposure", 4, 4, 16],
      ["Unpatched PLC firmware", 3, 5, 15],
      ["MES–OT integration", 3, 5, 15],
    ]);
    expect([summary.risksTotal, summary.risksOpen, summary.risksMitigated, summary.criticalTotal]).toEqual([10, 8, 2, 4]);
  });
});
