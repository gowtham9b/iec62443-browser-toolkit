import { useMemo } from "react";
import { Card, MaturityBar, Notice } from "../components/ui";
import { maturityByCsfCategory, maturityByCsfFunction } from "../lib/csf";
import { formatPct } from "../lib/scoring";
import { useProject } from "../state/project";

export function Mapping() {
  const { project, questions } = useProject();
  const functions = useMemo(() => maturityByCsfFunction(questions, project.responses), [questions, project.responses]);
  const categories = useMemo(() => maturityByCsfCategory(questions, project.responses), [questions, project.responses]);

  return (
    <div className="space-y-4">
      <Notice>
        Each question is tagged with one or more NIST Cybersecurity Framework 2.0 categories. The crosswalk helps OT
        and enterprise teams talk about the same control themes. It is a navigation aid, not a claim that IEC 62443 and
        the CSF are equivalent, and questions mapped to several categories count toward each of them.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {functions.map((f) => (
          <div key={f.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <div className="text-xs font-medium text-slate-500 uppercase">
              {f.id} · {f.name}
            </div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{formatPct(f.maturity)}</div>
            <div className="mb-2 text-xs text-slate-500">{f.total} questions</div>
            <MaturityBar value={f.maturity} />
          </div>
        ))}
      </div>

      <Card title="IEC 62443 questions by CSF 2.0 category">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1">Category</th>
                <th className="text-right">Questions</th>
                <th className="w-48 pl-4">Maturity</th>
                <th className="pl-4">Mapped question IDs</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 align-top">
                  <td className="py-1.5">
                    <span className="font-mono text-xs font-semibold">{c.id}</span> {c.name}
                  </td>
                  <td className="text-right tabular-nums">{c.total}</td>
                  <td className="pl-4">
                    <div className="flex items-center gap-2">
                      <MaturityBar value={c.maturity} />
                      <span className="w-12 text-right tabular-nums">{formatPct(c.maturity)}</span>
                    </div>
                  </td>
                  <td className="pl-4 font-mono text-xs text-slate-500">{c.questionIds.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
