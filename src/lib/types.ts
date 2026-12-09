export type GroupId = "general" | "policies" | "system" | "component";

export type Answer = "yes" | "partial" | "no" | "na";

export type SecurityLevel = 0 | 1 | 2 | 3 | 4;

export type Rating = 1 | 2 | 3 | 4 | 5;

export type RiskStatus = "open" | "mitigated";

export type RiskBand = "Critical" | "High" | "Medium" | "Low";

export interface Question {
  id: string;
  group: GroupId;
  part: string;
  reference: string;
  topic: string;
  csf: string[];
  text: string;
}

export interface QuestionSet {
  version: string;
  source: string;
  sourceSha256: string;
  counts: Record<GroupId | "total", number>;
  questions: Question[];
}

export interface ResponseRecord {
  answer: Answer;
  note: string;
}

export type Misuse = "none" | "casual" | "intentional";
export type Means = "simple" | "sophisticated";
export type Resources = "low" | "moderate" | "extended";
export type Knowledge = "generic" | "iacs-specific";
export type Motivation = "low" | "moderate" | "high";

export interface ThreatProfile {
  misuse: Misuse;
  means: Means;
  resources: Resources;
  knowledge: Knowledge;
  motivation: Motivation;
}

export interface Zone {
  id: string;
  name: string;
  level: string;
  assets: string;
  slT: SecurityLevel;
  slA: SecurityLevel;
  conduits: string;
  threatProfile?: ThreatProfile;
}

export interface Risk {
  id: string;
  hazard: string;
  asset: string;
  threat: string;
  vulnerability: string;
  zoneId: string;
  likelihood: Rating;
  impact: Rating;
  mitigation: string;
  status: RiskStatus;
}

export interface ProjectMeta {
  name: string;
  site: string;
  assessor: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  format: "iec62443-toolkit-project";
  version: 1;
  questionSetVersion: string;
  meta: ProjectMeta;
  responses: Record<string, ResponseRecord>;
  zones: Zone[];
  risks: Risk[];
}
