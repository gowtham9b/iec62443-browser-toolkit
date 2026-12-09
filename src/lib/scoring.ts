import type { GroupId, Project, Question, Rating, Risk, RiskBand, Zone } from "./types";

export const GROUPS: { id: GroupId; label: string; parts: string }[] = [
  { id: "general", label: "General", parts: "62443-1-x" },
  { id: "policies", label: "Policies and Procedures", parts: "62443-2-x" },
  { id: "system", label: "System", parts: "62443-3-x" },
  { id: "component", label: "Component", parts: "62443-4-x" },
];

/** Groups covering the asset owner's scope: Parts 1-3, i.e. everything except Part 4 component requirements. */
export const ASSET_OWNER_GROUPS: GroupId[] = ["general", "policies", "system"];

export interface MaturityResult {
  total: number;
  yes: number;
  partial: number;
  no: number;
  na: number;
  unanswered: number;
  /** Applicable answered questions: yes + partial + no. */
  n: number;
  /** (Y + 0.5P) / n * 100, or null when n = 0. */
  maturity: number | null;
}

export function maturity(questions: Question[], responses: Project["responses"]): MaturityResult {
  const result = { total: questions.length, yes: 0, partial: 0, no: 0, na: 0, unanswered: 0 };
  for (const q of questions) {
    const answer = responses[q.id]?.answer;
    if (answer === "yes") result.yes++;
    else if (answer === "partial") result.partial++;
    else if (answer === "no") result.no++;
    else if (answer === "na") result.na++;
    else result.unanswered++;
  }
  const n = result.yes + result.partial + result.no;
  return { ...result, n, maturity: n === 0 ? null : ((result.yes + 0.5 * result.partial) / n) * 100 };
}

export function maturityByGroup(questions: Question[], responses: Project["responses"]) {
  return GROUPS.map((g) => ({
    ...g,
    ...maturity(questions.filter((q) => q.group === g.id), responses),
  }));
}

export function slGap(zone: Pick<Zone, "slT" | "slA">): number {
  return zone.slT - zone.slA;
}

export function riskScore(risk: Pick<Risk, "likelihood" | "impact">): number {
  return risk.likelihood * risk.impact;
}

export function riskBand(score: number): RiskBand {
  if (score >= 15) return "Critical";
  if (score >= 8) return "High";
  if (score >= 4) return "Medium";
  return "Low";
}

export const RISK_BANDS: RiskBand[] = ["Critical", "High", "Medium", "Low"];

export function rankRisks(risks: Risk[]): Risk[] {
  return risks
    .map((risk, index) => ({ risk, index }))
    .sort((a, b) => riskScore(b.risk) - riskScore(a.risk) || b.risk.impact - a.risk.impact || a.index - b.index)
    .map(({ risk }) => risk);
}

export function heatMap(risks: Risk[]): number[][] {
  const grid = Array.from({ length: 5 }, () => Array<number>(5).fill(0));
  for (const r of risks) grid[r.likelihood - 1][r.impact - 1]++;
  return grid;
}

export interface ProjectSummary {
  overall: MaturityResult;
  assetOwnerScope: MaturityResult;
  groups: ReturnType<typeof maturityByGroup>;
  zones: number;
  zonesWithGap: Zone[];
  risksTotal: number;
  risksOpen: number;
  risksMitigated: number;
  criticalTotal: number;
  criticalOpen: Risk[];
  bandCounts: Record<RiskBand, number>;
}

export function summarize(project: Project, questions: Question[]): ProjectSummary {
  const open = project.risks.filter((r) => r.status === "open");
  const isCritical = (r: Risk) => riskBand(riskScore(r)) === "Critical";
  const bandCounts = { Critical: 0, High: 0, Medium: 0, Low: 0 } as Record<RiskBand, number>;
  for (const r of open) bandCounts[riskBand(riskScore(r))]++;
  return {
    overall: maturity(questions, project.responses),
    assetOwnerScope: maturity(
      questions.filter((q) => ASSET_OWNER_GROUPS.includes(q.group)),
      project.responses,
    ),
    groups: maturityByGroup(questions, project.responses),
    zones: project.zones.length,
    zonesWithGap: project.zones.filter((z) => slGap(z) > 0),
    risksTotal: project.risks.length,
    risksOpen: open.length,
    risksMitigated: project.risks.length - open.length,
    criticalTotal: project.risks.filter(isCritical).length,
    criticalOpen: rankRisks(open.filter(isCritical)),
    bandCounts,
  };
}

export function formatPct(value: number | null): string {
  return value === null ? "–" : `${value.toFixed(1)}%`;
}

export const RATINGS: Rating[] = [1, 2, 3, 4, 5];
