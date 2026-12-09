import { useEffect, useState } from "react";
import { Notice } from "./components/ui";
import { Compliance } from "./pages/Compliance";
import { Dashboard } from "./pages/Dashboard";
import { Mapping } from "./pages/Mapping";
import { Report } from "./pages/Report";
import { Risks } from "./pages/Risks";
import { SlEstimator } from "./pages/SlEstimator";
import { Zones } from "./pages/Zones";
import { QUESTION_SET, useProject } from "./state/project";

const PAGES = [
  { id: "dashboard", label: "Dashboard", component: Dashboard },
  { id: "compliance", label: "Compliance", component: Compliance },
  { id: "sl-estimator", label: "SL estimator", component: SlEstimator },
  { id: "zones", label: "Zones & conduits", component: Zones },
  { id: "risks", label: "Risk register", component: Risks },
  { id: "mapping", label: "Framework mapping", component: Mapping },
  { id: "report", label: "Report", component: Report },
] as const;

type PageId = (typeof PAGES)[number]["id"];

function currentPage(): PageId {
  const id = window.location.hash.replace(/^#\/?/, "");
  return PAGES.some((p) => p.id === id) ? (id as PageId) : "dashboard";
}

export function App() {
  const { project, storageError } = useProject();
  const [page, setPage] = useState<PageId>(currentPage);

  useEffect(() => {
    const onHashChange = () => setPage(currentPage());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const Page = PAGES.find((p) => p.id === page)!.component;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="text-base font-semibold">IEC 62443 Browser Toolkit</div>
            <div className="text-xs text-slate-500">{project.meta.name}</div>
          </div>
          <nav className="flex flex-wrap gap-1">
            {PAGES.map((p) => (
              <a
                key={p.id}
                href={`#/${p.id}`}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  p.id === page ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {p.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 print:max-w-none print:p-0">
        {storageError && <Notice tone="warn">{storageError}</Notice>}
        {project.questionSetVersion !== QUESTION_SET.version && (
          <Notice tone="warn">
            This project was created with question set {project.questionSetVersion}; the app uses{" "}
            {QUESTION_SET.version}. Responses are matched by question ID.
          </Notice>
        )}
        <Page />
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500 print:hidden">
        Runs entirely in this browser; the project is kept in local storage and leaves the machine only when you export
        it. Question wording paraphrases IEC 62443 requirement topics and is not the normative text. This is an
        assessment aid, not a conformity assessment or certification.
      </footer>
    </div>
  );
}
