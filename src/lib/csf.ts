import { maturity } from "./scoring";
import type { Project, Question } from "./types";

export const CSF_FUNCTIONS = [
  { id: "GV", name: "Govern" },
  { id: "ID", name: "Identify" },
  { id: "PR", name: "Protect" },
  { id: "DE", name: "Detect" },
  { id: "RS", name: "Respond" },
  { id: "RC", name: "Recover" },
] as const;

export const CSF_CATEGORIES: Record<string, string> = {
  "GV.OC": "Organizational Context",
  "GV.RM": "Risk Management Strategy",
  "GV.RR": "Roles, Responsibilities, and Authorities",
  "GV.PO": "Policy",
  "GV.OV": "Oversight",
  "GV.SC": "Cybersecurity Supply Chain Risk Management",
  "ID.AM": "Asset Management",
  "ID.RA": "Risk Assessment",
  "ID.IM": "Improvement",
  "PR.AA": "Identity Management, Authentication, and Access Control",
  "PR.AT": "Awareness and Training",
  "PR.DS": "Data Security",
  "PR.PS": "Platform Security",
  "PR.IR": "Technology Infrastructure Resilience",
  "DE.CM": "Continuous Monitoring",
  "DE.AE": "Adverse Event Analysis",
  "RS.MA": "Incident Management",
  "RS.AN": "Incident Analysis",
  "RS.CO": "Incident Response Reporting and Communication",
  "RS.MI": "Incident Mitigation",
  "RC.RP": "Incident Recovery Plan Execution",
  "RC.CO": "Incident Recovery Communication",
};

/** Maturity of the questions mapped to each CSF 2.0 function; a question can count toward several. */
export function maturityByCsfFunction(questions: Question[], responses: Project["responses"]) {
  return CSF_FUNCTIONS.map((fn) => {
    const mapped = questions.filter((q) => q.csf.some((c) => c.startsWith(`${fn.id}.`)));
    return { ...fn, ...maturity(mapped, responses) };
  });
}

export function maturityByCsfCategory(questions: Question[], responses: Project["responses"]) {
  const used = [...new Set(questions.flatMap((q) => q.csf))].sort(
    (a, b) =>
      CSF_FUNCTIONS.findIndex((f) => a.startsWith(f.id)) - CSF_FUNCTIONS.findIndex((f) => b.startsWith(f.id)) ||
      a.localeCompare(b),
  );
  return used.map((id) => {
    const mapped = questions.filter((q) => q.csf.includes(id));
    return { id, name: CSF_CATEGORIES[id] ?? id, questionIds: mapped.map((q) => q.id), ...maturity(mapped, responses) };
  });
}
