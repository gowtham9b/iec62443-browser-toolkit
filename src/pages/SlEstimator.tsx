import { useState } from "react";
import { Button, Card, Field, Notice, Select } from "../components/ui";
import { DEFAULT_PROFILE, DIMENSIONS, estimateSlT, SL_DESCRIPTIONS, type Dimension } from "../lib/slEstimator";
import type { SecurityLevel, ThreatProfile } from "../lib/types";
import { useProject } from "../state/project";

const STANDALONE = "__standalone__";

export function SlEstimator() {
  const { project, update } = useProject();
  const [zoneId, setZoneId] = useState(project.zones[0]?.id ?? STANDALONE);
  const [drafts, setDrafts] = useState<Record<string, ThreatProfile>>({});

  const zone = project.zones.find((z) => z.id === zoneId);
  const profile = drafts[zoneId] ?? zone?.threatProfile ?? DEFAULT_PROFILE;
  const estimate = estimateSlT(profile);
  const capabilityDisabled = profile.misuse !== "intentional";

  const setDimension = (dimension: Dimension, value: string) =>
    setDrafts((d) => ({ ...d, [zoneId]: { ...profile, [dimension]: value } }));

  const apply = () =>
    update((p) => ({
      ...p,
      zones: p.zones.map((z) => (z.id === zoneId ? { ...z, slT: estimate.level, threatProfile: profile } : z)),
    }));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Threat profile" className="lg:col-span-2">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Zone">
            <Select value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
              {project.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} {z.level && `(${z.level})`}
                </option>
              ))}
              <option value={STANDALONE}>Standalone estimate (no zone)</option>
            </Select>
          </Field>
          {(Object.keys(DIMENSIONS) as Dimension[]).map((d) => (
            <Field key={d} label={DIMENSIONS[d].label}>
              <Select
                value={profile[d]}
                disabled={d !== "misuse" && capabilityDisabled}
                onChange={(e) => setDimension(d, e.target.value)}
              >
                {DIMENSIONS[d].options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
          ))}
        </div>
        <div className="mt-4">
          <Notice>
            Rule: casual misuse suggests SL 1. For intentional misuse, each capability maps to the lowest SL whose
            definition covers it (simple means, low resources, generic skills, low motivation → SL 2; sophisticated
            means, moderate resources, IACS-specific skills, moderate motivation → SL 3; extended resources or high
            motivation → SL 4), and the suggestion is the highest of these. The result is decision support for the IEC
            62443-3-2 risk assessment. It does not establish SL-A.
          </Notice>
        </div>
      </Card>

      <Card title="Suggested SL-T">
        <div className="text-5xl font-semibold tabular-nums text-indigo-700">SL {estimate.level}</div>
        <p className="mt-2 text-sm text-slate-600">{SL_DESCRIPTIONS[estimate.level]}</p>
        <p className="mt-2 text-xs text-slate-500">
          Driven by: {estimate.drivers.map((d) => DIMENSIONS[d].label.toLowerCase()).join(", ")}
        </p>
        {zone && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
            <div>
              {zone.name}: recorded SL-T {zone.slT}, SL-A {zone.slA}
            </div>
            <Button variant="primary" onClick={apply} disabled={zone.slT === estimate.level && drafts[zoneId] === undefined}>
              Apply SL {estimate.level} as SL-T
            </Button>
          </div>
        )}
      </Card>

      <Card title="Security level definitions" className="lg:col-span-3">
        <table className="w-full text-sm">
          <tbody>
            {([0, 1, 2, 3, 4] as SecurityLevel[]).map((level) => (
              <tr key={level} className={`border-t border-slate-100 ${level === estimate.level ? "bg-indigo-50" : ""}`}>
                <td className="w-16 py-1.5 font-semibold">SL {level}</td>
                <td>{SL_DESCRIPTIONS[level]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
