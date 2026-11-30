import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DatasetRecord,
  EvidenceType,
  LiteratureNote,
  PaperComparison,
  ResearchGap,
  ResearchPaper,
  ResearchProject,
  WorkspaceData,
  WorkspaceNotification,
} from '@/types/database';
import { dataService } from '@/services/dataService';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface WorkspaceContextValue {
  data: WorkspaceData;
  loading: boolean;
  error: string | null;
  activeProjectId: string; // 'all' or project UUID
  setActiveProjectId: (id: string) => void;
  hasDemoData: boolean;
  notifications: WorkspaceNotification[];
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  refreshWorkspace: () => Promise<void>;

  // Helpers
  getProjectPaperIds: (projectId: string) => string[];
  getPaperProjectIds: (paperId: string) => string[];
  filteredPapersByActiveProject: ResearchPaper[];

  // CRUD actions
  createProject: (
    payload: Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>
  ) => Promise<ResearchProject>;
  updateProject: (
    id: string,
    updates: Partial<Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ) => Promise<ResearchProject>;
  deleteProject: (id: string) => Promise<void>;

  createPaper: (
    payload: Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    projectIds: string[]
  ) => Promise<ResearchPaper>;
  updatePaper: (
    id: string,
    updates: Partial<Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at'>>,
    projectIds?: string[]
  ) => Promise<ResearchPaper>;
  deletePaper: (id: string) => Promise<void>;
  setProjectPapers: (projectId: string, paperIds: string[]) => Promise<void>;

  addLiteratureNote: (
    payload: Omit<LiteratureNote, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => Promise<void>;
  deleteLiteratureNote: (noteId: string) => Promise<void>;

  saveComparison: (
    payload: Omit<PaperComparison, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    existingId?: string
  ) => Promise<PaperComparison>;
  deleteComparison: (id: string) => Promise<void>;

  saveGap: (
    payload: Omit<ResearchGap, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    evidenceItems: Array<{ paper_id: string; evidence_type: EvidenceType; excerpt: string }>,
    existingId?: string
  ) => Promise<ResearchGap>;
  deleteGap: (id: string) => Promise<void>;

  saveDataset: (
    payload: Omit<DatasetRecord, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    existingId?: string
  ) => Promise<DatasetRecord>;
  deleteDataset: (id: string) => Promise<void>;

  loadDemoData: () => Promise<void>;
  removeDemoData: () => Promise<void>;
}

const emptyData: WorkspaceData = {
  projects: [],
  papers: [],
  projectPapers: [],
  notes: [],
  comparisons: [],
  gaps: [],
  gapEvidence: [],
  datasets: [],
};

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [data, setData] = useState<WorkspaceData>(emptyData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string>('all');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, type, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const refreshWorkspace = useCallback(async () => {
    if (!user) {
      setData(emptyData);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const ws = await dataService.fetchWorkspace(user.id);
      setData(ws);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load workspace data.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void refreshWorkspace();
    } else {
      setData(emptyData);
      setActiveProjectId('all');
    }
  }, [user, refreshWorkspace]);

  // Reset active project if it was deleted
  useEffect(() => {
    if (
      activeProjectId !== 'all' &&
      !data.projects.some((p) => p.id === activeProjectId)
    ) {
      setActiveProjectId('all');
    }
  }, [activeProjectId, data.projects]);

  const getProjectPaperIds = useCallback(
    (projectId: string) =>
      data.projectPapers
        .filter((pp) => pp.project_id === projectId)
        .map((pp) => pp.paper_id),
    [data.projectPapers]
  );

  const getPaperProjectIds = useCallback(
    (paperId: string) =>
      data.projectPapers
        .filter((pp) => pp.paper_id === paperId)
        .map((pp) => pp.project_id),
    [data.projectPapers]
  );

  const filteredPapersByActiveProject = useMemo(() => {
    if (activeProjectId === 'all') return data.papers;
    const ids = new Set(getProjectPaperIds(activeProjectId));
    return data.papers.filter((p) => ids.has(p.id));
  }, [activeProjectId, data.papers, getProjectPaperIds]);

  const hasDemoData = useMemo(
    () =>
      data.projects.some((p) => p.is_demo) ||
      data.papers.some((p) => p.is_demo) ||
      data.gaps.some((g) => g.is_demo) ||
      data.datasets.some((d) => d.is_demo),
    [data]
  );

  const notifications = useMemo<WorkspaceNotification[]>(() => {
    const items: WorkspaceNotification[] = [];
    const gapsWithoutEvidence = data.gaps.filter(
      (g) => !data.gapEvidence.some((ev) => ev.gap_id === g.id)
    );
    if (gapsWithoutEvidence.length > 0) {
      items.push({
        id: 'gaps-unverified',
        title: `${gapsWithoutEvidence.length} research gap${gapsWithoutEvidence.length > 1 ? 's' : ''} lack supporting papers`,
        description: 'Link supporting papers and documented limitations to preserve traceability.',
        severity: 'warning',
        link: '/gaps',
      });
    }

    const unreviewedPapers = data.papers.filter((p) => p.status === 'Not Reviewed');
    if (unreviewedPapers.length > 0) {
      items.push({
        id: 'papers-unreviewed',
        title: `${unreviewedPapers.length} paper${unreviewedPapers.length > 1 ? 's' : ''} marked Not Reviewed`,
        description: 'Complete methodology and limitation fields to populate the Literature Matrix.',
        severity: 'info',
        link: '/papers',
      });
    }

    if (hasDemoData) {
      items.push({
        id: 'demo-active',
        title: 'Illustrative sample data is loaded',
        description: 'Sample entries are clearly labelled and can be removed at any time from Dashboard or Settings.',
        severity: 'info',
        link: '/settings',
      });
    }

    return items;
  }, [data.gaps, data.gapEvidence, data.papers, hasDemoData]);

  // CRUD wrappers
  const createProject = useCallback(
    async (
      payload: Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const created = await dataService.createProject(user.id, payload);
      setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }));
      notify('success', 'Research project created.');
      return created;
    },
    [user, notify]
  );

  const updateProject = useCallback(
    async (
      id: string,
      updates: Partial<Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const updated = await dataService.updateProject(user.id, id, updates);
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? updated : p)),
      }));
      notify('success', 'Research project updated.');
      return updated;
    },
    [user, notify]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deleteProject(user.id, id);
      setData((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        projectPapers: prev.projectPapers.filter((pp) => pp.project_id !== id),
        gaps: prev.gaps.map((g) => (g.project_id === id ? { ...g, project_id: null } : g)),
        comparisons: prev.comparisons.map((c) =>
          c.project_id === id ? { ...c, project_id: null } : c
        ),
        datasets: prev.datasets.map((d) =>
          d.project_id === id ? { ...d, project_id: null } : d
        ),
      }));
      notify('success', 'Research project deleted.');
    },
    [user, notify]
  );

  const createPaper = useCallback(
    async (
      payload: Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
      projectIds: string[]
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const { paper, links } = await dataService.createPaper(user.id, payload, projectIds);
      setData((prev) => ({
        ...prev,
        papers: [paper, ...prev.papers],
        projectPapers: [...prev.projectPapers, ...links],
      }));
      notify('success', 'Research paper added to library.');
      return paper;
    },
    [user, notify]
  );

  const updatePaper = useCallback(
    async (
      id: string,
      updates: Partial<Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at'>>,
      projectIds?: string[]
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const { paper, links } = await dataService.updatePaper(user.id, id, updates, projectIds);
      setData((prev) => ({
        ...prev,
        papers: prev.papers.map((p) => (p.id === id ? paper : p)),
        projectPapers:
          links !== undefined
            ? [...prev.projectPapers.filter((pp) => pp.paper_id !== id), ...links]
            : prev.projectPapers,
      }));
      notify('success', 'Research paper updated.');
      return paper;
    },
    [user, notify]
  );

  const deletePaper = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deletePaper(user.id, id);
      setData((prev) => ({
        ...prev,
        papers: prev.papers.filter((p) => p.id !== id),
        projectPapers: prev.projectPapers.filter((pp) => pp.paper_id !== id),
        notes: prev.notes.filter((n) => n.paper_id !== id),
        gapEvidence: prev.gapEvidence.filter((ge) => ge.paper_id !== id),
        datasets: prev.datasets.map((d) => (d.paper_id === id ? { ...d, paper_id: null } : d)),
        comparisons: prev.comparisons.map((c) => ({
          ...c,
          paper_ids: c.paper_ids.filter((pid) => pid !== id),
        })),
      }));
      notify('success', 'Research paper removed.');
    },
    [user, notify]
  );

  const setProjectPapers = useCallback(
    async (projectId: string, paperIds: string[]) => {
      if (!user) throw new Error('Not authenticated.');
      const links = await dataService.setProjectPapers(user.id, projectId, paperIds);
      setData((prev) => ({
        ...prev,
        projectPapers: [
          ...prev.projectPapers.filter((pp) => pp.project_id !== projectId),
          ...links,
        ],
      }));
      notify('success', 'Project paper associations updated.');
    },
    [user, notify]
  );

  const addLiteratureNote = useCallback(
    async (payload: Omit<LiteratureNote, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('Not authenticated.');
      const note = await dataService.addLiteratureNote(user.id, payload);
      setData((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
      notify('success', 'Research note added.');
    },
    [user, notify]
  );

  const deleteLiteratureNote = useCallback(
    async (noteId: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deleteLiteratureNote(user.id, noteId);
      setData((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== noteId) }));
      notify('success', 'Note removed.');
    },
    [user, notify]
  );

  const saveComparison = useCallback(
    async (
      payload: Omit<PaperComparison, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
      existingId?: string
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const saved = await dataService.saveComparison(user.id, payload, existingId);
      setData((prev) => ({
        ...prev,
        comparisons: existingId
          ? prev.comparisons.map((c) => (c.id === existingId ? saved : c))
          : [saved, ...prev.comparisons],
      }));
      notify('success', existingId ? 'Comparison updated.' : 'Comparison saved.');
      return saved;
    },
    [user, notify]
  );

  const deleteComparison = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deleteComparison(user.id, id);
      setData((prev) => ({ ...prev, comparisons: prev.comparisons.filter((c) => c.id !== id) }));
      notify('success', 'Saved comparison deleted.');
    },
    [user, notify]
  );

  const saveGap = useCallback(
    async (
      payload: Omit<ResearchGap, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
      evidenceItems: Array<{ paper_id: string; evidence_type: EvidenceType; excerpt: string }>,
      existingId?: string
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const { gap, evidence } = await dataService.saveGap(
        user.id,
        payload,
        evidenceItems,
        existingId
      );
      setData((prev) => ({
        ...prev,
        gaps: existingId
          ? prev.gaps.map((g) => (g.id === existingId ? gap : g))
          : [gap, ...prev.gaps],
        gapEvidence: [
          ...prev.gapEvidence.filter((ge) => ge.gap_id !== gap.id),
          ...evidence,
        ],
      }));
      notify('success', existingId ? 'Research gap updated.' : 'Research gap documented.');
      return gap;
    },
    [user, notify]
  );

  const deleteGap = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deleteGap(user.id, id);
      setData((prev) => ({
        ...prev,
        gaps: prev.gaps.filter((g) => g.id !== id),
        gapEvidence: prev.gapEvidence.filter((ge) => ge.gap_id !== id),
      }));
      notify('success', 'Research gap deleted.');
    },
    [user, notify]
  );

  const saveDataset = useCallback(
    async (
      payload: Omit<DatasetRecord, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
      existingId?: string
    ) => {
      if (!user) throw new Error('Not authenticated.');
      const saved = await dataService.saveDataset(user.id, payload, existingId);
      setData((prev) => ({
        ...prev,
        datasets: existingId
          ? prev.datasets.map((d) => (d.id === existingId ? saved : d))
          : [saved, ...prev.datasets],
      }));
      notify('success', existingId ? 'Dataset record updated.' : 'Dataset record added.');
      return saved;
    },
    [user, notify]
  );

  const deleteDataset = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Not authenticated.');
      await dataService.deleteDataset(user.id, id);
      setData((prev) => ({ ...prev, datasets: prev.datasets.filter((d) => d.id !== id) }));
      notify('success', 'Dataset record removed.');
    },
    [user, notify]
  );

  const loadDemoData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const ws = await dataService.loadIllustrativeDemoData(user.id);
      setData(ws);
      notify(
        'info',
        'Illustrative sample records loaded. These are synthetic examples and can be removed at any time.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load sample data.');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  const removeDemoData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const ws = await dataService.removeIllustrativeDemoData(user.id);
      setData(ws);
      notify('success', 'Illustrative sample data removed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to remove sample data.');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  return (
    <WorkspaceContext.Provider
      value={{
        data,
        loading,
        error,
        activeProjectId,
        setActiveProjectId,
        hasDemoData,
        notifications,
        toasts,
        notify,
        dismissToast,
        refreshWorkspace,
        getProjectPaperIds,
        getPaperProjectIds,
        filteredPapersByActiveProject,
        createProject,
        updateProject,
        deleteProject,
        createPaper,
        updatePaper,
        deletePaper,
        setProjectPapers,
        addLiteratureNote,
        deleteLiteratureNote,
        saveComparison,
        deleteComparison,
        saveGap,
        deleteGap,
        saveDataset,
        deleteDataset,
        loadDemoData,
        removeDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
