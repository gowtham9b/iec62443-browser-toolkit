import type { Answer, Project, Rating, Risk, RiskStatus, SecurityLevel, Zone } from "./types";

export const PROJECT_FORMAT = "iec62443-toolkit-project";

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyProject(questionSetVersion: string, now = new Date().toISOString()): Project {
  return {
    format: PROJECT_FORMAT,
    version: 1,
    questionSetVersion,
    meta: { name: "Untitled assessment", site: "", assessor: "", description: "", createdAt: now, updatedAt: now },
    responses: {},
    zones: [],
    risks: [],
  };
}

/** Purdue-style five-zone starting point; SL values are placeholders for the assessor to set. */
export function purdueTemplate(): Zone[] {
  const zone = (id: string, name: string, level: string, assets: string, conduits: string): Zone => ({
    id,
    name,
    level,
    assets,
    slT: 2,
    slA: 1,
    conduits,
  });
  return [
    zone("enterprise", "Enterprise", "L5", "Corporate IT services", "Enterprise to Site Business"),
    zone("site-business", "Site Business", "L4", "Site business applications", "Site Business to DMZ"),
    zone("dmz", "DMZ", "L3.5", "Remote access, data mirrors, patch relay", "DMZ to Operations"),
    zone("operations", "Operations", "L3", "MES, historian, engineering workstations", "Operations to Control"),
    zone("control", "Control", "L2", "Controllers, HMIs, cell networks", "Control to field devices"),
  ];
}

const ANSWERS: Answer[] = ["yes", "partial", "no", "na"];
const STATUSES: RiskStatus[] = ["open", "mitigated"];
const isSl = (v: unknown): v is SecurityLevel => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 4;
const isRating = (v: unknown): v is Rating => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5;
const isString = (v: unknown): v is string => typeof v === "string";

/** Validates an imported project object and returns it, or throws with a readable message. */
export function parseProject(raw: unknown): Project {
  const fail = (msg: string): never => {
    throw new Error(`Invalid project file: ${msg}`);
  };
  if (typeof raw !== "object" || raw === null) fail("not a JSON object");
  const p = raw as Record<string, unknown>;
  if (p.format !== PROJECT_FORMAT) fail(`expected format "${PROJECT_FORMAT}"`);
  if (p.version !== 1) fail(`unsupported version ${String(p.version)}`);
  if (typeof p.meta !== "object" || p.meta === null) fail("missing meta");
  if (typeof p.responses !== "object" || p.responses === null) fail("missing responses");
  if (!Array.isArray(p.zones)) fail("zones must be an array");
  if (!Array.isArray(p.risks)) fail("risks must be an array");

  for (const [id, r] of Object.entries(p.responses as Record<string, { answer?: unknown; note?: unknown }>)) {
    if (!ANSWERS.includes(r?.answer as Answer)) fail(`response ${id} has invalid answer`);
    if (!isString(r.note)) fail(`response ${id} note must be a string`);
  }
  for (const z of p.zones as Zone[]) {
    if (!isString(z.id) || !isString(z.name)) fail("zone needs id and name");
    if (!isSl(z.slT) || !isSl(z.slA)) fail(`zone ${z.id} SL values must be integers 0-4`);
  }
  const zoneIds = new Set((p.zones as Zone[]).map((z) => z.id));
  for (const r of p.risks as Risk[]) {
    if (!isString(r.id) || !isString(r.hazard)) fail("risk needs id and hazard");
    if (!isRating(r.likelihood) || !isRating(r.impact)) fail(`risk ${r.id} ratings must be integers 1-5`);
    if (!STATUSES.includes(r.status)) fail(`risk ${r.id} has invalid status`);
    if (r.zoneId && !zoneIds.has(r.zoneId)) fail(`risk ${r.id} references unknown zone ${r.zoneId}`);
  }
  return raw as Project;
}
