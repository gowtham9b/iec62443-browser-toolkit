import { useMemo, useState } from "react";
import { Card, MaturityBar, TextArea, TextInput } from "../components/ui";
import { formatPct, GROUPS, maturity, maturityByGroup } from "../lib/scoring";
import type { Answer, GroupId } from "../lib/types";
import { useProject } from "../state/project";

const ANSWER_OPTIONS: { value: Answer; label: string; active: string }[] = [
  { value: "yes", label: "Yes", active: "bg-emerald-600 text-white border-emerald-600" },
  { value: "partial", label: "Partial", active: "bg-amber-400 text-slate-900 border-amber-400" },
  { value: "no", label: "No", active: "bg-red-600 text-white border-red-600" },
  { value: "na", label: "N/A", active: "bg-slate-500 text-white border-slate-500" },
];

export function Compliance() {
  const { project, questions, update } = useProject();
  const [group, setGroup] = useState<GroupId | "all">("all");
  const [search, setSearch] = useState("");
  const [unansweredOnly, setUnansweredOnly] = useState(false);

  const groupStats = useMemo(() => maturityByGroup(questions, project.responses), [questions, project.responses]);
  const overall = useMemo(() => maturity(questions, project.responses), [questions, project.responses]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter(
      (q) =>
        (group === "all" || q.group === group) &&
        (!unansweredOnly || !project.responses[q.id]) &&
        (!term || `${q.id} ${q.part} ${q.reference} ${q.topic} ${q.text}`.toLowerCase().includes(term)),
    );
  }, [questions, group, search, unansweredOnly, project.responses]);

  const setAnswer = (id: string, answer: Answer) =>
    update((p) => {
      const responses = { ...p.responses };
      if (responses[id]?.answer === answer) delete responses[id];
      else responses[id] = { answer, note: responses[id]?.note ?? "" };
      return { ...p, responses };
    });

  const setNote = (id: string, note: string) =>
    update((p) => ({ ...p, responses: { ...p.responses, [id]: { ...p.responses[id], note } } }));

  const tab = (id: GroupId | "all", label: string, value: number | null, count: number) => (
    <button
      key={id}
      type="button"
      onClick={() => setGroup(id)}
      className={`rounded-md border px-3 py-2 text-left text-sm ${
        group === id ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50"
      }`}
    >
      <div className="font-medium">{label}</div>
      <div className="text-xs text-slate-500">
        {count} questions · {formatPct(value)}
      </div>
    </button>
  );

  return (
    <div className="space-y-4">
      <Card title="Control review">
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {tab("all", "All groups", overall.maturity, overall.total)}
          {GROUPS.map((g) => {
            const stats = groupStats.find((s) => s.id === g.id)!;
            return tab(g.id, g.label, stats.maturity, stats.total);
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="min-w-64 flex-1">
            <TextInput placeholder="Search ID, requirement or text" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={unansweredOnly} onChange={(e) => setUnansweredOnly(e.target.checked)} />
            Unanswered only
          </label>
          <span className="text-xs text-slate-500">
            Maturity = (Yes + 0.5 × Partial) / applicable answered × 100. N/A and unanswered are excluded.
          </span>
        </div>
      </Card>

      <div className="space-y-2">
        {visible.map((q) => {
          const response = project.responses[q.id];
          return (
            <div key={q.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-700">{q.id}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                      {q.part} · {q.reference}
                    </span>
                    <span className="text-slate-400">{q.topic}</span>
                  </div>
                  <p className="mt-1 text-sm">{q.text}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {ANSWER_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setAnswer(q.id, o.value)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                        response?.answer === o.value ? o.active : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              {response && (
                <div className="mt-2">
                  <TextArea
                    placeholder="Evidence note: documents reviewed, interviews, configuration checked"
                    value={response.note}
                    onChange={(e) => setNote(q.id, e.target.value)}
                  />
                </div>
              )}
            </div>
          );
        })}
        {visible.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No questions match.</p>}
      </div>

      <Card title="Group maturity">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groupStats.map((g) => (
            <div key={g.id}>
              <div className="flex justify-between text-sm">
                <span>{g.label}</span>
                <span className="tabular-nums">{formatPct(g.maturity)}</span>
              </div>
              <MaturityBar value={g.maturity} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
