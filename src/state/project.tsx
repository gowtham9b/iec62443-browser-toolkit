import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import pilot from "../../pilot/assembly-line-2.project.json";
import questionSet from "../data/questions.json";
import { createEmptyProject, parseProject } from "../lib/project";
import type { Project, Question, QuestionSet } from "../lib/types";

export const QUESTION_SET = questionSet as unknown as QuestionSet;

const STORAGE_KEY = "iec62443-toolkit:project:v1";

export function pilotProject(): Project {
  return parseProject(structuredClone(pilot));
}

function loadStored(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseProject(JSON.parse(raw));
  } catch (error) {
    console.warn("Ignoring unreadable stored project", error);
  }
  return createEmptyProject(QUESTION_SET.version);
}

interface ProjectContextValue {
  project: Project;
  questions: Question[];
  storageError: string | null;
  update: (recipe: (project: Project) => Project) => void;
  replace: (project: Project) => void;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [project, setProject] = useState<Project>(loadStored);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
      setStorageError(null);
    } catch (error) {
      setStorageError(`Changes could not be saved to browser storage: ${String(error)}. Export the project to keep it.`);
    }
  }, [project]);

  const update = useCallback((recipe: (project: Project) => Project) => {
    setProject((current) => {
      const next = recipe(current);
      return { ...next, meta: { ...next.meta, updatedAt: new Date().toISOString() } };
    });
  }, []);

  const value = useMemo(
    () => ({ project, questions: QUESTION_SET.questions, storageError, update, replace: setProject }),
    [project, storageError, update],
  );
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject(): ProjectContextValue {
  const context = useContext(ProjectContext);
  if (!context) throw new Error("useProject must be used inside ProjectProvider");
  return context;
}
