import { useRef, useState } from "react";
import { download, projectJson, responsesCsv, risksCsv, slugify, zonesCsv } from "../lib/exports";
import { createEmptyProject, parseProject } from "../lib/project";
import { pilotProject, QUESTION_SET, useProject } from "../state/project";
import { Button, Notice } from "./ui";

export function ProjectActions({ showCsv = false }: { showCsv?: boolean }) {
  const { project, questions, replace } = useProject();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: "info" | "warn"; text: string } | null>(null);
  const base = slugify(project.meta.name);

  const confirmReplace = (what: string) =>
    window.confirm(`${what} will replace the current project in this browser. Export it first if you need to keep it. Continue?`);

  const importFile = async (file: File) => {
    try {
      const imported = parseProject(JSON.parse(await file.text()));
      if (!confirmReplace(`Importing "${file.name}"`)) return;
      replace(imported);
      setMessage({ tone: "info", text: `Imported ${file.name}.` });
    } catch (error) {
      setMessage({ tone: "warn", text: error instanceof Error ? error.message : String(error) });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() => confirmReplace("Loading the pilot project") && replace(pilotProject())}
        >
          Load pilot project
        </Button>
        <Button onClick={() => confirmReplace("Starting a new project") && replace(createEmptyProject(QUESTION_SET.version))}>
          New project
        </Button>
        <Button onClick={() => fileInput.current?.click()}>Import JSON</Button>
        <Button onClick={() => download(`${base}.project.json`, projectJson(project), "application/json")}>
          Export JSON
        </Button>
        {showCsv && (
          <>
            <Button onClick={() => download(`${base}-responses.csv`, responsesCsv(project, questions), "text/csv")}>
              Responses CSV
            </Button>
            <Button onClick={() => download(`${base}-zones.csv`, zonesCsv(project), "text/csv")}>Zones CSV</Button>
            <Button onClick={() => download(`${base}-risks.csv`, risksCsv(project), "text/csv")}>Risks CSV</Button>
          </>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = "";
          }}
        />
      </div>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </div>
  );
}
