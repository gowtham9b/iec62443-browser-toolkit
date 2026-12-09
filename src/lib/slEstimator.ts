import type { SecurityLevel, ThreatProfile } from "./types";

export const SL_DESCRIPTIONS: Record<SecurityLevel, string> = {
  0: "No specific security requirements or protection necessary.",
  1: "Protection against casual or coincidental violation.",
  2: "Protection against intentional violation using simple means, low resources, generic skills and low motivation.",
  3: "Protection against intentional violation using sophisticated means, moderate resources, IACS-specific skills and moderate motivation.",
  4: "Protection against intentional violation using sophisticated means, extended resources, IACS-specific skills and high motivation.",
};

export const DIMENSIONS = {
  misuse: {
    label: "Misuse",
    options: [
      { value: "none", label: "No credible threat" },
      { value: "casual", label: "Casual or coincidental" },
      { value: "intentional", label: "Intentional" },
    ],
  },
  means: {
    label: "Means",
    options: [
      { value: "simple", label: "Simple" },
      { value: "sophisticated", label: "Sophisticated" },
    ],
  },
  resources: {
    label: "Resources",
    options: [
      { value: "low", label: "Low" },
      { value: "moderate", label: "Moderate" },
      { value: "extended", label: "Extended" },
    ],
  },
  knowledge: {
    label: "Knowledge",
    options: [
      { value: "generic", label: "Generic skills" },
      { value: "iacs-specific", label: "IACS-specific skills" },
    ],
  },
  motivation: {
    label: "Motivation",
    options: [
      { value: "low", label: "Low" },
      { value: "moderate", label: "Moderate" },
      { value: "high", label: "High" },
    ],
  },
} as const;

export type Dimension = keyof typeof DIMENSIONS;

const LEVEL_FOR: { [D in Exclude<Dimension, "misuse">]: Record<ThreatProfile[D], SecurityLevel> } = {
  means: { simple: 2, sophisticated: 3 },
  resources: { low: 2, moderate: 3, extended: 4 },
  knowledge: { generic: 2, "iacs-specific": 3 },
  motivation: { low: 2, moderate: 3, high: 4 },
};

export const DEFAULT_PROFILE: ThreatProfile = {
  misuse: "intentional",
  means: "simple",
  resources: "low",
  knowledge: "generic",
  motivation: "low",
};

export interface SlEstimate {
  level: SecurityLevel;
  /** Dimensions whose value set the suggested level. */
  drivers: Dimension[];
}

/**
 * Suggests an SL-T from a threat profile. Non-intentional misuse maps to SL 0/1; for intentional
 * misuse each capability dimension maps to the lowest SL whose definition covers it, and the
 * suggestion is the maximum of those levels so the strongest adversary capability is covered.
 */
export function estimateSlT(profile: ThreatProfile): SlEstimate {
  if (profile.misuse === "none") return { level: 0, drivers: ["misuse"] };
  if (profile.misuse === "casual") return { level: 1, drivers: ["misuse"] };

  const levels = (Object.keys(LEVEL_FOR) as (keyof typeof LEVEL_FOR)[]).map((d) => ({
    dimension: d,
    level: (LEVEL_FOR[d] as Record<string, SecurityLevel>)[profile[d]],
  }));
  const level = Math.max(...levels.map((l) => l.level)) as SecurityLevel;
  return { level, drivers: levels.filter((l) => l.level === level).map((l) => l.dimension) };
}
