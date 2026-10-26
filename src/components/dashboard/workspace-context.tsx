"use client";

import * as React from "react";
import { JobDescription } from "@/types/database";
import {
  getJobDescriptionsAction,
  createJobDescriptionAction,
  updateJobDescriptionAction,
  deleteJobDescriptionAction,
  enhanceJobWithAIAction,
  ActionResult,
} from "@/lib/jd-actions";
import { CreateJobDescriptionInput, UpdateJobDescriptionInput } from "@/lib/validation";

interface WorkspaceContextType {
  jobDescriptions: JobDescription[];
  activeJob: JobDescription | null;
  isLoading: boolean;
  error: string | null;
  isDemoMode: boolean;
  setActiveJobId: (id: string | null) => void;
  createJob: (input: CreateJobDescriptionInput) => Promise<ActionResult<JobDescription>>;
  updateJob: (id: string, input: UpdateJobDescriptionInput) => Promise<ActionResult<JobDescription>>;
  deleteJob: (id: string) => Promise<ActionResult>;
  enhanceJobWithAI: (id: string) => Promise<ActionResult<JobDescription>>;
  refreshJobs: () => Promise<void>;
  
  // Modals state
  isCreateModalOpen: boolean;
  setIsCreateModalOpen: (open: boolean) => void;
  editingJD: JobDescription | null;
  setEditingJD: (jd: JobDescription | null) => void;
  deletingJD: JobDescription | null;
  setDeletingJD: (jd: JobDescription | null) => void;
}

const WorkspaceContext = React.createContext<WorkspaceContextType | undefined>(undefined);

// Helper to access storage safely
const getStoredActiveJDId = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("interviewos_active_jd_id");
};

const persistActiveJDId = (id: string | null) => {
  if (typeof window === "undefined") return;
  if (id) {
    localStorage.setItem("interviewos_active_jd_id", id);
    document.cookie = `interviewos_active_jd_id=${id}; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    localStorage.removeItem("interviewos_active_jd_id");
    document.cookie = `interviewos_active_jd_id=; path=/; max-age=0; SameSite=Lax`;
  }
};

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [jobDescriptions, setJobDescriptions] = React.useState<JobDescription[]>([]);
  const [activeJobId, setActiveJobIdState] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = React.useState(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [editingJD, setEditingJD] = React.useState<JobDescription | null>(null);
  const [deletingJD, setDeletingJD] = React.useState<JobDescription | null>(null);

  // Async load function used on initial mount and manual refresh
  const loadJobs = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getJobDescriptionsAction();
      if (res.success && res.data) {
        const loadedList = res.data;
        setJobDescriptions(loadedList);
        setIsDemoMode(Boolean(res.isDemo));

        const storedId = getStoredActiveJDId();
        const found = loadedList.find((j) => j.id === storedId);

        if (found) {
          setActiveJobIdState(found.id);
        } else if (loadedList.length > 0) {
          setActiveJobIdState(loadedList[0].id);
          persistActiveJDId(loadedList[0].id);
        } else {
          setActiveJobIdState(null);
          persistActiveJDId(null);
        }
      } else {
        setError(res.error || "Failed to load job descriptions");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to connect to workspace service");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    getJobDescriptionsAction()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.data) {
          const loadedList = res.data;
          setJobDescriptions(loadedList);
          setIsDemoMode(Boolean(res.isDemo));

          const storedId = getStoredActiveJDId();
          const found = loadedList.find((j) => j.id === storedId);

          if (found) {
            setActiveJobIdState(found.id);
          } else if (loadedList.length > 0) {
            setActiveJobIdState(loadedList[0].id);
            persistActiveJDId(loadedList[0].id);
          } else {
            setActiveJobIdState(null);
            persistActiveJDId(null);
          }
        } else {
          setError(res.error || "Failed to load job descriptions");
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load workspaces");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const activeJob = React.useMemo(() => {
    if (!activeJobId) return jobDescriptions[0] || null;
    return jobDescriptions.find((j) => j.id === activeJobId) || jobDescriptions[0] || null;
  }, [activeJobId, jobDescriptions]);

  const setActiveJobId = (id: string | null) => {
    if (id) {
      const exists = jobDescriptions.some((j) => j.id === id);
      if (exists) {
        setActiveJobIdState(id);
        persistActiveJDId(id);
        return;
      }
    }
    setActiveJobIdState(null);
    persistActiveJDId(null);
  };

  const createJob = async (
    input: CreateJobDescriptionInput
  ): Promise<ActionResult<JobDescription>> => {
    const res = await createJobDescriptionAction(input);
    if (res.success && res.data) {
      const created = res.data;
      setJobDescriptions((prev) => [created, ...prev]);
      setActiveJobIdState(created.id);
      persistActiveJDId(created.id);
      setIsCreateModalOpen(false);
    }
    return res;
  };

  const updateJob = async (
    id: string,
    input: UpdateJobDescriptionInput
  ): Promise<ActionResult<JobDescription>> => {
    const res = await updateJobDescriptionAction(id, input);
    if (res.success && res.data) {
      const updated = res.data;
      setJobDescriptions((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      setEditingJD(null);
    }
    return res;
  };

  const deleteJob = async (id: string): Promise<ActionResult> => {
    const res = await deleteJobDescriptionAction(id);
    if (res.success) {
      const remaining = jobDescriptions.filter((j) => j.id !== id);
      setJobDescriptions(remaining);

      if (activeJobId === id) {
        const nextId = remaining.length > 0 ? remaining[0].id : null;
        setActiveJobIdState(nextId);
        persistActiveJDId(nextId);
      }
      setDeletingJD(null);
    }
    return res;
  };

  const enhanceJobWithAI = async (
    id: string
  ): Promise<ActionResult<JobDescription>> => {
    const res = await enhanceJobWithAIAction(id);
    if (res.success && res.data) {
      const updated = res.data;
      setJobDescriptions((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
    }
    return res;
  };

  return (
    <WorkspaceContext.Provider
      value={{
        jobDescriptions,
        activeJob,
        isLoading,
        error,
        isDemoMode,
        setActiveJobId,
        createJob,
        updateJob,
        deleteJob,
        enhanceJobWithAI,
        refreshJobs: loadJobs,
        isCreateModalOpen,
        setIsCreateModalOpen,
        editingJD,
        setEditingJD,
        deletingJD,
        setDeletingJD,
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
