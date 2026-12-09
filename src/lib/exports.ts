import { riskBand, riskScore, slGap } from "./scoring";
import type { Project, Question } from "./types";

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function responsesCsv(project: Project, questions: Question[]): string {
  return toCsv([
    ["id", "group", "part", "reference", "topic", "question", "answer", "note"],
    ...questions.map((q) => {
      const r = project.responses[q.id];
      return [q.id, q.group, q.part, q.reference, q.topic, q.text, r?.answer ?? "", r?.note ?? ""];
    }),
  ]);
}

export function zonesCsv(project: Project): string {
  return toCsv([
    ["id", "name", "level", "assets", "sl_t", "sl_a", "gap", "conduits"],
    ...project.zones.map((z) => [z.id, z.name, z.level, z.assets, z.slT, z.slA, slGap(z), z.conduits]),
  ]);
}

export function risksCsv(project: Project): string {
  const zoneName = new Map(project.zones.map((z) => [z.id, z.name]));
  return toCsv([
    ["id", "hazard", "asset", "zone", "threat", "vulnerability", "likelihood", "impact", "score", "band", "status", "mitigation"],
    ...project.risks.map((r) => [
      r.id,
      r.hazard,
      r.asset,
      zoneName.get(r.zoneId) ?? r.zoneId,
      r.threat,
      r.vulnerability,
      r.likelihood,
      r.impact,
      riskScore(r),
      riskBand(riskScore(r)),
      r.status,
      r.mitigation,
    ]),
  ]);
}

export function projectJson(project: Project): string {
  return JSON.stringify(project, null, 2) + "\n";
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "assessment";
}

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
