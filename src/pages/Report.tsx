import { useMemo } from "react";
import { ProjectActions } from "../components/ProjectActions";
import { BandBadge, Button, Card, GapBadge } from "../components/ui";
import { formatPct, rankRisks, riskBand, riskScore, slGap, summarize } from "../lib/scoring";
import type { Answer } from "../lib/types";
import { QUESTION_SET, useProject } from "../state/project";

const FINDING_LABEL: Partial<Record<Answer, string>> = { no: "No", partial: "Partial" };

export function Report() {
  const { project, questions } = useProject();
  const s = useMemo(() => summarize(project, questions), [project, questions]);
  const zoneName = new Map(project.zones.map((z) => [z.id, z.name]));
  const findings = questions.filter((q) => ["no", "partial"].includes(project.responses[q.id]?.answer ?? ""));

  return (
    <div className="space-y-4">
      <Card title="Export" className="print:hidden">
        <div className="flex flex-wrap items-start gap-2">
          <Button variant="primary" onClick={() => window.print()}>
            Print / save as PDF
          </Button>
          <ProjectActions showCsv />
        </div>
      </Card>

      <article className="space-y-4">
        <header className="rounded-lg border border-slate-200 bg-white p-4 print:border-0 print:p-0">
          <h1 className="text-xl font-semibold">{project.meta.name}</h1>
          <div className="mt-1 grid gap-x-6 text-sm text-slate-600 sm:grid-cols-2">
            <div>Site / SuC: {project.meta.site || "–"}</div>
            <div>Assessor: {project.meta.assessor || "–"}</div>
            <div>Last updated: {new Date(project.meta.updatedAt).toLocaleString()}</div>
            <div>Generated: {new Date().toLocaleString()}</div>
            <div className="sm:col-span-2 text-xs">
              Question set {QUESTION_SET.version} (source SHA-256 {QUESTION_SET.sourceSha256.slice(0, 12)}…)
            </div>
          </div>
          {project.meta.description && <p className="mt-2 text-sm">{project.meta.description}</p>}
        </header>

        <Card title="1. Summary">
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            <li>
              Aggregate maturity: <b>{formatPct(s.overall.maturity)}</b> (n = {s.overall.n}, {s.overall.na} N/A,{" "}
              {s.overall.unanswered} unanswered)
            </li>
            <li>
              Asset-owner scope, Parts 1–3: <b>{formatPct(s.assetOwnerScope.maturity)}</b> (n = {s.assetOwnerScope.n})
            </li>
            <li>
              Zones with positive SL gap: <b>{s.zonesWithGap.length}</b> of {s.zones}
              {s.zonesWithGap.length > 0 && ` (${s.zonesWithGap.map((z) => z.name).join(", ")})`}
            </li>
            <li>
              Hazards: <b>{s.risksTotal}</b> recorded, {s.risksOpen} open, {s.risksMitigated} mitigated,{" "}
              <b>{s.criticalOpen.length}</b> critical open
            </li>
          </ul>
        </Card>

        <Card title="2. Checklist maturity by assessment group">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Group</th>
                <th className="text-right">n</th>
                <th className="text-right">Yes</th>
                <th className="text-right">Partial</th>
                <th className="text-right">No</th>
                <th className="text-right">N/A</th>
                <th className="text-right">Maturity</th>
              </tr>
            </thead>
            <tbody>
              {[...s.groups, { id: "overall", label: "Overall", ...s.overall }].map((g) => (
                <tr key={g.id} className={`border-t ${g.id === "overall" ? "border-slate-300 font-semibold" : "border-slate-100"}`}>
                  <td className="py-1">{g.label}</td>
                  <td className="text-right tabular-nums">{g.n}</td>
                  <td className="text-right tabular-nums">{g.yes}</td>
                  <td className="text-right tabular-nums">{g.partial}</td>
                  <td className="text-right tabular-nums">{g.no}</td>
                  <td className="text-right tabular-nums">{g.na}</td>
                  <td className="text-right tabular-nums">{formatPct(g.maturity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="3. Zone security levels">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Zone</th>
                <th>Assets</th>
                <th className="text-right">SL-T</th>
                <th className="text-right">SL-A</th>
                <th className="text-right">Gap</th>
              </tr>
            </thead>
            <tbody>
              {project.zones.map((z) => (
                <tr key={z.id} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-2 whitespace-nowrap">
                    {z.name} {z.level && `(${z.level})`}
                  </td>
                  <td className="pr-2 text-xs text-slate-600">{z.assets}</td>
                  <td className="text-right tabular-nums">{z.slT}</td>
                  <td className="text-right tabular-nums">{z.slA}</td>
                  <td className="text-right">
                    <GapBadge gap={slGap(z)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="4. Risk register (ranked)">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Hazard</th>
                <th>Zone</th>
                <th className="text-right">L</th>
                <th className="text-right">I</th>
                <th className="text-right">R</th>
                <th className="pl-2">Band</th>
                <th>Status</th>
                <th>Mitigation</th>
              </tr>
            </thead>
            <tbody>
              {rankRisks(project.risks).map((r) => (
                <tr key={r.id} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-2">{r.hazard}</td>
                  <td className="pr-2">{zoneName.get(r.zoneId) ?? "–"}</td>
                  <td className="text-right tabular-nums">{r.likelihood}</td>
                  <td className="text-right tabular-nums">{r.impact}</td>
                  <td className="text-right font-semibold tabular-nums">{riskScore(r)}</td>
                  <td className="pl-2">
                    <BandBadge band={riskBand(riskScore(r))} />
                  </td>
                  <td className="pr-2 capitalize">{r.status}</td>
                  <td className="text-xs text-slate-600">{r.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="5. Priority actions">
          {s.criticalOpen.length === 0 && s.zonesWithGap.length === 0 ? (
            <p className="text-sm text-slate-500">No critical open hazards or zone SL gaps.</p>
          ) : (
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {s.criticalOpen.map((r) => (
                <li key={r.id}>
                  <b>{r.hazard}</b> (R = {riskScore(r)}, {zoneName.get(r.zoneId) ?? "no zone"}): {r.mitigation || "mitigation not recorded"}
                </li>
              ))}
              {s.zonesWithGap.map((z) => (
                <li key={z.id}>
                  <b>{z.name} zone</b>: close SL gap of +{slGap(z)} (SL-T {z.slT}, SL-A {z.slA}) by reviewing the controls
                  on its conduits ({z.conduits || "conduits not recorded"}).
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title={`6. Control findings (${findings.length} No or Partial)`}>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">ID</th>
                <th>Requirement</th>
                <th>Answer</th>
                <th>Question and evidence note</th>
              </tr>
            </thead>
            <tbody>
              {findings.map((q) => {
                const r = project.responses[q.id];
                return (
                  <tr key={q.id} className="border-t border-slate-100 align-top">
                    <td className="py-1 pr-2 font-mono text-xs">{q.id}</td>
                    <td className="pr-2 text-xs whitespace-nowrap">
                      {q.part} {q.reference}
                    </td>
                    <td className="pr-2 text-xs font-semibold">{FINDING_LABEL[r.answer]}</td>
                    <td className="text-xs">
                      {q.text}
                      {r.note && <span className="block text-slate-500">Note: {r.note}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <p className="text-xs text-slate-500">
          Maturity = (Yes + 0.5 × Partial) / applicable answered questions × 100. Risk index R = likelihood × impact on
          ordinal scales and is a ranking aid, not a probability. SL-A values are assessor inputs. This report supports
          audit preparation and is not a conformity assessment or certification against IEC 62443.
        </p>
      </article>
    </div>
  );
}
