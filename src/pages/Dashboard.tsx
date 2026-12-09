import { useMemo } from "react";
import { ProjectActions } from "../components/ProjectActions";
import { BandBadge, Card, Field, GapBadge, Kpi, MaturityBar, TextArea, TextInput } from "../components/ui";
import { formatPct, riskBand, riskScore, slGap, summarize } from "../lib/scoring";
import type { ProjectMeta } from "../lib/types";
import { useProject } from "../state/project";

export function Dashboard() {
  const { project, questions, update } = useProject();
  const s = useMemo(() => summarize(project, questions), [project, questions]);
  const answered = s.overall.total - s.overall.unanswered;
  const setMeta = (key: keyof ProjectMeta, value: string) =>
    update((p) => ({ ...p, meta: { ...p.meta, [key]: value } }));

  return (
    <div className="space-y-4">
      <Card title="Project">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Assessment name">
            <TextInput value={project.meta.name} onChange={(e) => setMeta("name", e.target.value)} />
          </Field>
          <Field label="Site / system under consideration">
            <TextInput value={project.meta.site} onChange={(e) => setMeta("site", e.target.value)} />
          </Field>
          <Field label="Assessor">
            <TextInput value={project.meta.assessor} onChange={(e) => setMeta("assessor", e.target.value)} />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Description">
            <TextArea value={project.meta.description} onChange={(e) => setMeta("description", e.target.value)} />
          </Field>
        </div>
        <div className="mt-4">
          <ProjectActions />
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi
          label="Aggregate maturity"
          value={formatPct(s.overall.maturity)}
          hint={`${answered} of ${s.overall.total} questions answered`}
        />
        <Kpi
          label="Asset-owner scope"
          value={formatPct(s.assetOwnerScope.maturity)}
          hint={`Parts 1–3, n = ${s.assetOwnerScope.n}`}
        />
        <Kpi
          label="Zones with SL gap"
          value={`${s.zonesWithGap.length} / ${s.zones}`}
          tone={s.zonesWithGap.length ? "warn" : "default"}
        />
        <Kpi label="Open hazards" value={`${s.risksOpen} / ${s.risksTotal}`} hint={`${s.risksMitigated} mitigated`} />
        <Kpi label="Critical open" value={s.criticalOpen.length} tone={s.criticalOpen.length ? "bad" : "good"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Maturity by assessment group">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Group</th>
                <th className="text-right">n</th>
                <th className="text-right">Yes</th>
                <th className="text-right">Partial</th>
                <th className="text-right">No</th>
                <th className="w-1/3 pl-4">Maturity</th>
              </tr>
            </thead>
            <tbody>
              {s.groups.map((g) => (
                <tr key={g.id} className="border-t border-slate-100">
                  <td className="py-1.5">
                    {g.label} <span className="text-xs text-slate-400">{g.parts}</span>
                  </td>
                  <td className="text-right tabular-nums">{g.n}</td>
                  <td className="text-right tabular-nums">{g.yes}</td>
                  <td className="text-right tabular-nums">{g.partial}</td>
                  <td className="text-right tabular-nums">{g.no}</td>
                  <td className="pl-4">
                    <div className="flex items-center gap-2">
                      <MaturityBar value={g.maturity} />
                      <span className="w-12 text-right tabular-nums">{formatPct(g.maturity)}</span>
                    </div>
                  </td>
                </tr>
              ))}
              <tr className="border-t border-slate-300 font-semibold">
                <td className="py-1.5">Overall</td>
                <td className="text-right tabular-nums">{s.overall.n}</td>
                <td className="text-right tabular-nums">{s.overall.yes}</td>
                <td className="text-right tabular-nums">{s.overall.partial}</td>
                <td className="text-right tabular-nums">{s.overall.no}</td>
                <td className="pl-4 text-right tabular-nums">{formatPct(s.overall.maturity)}</td>
              </tr>
            </tbody>
          </table>
        </Card>

        <Card title="Where to look first">
          {s.criticalOpen.length === 0 && s.zonesWithGap.length === 0 ? (
            <p className="text-sm text-slate-500">No critical open hazards or zone SL gaps recorded.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {s.criticalOpen.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-2">
                  <span>
                    {r.hazard}
                    <span className="block text-xs text-slate-500">{r.mitigation}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-xs tabular-nums text-slate-500">R={riskScore(r)}</span>
                    <BandBadge band={riskBand(riskScore(r))} />
                  </span>
                </li>
              ))}
              {s.zonesWithGap.map((z) => (
                <li key={z.id} className="flex items-start justify-between gap-2">
                  <span>
                    {z.name} zone below target
                    <span className="block text-xs text-slate-500">
                      SL-T {z.slT}, SL-A {z.slA}
                    </span>
                  </span>
                  <GapBadge gap={slGap(z)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
