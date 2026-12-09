import { useMemo, useState } from "react";
import { BAND_STYLES, BandBadge, Button, Card, Field, Select, TextArea, TextInput } from "../components/ui";
import { newId } from "../lib/project";
import { heatMap, rankRisks, RATINGS, RISK_BANDS, riskBand, riskScore } from "../lib/scoring";
import type { Rating, Risk, RiskStatus } from "../lib/types";
import { useProject } from "../state/project";

export function Risks() {
  const { project, update } = useProject();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const ranked = useMemo(() => rankRisks(project.risks), [project.risks]);
  const open = project.risks.filter((r) => r.status === "open");
  const grid = heatMap(open);
  const zoneName = new Map(project.zones.map((z) => [z.id, z.name]));
  const selected = project.risks.find((r) => r.id === selectedId);

  const setRisk = (id: string, patch: Partial<Risk>) =>
    update((p) => ({ ...p, risks: p.risks.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  const addRisk = () => {
    const risk: Risk = {
      id: newId("R"),
      hazard: "New hazard",
      asset: "",
      threat: "",
      vulnerability: "",
      zoneId: project.zones[0]?.id ?? "",
      likelihood: 3,
      impact: 3,
      mitigation: "",
      status: "open",
    };
    update((p) => ({ ...p, risks: [...p.risks, risk] }));
    setSelectedId(risk.id);
  };

  const removeRisk = (risk: Risk) => {
    if (!window.confirm(`Delete "${risk.hazard}"?`)) return;
    update((p) => ({ ...p, risks: p.risks.filter((r) => r.id !== risk.id) }));
    setSelectedId(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          title="Risk register"
          className="lg:col-span-2"
          actions={
            <Button variant="primary" onClick={addRisk}>
              Add risk
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="py-1">Hazard</th>
                  <th>Zone</th>
                  <th className="text-right">L</th>
                  <th className="text-right">I</th>
                  <th className="text-right">R</th>
                  <th className="pl-3">Band</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${
                      r.id === selectedId ? "bg-indigo-50" : ""
                    } ${r.status === "mitigated" ? "text-slate-400" : ""}`}
                  >
                    <td className="py-1.5">{r.hazard}</td>
                    <td>{zoneName.get(r.zoneId) ?? "–"}</td>
                    <td className="text-right tabular-nums">{r.likelihood}</td>
                    <td className="text-right tabular-nums">{r.impact}</td>
                    <td className="text-right font-semibold tabular-nums">{riskScore(r)}</td>
                    <td className="pl-3">
                      <BandBadge band={riskBand(riskScore(r))} />
                    </td>
                    <td className="capitalize">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ranked.length === 0 && <p className="py-4 text-sm text-slate-500">No risks recorded.</p>}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            R = likelihood × impact on ordinal 1–5 scales. Critical 15–25, High 8–14, Medium 4–7, Low 1–3. R is a
            ranking index, not a probability or loss estimate. Mitigated entries stay visible but are not counted as
            open priorities.
          </p>
        </Card>

        <Card title="Heat map (open risks)">
          <div className="flex gap-2">
            <div className="flex rotate-180 items-center justify-center text-xs text-slate-500 [writing-mode:vertical-rl]">
              Likelihood
            </div>
            <div className="flex-1">
              <div className="grid grid-cols-[1.5rem_repeat(5,1fr)] gap-1 text-xs">
                {[5, 4, 3, 2, 1].map((l) => (
                  <div key={l} className="contents">
                    <div className="flex items-center justify-center text-slate-500">{l}</div>
                    {[1, 2, 3, 4, 5].map((i) => {
                      const count = grid[l - 1][i - 1];
                      return (
                        <div
                          key={i}
                          title={`L${l} × I${i} = ${l * i}`}
                          className={`flex aspect-square items-center justify-center rounded font-semibold ${
                            BAND_STYLES[riskBand(l * i)]
                          } ${count ? "" : "opacity-25"}`}
                        >
                          {count || ""}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div />
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="text-center text-slate-500">
                    {i}
                  </div>
                ))}
              </div>
              <div className="mt-1 text-center text-xs text-slate-500">Impact</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {RISK_BANDS.map((b) => (
              <span key={b} className="flex items-center gap-1">
                <BandBadge band={b} /> {open.filter((r) => riskBand(riskScore(r)) === b).length}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {selected && (
        <Card
          title={`Edit: ${selected.hazard}`}
          actions={
            <>
              <Button variant="danger" onClick={() => removeRisk(selected)}>
                Delete
              </Button>
              <Button onClick={() => setSelectedId(null)}>Close</Button>
            </>
          }
        >
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Hazard">
              <TextInput value={selected.hazard} onChange={(e) => setRisk(selected.id, { hazard: e.target.value })} />
            </Field>
            <Field label="Asset">
              <TextInput value={selected.asset} onChange={(e) => setRisk(selected.id, { asset: e.target.value })} />
            </Field>
            <Field label="Zone">
              <Select value={selected.zoneId} onChange={(e) => setRisk(selected.id, { zoneId: e.target.value })}>
                <option value="">Unassigned</option>
                {project.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Threat">
              <TextArea value={selected.threat} onChange={(e) => setRisk(selected.id, { threat: e.target.value })} />
            </Field>
            <Field label="Vulnerability">
              <TextArea
                value={selected.vulnerability}
                onChange={(e) => setRisk(selected.id, { vulnerability: e.target.value })}
              />
            </Field>
            <Field label="Mitigation">
              <TextArea value={selected.mitigation} onChange={(e) => setRisk(selected.id, { mitigation: e.target.value })} />
            </Field>
            <Field label="Likelihood (1–5)">
              <Select
                value={selected.likelihood}
                onChange={(e) => setRisk(selected.id, { likelihood: Number(e.target.value) as Rating })}
              >
                {RATINGS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </Field>
            <Field label="Impact (1–5)">
              <Select
                value={selected.impact}
                onChange={(e) => setRisk(selected.id, { impact: Number(e.target.value) as Rating })}
              >
                {RATINGS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select
                value={selected.status}
                onChange={(e) => setRisk(selected.id, { status: e.target.value as RiskStatus })}
              >
                <option value="open">Open</option>
                <option value="mitigated">Mitigated</option>
              </Select>
            </Field>
          </div>
        </Card>
      )}
    </div>
  );
}
