"use client";

import * as React from "react";
import { JobDescription } from "@/types/database";
import { INITIAL_MOCK_JDS } from "@/lib/mock-data";

interface WorkspaceContextType {
  jobDescriptions: JobDescription[];
  activeJob: JobDescription | null;
  setActiveJobId: (id: string | null) => void;
  addJobDescription: (newJob: Omit<JobDescription, "id" | "created_at" | "updated_at">) => void;
  deleteJobDescription: (id: string) => void;
  isCreateModalOpen: boolean;
  setIsCreateModalOpen: (open: boolean) => void;
}

const WorkspaceContext = React.createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({
  children,
  initialJDs = INITIAL_MOCK_JDS,
}: {
  children: React.ReactNode;
  initialJDs?: JobDescription[];
}) {
  const [jobDescriptions, setJobDescriptions] = React.useState<JobDescription[]>(initialJDs);
  const [activeJobId, setActiveJobIdState] = React.useState<string | null>(
    initialJDs.length > 0 ? initialJDs[0].id : null
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);

  const activeJob = React.useMemo(() => {
    if (!activeJobId) return jobDescriptions[0] || null;
    return jobDescriptions.find((j) => j.id === activeJobId) || jobDescriptions[0] || null;
  }, [activeJobId, jobDescriptions]);

  const setActiveJobId = (id: string | null) => {
    setActiveJobIdState(id);
  };

  const addJobDescription = (data: Omit<JobDescription, "id" | "created_at" | "updated_at">) => {
    const newJD: JobDescription = {
      ...data,
      id: `jd-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setJobDescriptions((prev) => [newJD, ...prev]);
    setActiveJobIdState(newJD.id);
  };

  const deleteJobDescription = (id: string) => {
    setJobDescriptions((prev) => prev.filter((j) => j.id !== id));
    if (activeJobId === id) {
      const remaining = jobDescriptions.filter((j) => j.id !== id);
      setActiveJobIdState(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        jobDescriptions,
        activeJob,
        setActiveJobId,
        addJobDescription,
        deleteJobDescription,
        isCreateModalOpen,
        setIsCreateModalOpen,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = React.useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
