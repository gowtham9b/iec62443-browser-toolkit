import { Button, Card, GapBadge, Notice, Select, TextArea, TextInput } from "../components/ui";
import { newId, purdueTemplate } from "../lib/project";
import { slGap } from "../lib/scoring";
import type { SecurityLevel, Zone } from "../lib/types";
import { useProject } from "../state/project";

const LEVELS: SecurityLevel[] = [0, 1, 2, 3, 4];

export function Zones() {
  const { project, update } = useProject();

  const setZone = (id: string, patch: Partial<Zone>) =>
    update((p) => ({ ...p, zones: p.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) }));

  const addZone = () =>
    update((p) => ({
      ...p,
      zones: [...p.zones, { id: newId("zone"), name: "New zone", level: "", assets: "", slT: 2, slA: 1, conduits: "" }],
    }));

  const removeZone = (zone: Zone) => {
    const linked = project.risks.filter((r) => r.zoneId === zone.id).length;
    const warning = linked ? ` ${linked} risk entr${linked === 1 ? "y" : "ies"} will be unassigned.` : "";
    if (!window.confirm(`Delete zone "${zone.name}"?${warning}`)) return;
    update((p) => ({
      ...p,
      zones: p.zones.filter((z) => z.id !== zone.id),
      risks: p.risks.map((r) => (r.zoneId === zone.id ? { ...r, zoneId: "" } : r)),
    }));
  };

  const loadTemplate = () => {
    if (project.zones.length && !window.confirm("Replace the current zones with the Purdue reference template?")) return;
    const zones = purdueTemplate();
    const ids = new Set(zones.map((z) => z.id));
    update((p) => ({ ...p, zones, risks: p.risks.map((r) => (ids.has(r.zoneId) ? r : { ...r, zoneId: "" })) }));
  };

  return (
    <div className="space-y-4">
      <Card
        title="Zone model"
        actions={
          <>
            <Button onClick={loadTemplate}>Purdue reference template</Button>
            <Button variant="primary" onClick={addZone}>
              Add zone
            </Button>
          </>
        }
      >
        {project.zones.length === 0 ? (
          <p className="text-sm text-slate-500">No zones yet. Start from the Purdue reference template or add zones.</p>
        ) : (
          <div className="space-y-1.5">
            {project.zones.map((z) => {
              const gap = slGap(z);
              return (
                <div
                  key={z.id}
                  className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                    gap > 0 ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <span>
                    <span className="font-semibold">{z.level && `${z.level} – `}{z.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{z.conduits}</span>
                  </span>
                  <span className="flex items-center gap-3 tabular-nums">
                    SL-T {z.slT} / SL-A {z.slA}
                    <GapBadge gap={gap} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {project.zones.length > 0 && (
        <Card title="Zones and conduits">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="w-40 py-1">Name</th>
                  <th className="w-20">Level</th>
                  <th>Assets</th>
                  <th className="w-20">SL-T</th>
                  <th className="w-20">SL-A</th>
                  <th className="w-14 text-center">Gap</th>
                  <th>Conduits</th>
                  <th className="w-16" />
                </tr>
              </thead>
              <tbody>
                {project.zones.map((z) => (
                  <tr key={z.id} className="border-t border-slate-100 align-top">
                    <td className="py-1.5 pr-2">
                      <TextInput value={z.name} onChange={(e) => setZone(z.id, { name: e.target.value })} />
                    </td>
                    <td className="pr-2">
                      <TextInput value={z.level} onChange={(e) => setZone(z.id, { level: e.target.value })} />
                    </td>
                    <td className="pr-2">
                      <TextArea value={z.assets} onChange={(e) => setZone(z.id, { assets: e.target.value })} />
                    </td>
                    <td className="pr-2">
                      <Select value={z.slT} onChange={(e) => setZone(z.id, { slT: Number(e.target.value) as SecurityLevel })}>
                        {LEVELS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="pr-2">
                      <Select value={z.slA} onChange={(e) => setZone(z.id, { slA: Number(e.target.value) as SecurityLevel })}>
                        {LEVELS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="pt-2 text-center">
                      <GapBadge gap={slGap(z)} />
                    </td>
                    <td className="pr-2">
                      <TextArea value={z.conduits} onChange={(e) => setZone(z.id, { conduits: e.target.value })} />
                    </td>
                    <td>
                      <Button variant="danger" onClick={() => removeZone(z)}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <Notice>
              Gap = SL-T − SL-A. A positive gap flags the zone for review. A zero gap means the recorded values match;
              it does not prove that every requirement for that level is met. SL-A must be substantiated through
              configuration review and testing. Conduits are recorded as text and are not validated against firewall
              rules.
            </Notice>
          </div>
        </Card>
      )}
    </div>
  );
}
