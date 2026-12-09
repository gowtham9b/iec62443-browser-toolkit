import { describe, expect, it } from "vitest";
import { toCsv } from "../src/lib/exports";
import { createEmptyProject, parseProject } from "../src/lib/project";
import { heatMap, maturity, rankRisks, riskBand, slGap } from "../src/lib/scoring";
import { estimateSlT } from "../src/lib/slEstimator";
import type { Question, Risk } from "../src/lib/types";

const q = (id: string): Question => ({ id, group: "system", part: "", reference: "", topic: "", csf: [], text: "" });

const risk = (id: string, likelihood: Risk["likelihood"], impact: Risk["impact"]): Risk => ({
  id,
  hazard: id,
  asset: "",
  threat: "",
  vulnerability: "",
  zoneId: "",
  likelihood,
  impact,
  mitigation: "",
  status: "open",
});

describe("maturity", () => {
  it("gives full credit for Yes, half for Partial and excludes N/A and unanswered", () => {
    const questions = ["a", "b", "c", "d", "e"].map(q);
    const result = maturity(questions, {
      a: { answer: "yes", note: "" },
      b: { answer: "partial", note: "" },
      c: { answer: "no", note: "" },
      d: { answer: "na", note: "" },
    });
    expect(result).toMatchObject({ n: 3, yes: 1, partial: 1, no: 1, na: 1, unanswered: 1 });
    expect(result.maturity).toBeCloseTo(50);
  });

  it("returns null when nothing applicable is answered", () => {
    expect(maturity([q("a")], { a: { answer: "na", note: "" } }).maturity).toBeNull();
  });
});

describe("risk bands", () => {
  it.each([
    [25, "Critical"],
    [15, "Critical"],
    [12, "High"],
    [8, "High"],
    [6, "Medium"],
    [4, "Medium"],
    [3, "Low"],
    [1, "Low"],
  ])("score %i is %s", (score, band) => expect(riskBand(score)).toBe(band));

  it("ranks by score, then impact, then entry order", () => {
    const ranked = rankRisks([risk("a", 5, 3), risk("b", 3, 5), risk("c", 4, 5), risk("d", 3, 5)]);
    expect(ranked.map((r) => r.id)).toEqual(["c", "b", "d", "a"]);
  });

  it("builds a likelihood × impact heat map", () => {
    const grid = heatMap([risk("a", 4, 5), risk("b", 4, 5), risk("c", 1, 1)]);
    expect(grid[3][4]).toBe(2);
    expect(grid[0][0]).toBe(1);
  });
});

describe("SL gap", () => {
  it("is SL-T minus SL-A", () => {
    expect(slGap({ slT: 3, slA: 2 })).toBe(1);
    expect(slGap({ slT: 2, slA: 3 })).toBe(-1);
  });
});

describe("SL-T estimator", () => {
  const intentional = { misuse: "intentional", means: "simple", resources: "low", knowledge: "generic", motivation: "low" } as const;

  it("maps non-intentional misuse to SL 0 or 1", () => {
    expect(estimateSlT({ ...intentional, misuse: "none" }).level).toBe(0);
    expect(estimateSlT({ ...intentional, misuse: "casual" }).level).toBe(1);
  });

  it("maps the IEC 62443 SL 2/3/4 attacker definitions", () => {
    expect(estimateSlT(intentional).level).toBe(2);
    expect(
      estimateSlT({ ...intentional, means: "sophisticated", resources: "moderate", knowledge: "iacs-specific", motivation: "moderate" })
        .level,
    ).toBe(3);
    expect(
      estimateSlT({ ...intentional, means: "sophisticated", resources: "extended", knowledge: "iacs-specific", motivation: "high" })
        .level,
    ).toBe(4);
  });

  it("takes the highest capability and reports what drove it", () => {
    expect(estimateSlT({ ...intentional, resources: "extended" })).toEqual({ level: 4, drivers: ["resources"] });
  });
});

describe("project files", () => {
  it("accepts a new empty project", () => {
    expect(parseProject(JSON.parse(JSON.stringify(createEmptyProject("1.0.0"))))).toBeTruthy();
  });

  it("rejects bad ratings, answers and zone references", () => {
    const base = createEmptyProject("1.0.0");
    expect(() => parseProject({ ...base, format: "other" })).toThrow(/format/);
    expect(() => parseProject({ ...base, responses: { X: { answer: "maybe", note: "" } } })).toThrow(/answer/);
    expect(() => parseProject({ ...base, risks: [{ ...risk("r", 3, 3), likelihood: 6 }] })).toThrow(/ratings/);
    expect(() => parseProject({ ...base, risks: [{ ...risk("r", 3, 3), zoneId: "missing" }] })).toThrow(/unknown zone/);
  });
});

describe("CSV export", () => {
  it("quotes cells containing commas, quotes and newlines", () => {
    expect(toCsv([["a,b", 'say "hi"', "line\nbreak", 3]])).toBe('"a,b","say ""hi""","line\nbreak",3\r\n');
  });
});
