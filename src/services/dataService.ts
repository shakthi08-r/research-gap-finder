import {
  DatasetRecord,
  EvidenceType,
  GapEvidence,
  LiteratureNote,
  PaperComparison,
  ProjectPaper,
  ResearchGap,
  ResearchPaper,
  ResearchProject,
  WorkspaceData,
} from '@/types/database';
import { buildIllustrativeDemoBundle } from '@/utils/demoData';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_PREFIX = 'rgf_workspace_v1_';

function emptyWorkspace(): WorkspaceData {
  return {
    projects: [],
    papers: [],
    projectPapers: [],
    notes: [],
    comparisons: [],
    gaps: [],
    gapEvidence: [],
    datasets: [],
  };
}

function readLocalWorkspace(userId: string): WorkspaceData {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return emptyWorkspace();
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    return {
      projects: parsed.projects || [],
      papers: parsed.papers || [],
      projectPapers: parsed.projectPapers || [],
      notes: parsed.notes || [],
      comparisons: parsed.comparisons || [],
      gaps: parsed.gaps || [],
      gapEvidence: parsed.gapEvidence || [],
      datasets: parsed.datasets || [],
    };
  } catch {
    return emptyWorkspace();
  }
}

function writeLocalWorkspace(userId: string, data: WorkspaceData): void {
  localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(data));
}

export const dataService = {
  async fetchWorkspace(userId: string): Promise<WorkspaceData> {
    if (isSupabaseConfigured && supabase) {
      const [
        projectsRes,
        papersRes,
        projectPapersRes,
        notesRes,
        comparisonsRes,
        gapsRes,
        gapEvidenceRes,
        datasetsRes,
      ] = await Promise.all([
        supabase
          .from('research_projects')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
        supabase
          .from('research_papers')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
        supabase.from('project_papers').select('*').eq('user_id', userId),
        supabase
          .from('literature_notes')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('paper_comparisons')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
        supabase
          .from('research_gaps')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
        supabase.from('gap_evidence').select('*').eq('user_id', userId),
        supabase
          .from('dataset_records')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
      ]);

      const firstError = [
        projectsRes.error,
        papersRes.error,
        projectPapersRes.error,
        notesRes.error,
        comparisonsRes.error,
        gapsRes.error,
        gapEvidenceRes.error,
        datasetsRes.error,
      ].find(Boolean);

      if (firstError) {
        throw new Error(firstError.message);
      }

      return {
        projects: (projectsRes.data || []) as ResearchProject[],
        papers: (papersRes.data || []) as ResearchPaper[],
        projectPapers: (projectPapersRes.data || []) as ProjectPaper[],
        notes: (notesRes.data || []) as LiteratureNote[],
        comparisons: (comparisonsRes.data || []) as PaperComparison[],
        gaps: (gapsRes.data || []) as ResearchGap[],
        gapEvidence: (gapEvidenceRes.data || []) as GapEvidence[],
        datasets: (datasetsRes.data || []) as DatasetRecord[],
      };
    }

    return readLocalWorkspace(userId);
  },

  // ---------------------------------------------------------------------------
  // RESEARCH PROJECTS
  // ---------------------------------------------------------------------------
  async createProject(
    userId: string,
    payload: Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>
  ): Promise<ResearchProject> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('research_projects')
        .insert({ ...payload, user_id: userId, is_demo: false })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ResearchProject;
    }

    const ws = readLocalWorkspace(userId);
    const project: ResearchProject = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: userId,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    ws.projects.unshift(project);
    writeLocalWorkspace(userId, ws);
    return project;
  },

  async updateProject(
    userId: string,
    id: string,
    updates: Partial<Omit<ResearchProject, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ): Promise<ResearchProject> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('research_projects')
        .update({ ...updates, updated_at: now })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ResearchProject;
    }

    const ws = readLocalWorkspace(userId);
    const idx = ws.projects.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Project not found.');
    ws.projects[idx] = { ...ws.projects[idx], ...updates, updated_at: now };
    writeLocalWorkspace(userId, ws);
    return ws.projects[idx];
  },

  async deleteProject(userId: string, id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('research_projects')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.projects = ws.projects.filter((p) => p.id !== id);
    ws.projectPapers = ws.projectPapers.filter((pp) => pp.project_id !== id);
    ws.gaps = ws.gaps.map((g) => (g.project_id === id ? { ...g, project_id: null } : g));
    ws.comparisons = ws.comparisons.map((c) =>
      c.project_id === id ? { ...c, project_id: null } : c
    );
    ws.datasets = ws.datasets.map((d) => (d.project_id === id ? { ...d, project_id: null } : d));
    writeLocalWorkspace(userId, ws);
  },

  // ---------------------------------------------------------------------------
  // RESEARCH PAPERS & PROJECT ASSOCIATIONS
  // ---------------------------------------------------------------------------
  async createPaper(
    userId: string,
    payload: Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    projectIds: string[]
  ): Promise<{ paper: ResearchPaper; links: ProjectPaper[] }> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('research_papers')
        .insert({ ...payload, user_id: userId, is_demo: false })
        .select()
        .single();
      if (error) throw new Error(error.message);
      const paper = data as ResearchPaper;

      let links: ProjectPaper[] = [];
      if (projectIds.length > 0) {
        const rows = projectIds.map((project_id) => ({
          user_id: userId,
          project_id,
          paper_id: paper.id,
        }));
        const { data: linkData, error: linkError } = await supabase
          .from('project_papers')
          .insert(rows)
          .select();
        if (linkError) throw new Error(linkError.message);
        links = (linkData || []) as ProjectPaper[];
      }

      return { paper, links };
    }

    const ws = readLocalWorkspace(userId);
    const paper: ResearchPaper = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: userId,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    ws.papers.unshift(paper);
    const links: ProjectPaper[] = projectIds.map((project_id) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id,
      paper_id: paper.id,
      created_at: now,
    }));
    ws.projectPapers.push(...links);
    writeLocalWorkspace(userId, ws);
    return { paper, links };
  },

  async updatePaper(
    userId: string,
    id: string,
    updates: Partial<Omit<ResearchPaper, 'id' | 'user_id' | 'created_at' | 'updated_at'>>,
    projectIds?: string[]
  ): Promise<{ paper: ResearchPaper; links?: ProjectPaper[] }> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('research_papers')
        .update({ ...updates, updated_at: now })
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      const paper = data as ResearchPaper;

      let links: ProjectPaper[] | undefined;
      if (projectIds !== undefined) {
        const { error: delError } = await supabase
          .from('project_papers')
          .delete()
          .eq('paper_id', id)
          .eq('user_id', userId);
        if (delError) throw new Error(delError.message);

        if (projectIds.length > 0) {
          const rows = projectIds.map((project_id) => ({
            user_id: userId,
            project_id,
            paper_id: id,
          }));
          const { data: linkData, error: insError } = await supabase
            .from('project_papers')
            .insert(rows)
            .select();
          if (insError) throw new Error(insError.message);
          links = (linkData || []) as ProjectPaper[];
        } else {
          links = [];
        }
      }

      return { paper, links };
    }

    const ws = readLocalWorkspace(userId);
    const idx = ws.papers.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Paper not found.');
    ws.papers[idx] = { ...ws.papers[idx], ...updates, updated_at: now };

    let links: ProjectPaper[] | undefined;
    if (projectIds !== undefined) {
      ws.projectPapers = ws.projectPapers.filter((pp) => pp.paper_id !== id);
      links = projectIds.map((project_id) => ({
        id: crypto.randomUUID(),
        user_id: userId,
        project_id,
        paper_id: id,
        created_at: now,
      }));
      ws.projectPapers.push(...links);
    }

    writeLocalWorkspace(userId, ws);
    return { paper: ws.papers[idx], links };
  },

  async deletePaper(userId: string, id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('research_papers')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.papers = ws.papers.filter((p) => p.id !== id);
    ws.projectPapers = ws.projectPapers.filter((pp) => pp.paper_id !== id);
    ws.notes = ws.notes.filter((n) => n.paper_id !== id);
    ws.gapEvidence = ws.gapEvidence.filter((ge) => ge.paper_id !== id);
    ws.datasets = ws.datasets.map((d) => (d.paper_id === id ? { ...d, paper_id: null } : d));
    ws.comparisons = ws.comparisons.map((c) => ({
      ...c,
      paper_ids: c.paper_ids.filter((pid) => pid !== id),
    }));
    writeLocalWorkspace(userId, ws);
  },

  async setProjectPapers(userId: string, projectId: string, paperIds: string[]): Promise<ProjectPaper[]> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { error: delError } = await supabase
        .from('project_papers')
        .delete()
        .eq('project_id', projectId)
        .eq('user_id', userId);
      if (delError) throw new Error(delError.message);

      if (paperIds.length === 0) return [];
      const rows = paperIds.map((paper_id) => ({
        user_id: userId,
        project_id: projectId,
        paper_id,
      }));
      const { data, error } = await supabase.from('project_papers').insert(rows).select();
      if (error) throw new Error(error.message);
      return (data || []) as ProjectPaper[];
    }

    const ws = readLocalWorkspace(userId);
    ws.projectPapers = ws.projectPapers.filter((pp) => pp.project_id !== projectId);
    const created: ProjectPaper[] = paperIds.map((paper_id) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: projectId,
      paper_id,
      created_at: now,
    }));
    ws.projectPapers.push(...created);
    writeLocalWorkspace(userId, ws);
    return created;
  },

  // ---------------------------------------------------------------------------
  // LITERATURE NOTES
  // ---------------------------------------------------------------------------
  async addLiteratureNote(
    userId: string,
    payload: Omit<LiteratureNote, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ): Promise<LiteratureNote> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('literature_notes')
        .insert({ ...payload, user_id: userId })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as LiteratureNote;
    }

    const ws = readLocalWorkspace(userId);
    const note: LiteratureNote = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: userId,
      created_at: now,
      updated_at: now,
    };
    ws.notes.unshift(note);
    writeLocalWorkspace(userId, ws);
    return note;
  },

  async deleteLiteratureNote(userId: string, noteId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('literature_notes')
        .delete()
        .eq('id', noteId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.notes = ws.notes.filter((n) => n.id !== noteId);
    writeLocalWorkspace(userId, ws);
  },

  // ---------------------------------------------------------------------------
  // PAPER COMPARISONS
  // ---------------------------------------------------------------------------
  async saveComparison(
    userId: string,
    payload: Omit<PaperComparison, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    existingId?: string
  ): Promise<PaperComparison> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      if (existingId) {
        const { data, error } = await supabase
          .from('paper_comparisons')
          .update({ ...payload, updated_at: now })
          .eq('id', existingId)
          .eq('user_id', userId)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data as PaperComparison;
      }

      const { data, error } = await supabase
        .from('paper_comparisons')
        .insert({ ...payload, user_id: userId, is_demo: false })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as PaperComparison;
    }

    const ws = readLocalWorkspace(userId);
    if (existingId) {
      const idx = ws.comparisons.findIndex((c) => c.id === existingId);
      if (idx !== -1) {
        ws.comparisons[idx] = { ...ws.comparisons[idx], ...payload, updated_at: now };
        writeLocalWorkspace(userId, ws);
        return ws.comparisons[idx];
      }
    }

    const created: PaperComparison = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: userId,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    ws.comparisons.unshift(created);
    writeLocalWorkspace(userId, ws);
    return created;
  },

  async deleteComparison(userId: string, id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('paper_comparisons')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.comparisons = ws.comparisons.filter((c) => c.id !== id);
    writeLocalWorkspace(userId, ws);
  },

  // ---------------------------------------------------------------------------
  // RESEARCH GAPS & GAP EVIDENCE
  // ---------------------------------------------------------------------------
  async saveGap(
    userId: string,
    payload: Omit<ResearchGap, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    evidenceItems: Array<{ paper_id: string; evidence_type: EvidenceType; excerpt: string }>,
    existingId?: string
  ): Promise<{ gap: ResearchGap; evidence: GapEvidence[] }> {
    const now = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      let gap: ResearchGap;
      if (existingId) {
        const { data, error } = await supabase
          .from('research_gaps')
          .update({ ...payload, updated_at: now })
          .eq('id', existingId)
          .eq('user_id', userId)
          .select()
          .single();
        if (error) throw new Error(error.message);
        gap = data as ResearchGap;

        const { error: delErr } = await supabase
          .from('gap_evidence')
          .delete()
          .eq('gap_id', existingId)
          .eq('user_id', userId);
        if (delErr) throw new Error(delErr.message);
      } else {
        const { data, error } = await supabase
          .from('research_gaps')
          .insert({ ...payload, user_id: userId, is_demo: false })
          .select()
          .single();
        if (error) throw new Error(error.message);
        gap = data as ResearchGap;
      }

      let evidence: GapEvidence[] = [];
      if (evidenceItems.length > 0) {
        const rows = evidenceItems.map((item) => ({
          user_id: userId,
          gap_id: gap.id,
          paper_id: item.paper_id,
          evidence_type: item.evidence_type,
          excerpt: item.excerpt,
        }));
        const { data: evData, error: evError } = await supabase
          .from('gap_evidence')
          .insert(rows)
          .select();
        if (evError) throw new Error(evError.message);
        evidence = (evData || []) as GapEvidence[];
      }

      return { gap, evidence };
    }

    const ws = readLocalWorkspace(userId);
    let gap: ResearchGap;
    if (existingId) {
      const idx = ws.gaps.findIndex((g) => g.id === existingId);
      if (idx === -1) throw new Error('Research gap not found.');
      gap = { ...ws.gaps[idx], ...payload, updated_at: now };
      ws.gaps[idx] = gap;
      ws.gapEvidence = ws.gapEvidence.filter((ge) => ge.gap_id !== existingId);
    } else {
      gap = {
        ...payload,
        id: crypto.randomUUID(),
        user_id: userId,
        is_demo: false,
        created_at: now,
        updated_at: now,
      };
      ws.gaps.unshift(gap);
    }

    const evidence: GapEvidence[] = evidenceItems.map((item) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      gap_id: gap.id,
      paper_id: item.paper_id,
      evidence_type: item.evidence_type,
      excerpt: item.excerpt,
      created_at: now,
    }));
    ws.gapEvidence.push(...evidence);
    writeLocalWorkspace(userId, ws);
    return { gap, evidence };
  },

  async deleteGap(userId: string, id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('research_gaps')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.gaps = ws.gaps.filter((g) => g.id !== id);
    ws.gapEvidence = ws.gapEvidence.filter((ge) => ge.gap_id !== id);
    writeLocalWorkspace(userId, ws);
  },

  // ---------------------------------------------------------------------------
  // DATASET RECORDS
  // ---------------------------------------------------------------------------
  async saveDataset(
    userId: string,
    payload: Omit<DatasetRecord, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_demo'>,
    existingId?: string
  ): Promise<DatasetRecord> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured && supabase) {
      if (existingId) {
        const { data, error } = await supabase
          .from('dataset_records')
          .update({ ...payload, updated_at: now })
          .eq('id', existingId)
          .eq('user_id', userId)
          .select()
          .single();
        if (error) throw new Error(error.message);
        return data as DatasetRecord;
      }

      const { data, error } = await supabase
        .from('dataset_records')
        .insert({ ...payload, user_id: userId, is_demo: false })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as DatasetRecord;
    }

    const ws = readLocalWorkspace(userId);
    if (existingId) {
      const idx = ws.datasets.findIndex((d) => d.id === existingId);
      if (idx === -1) throw new Error('Dataset record not found.');
      ws.datasets[idx] = { ...ws.datasets[idx], ...payload, updated_at: now };
      writeLocalWorkspace(userId, ws);
      return ws.datasets[idx];
    }

    const created: DatasetRecord = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: userId,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    ws.datasets.unshift(created);
    writeLocalWorkspace(userId, ws);
    return created;
  },

  async deleteDataset(userId: string, id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('dataset_records')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }

    const ws = readLocalWorkspace(userId);
    ws.datasets = ws.datasets.filter((d) => d.id !== id);
    writeLocalWorkspace(userId, ws);
  },

  // ---------------------------------------------------------------------------
  // ILLUSTRATIVE DEMO DATA MANAGEMENT
  // ---------------------------------------------------------------------------
  async loadIllustrativeDemoData(userId: string): Promise<WorkspaceData> {
    const bundle = buildIllustrativeDemoBundle();

    if (isSupabaseConfigured && supabase) {
      await supabase.from('research_projects').insert(
        bundle.projects.map((p) => ({ ...p, user_id: userId }))
      );
      await supabase.from('research_papers').insert(
        bundle.papers.map((p) => ({ ...p, user_id: userId }))
      );
      await supabase.from('project_papers').insert(
        bundle.projectPapers.map((pp) => ({ ...pp, user_id: userId }))
      );
      await supabase.from('literature_notes').insert(
        bundle.notes.map((n) => ({ ...n, user_id: userId }))
      );
      await supabase.from('paper_comparisons').insert(
        bundle.comparisons.map((c) => ({ ...c, user_id: userId }))
      );
      await supabase.from('research_gaps').insert(
        bundle.gaps.map((g) => ({ ...g, user_id: userId }))
      );
      await supabase.from('gap_evidence').insert(
        bundle.gapEvidence.map((ge) => ({ ...ge, user_id: userId }))
      );
      await supabase.from('dataset_records').insert(
        bundle.datasets.map((d) => ({ ...d, user_id: userId }))
      );
      return this.fetchWorkspace(userId);
    }

    const ws = readLocalWorkspace(userId);
    ws.projects = [...bundle.projects.map((p) => ({ ...p, user_id: userId })), ...ws.projects];
    ws.papers = [...bundle.papers.map((p) => ({ ...p, user_id: userId })), ...ws.papers];
    ws.projectPapers = [
      ...bundle.projectPapers.map((pp) => ({ ...pp, user_id: userId })),
      ...ws.projectPapers,
    ];
    ws.notes = [...bundle.notes.map((n) => ({ ...n, user_id: userId })), ...ws.notes];
    ws.comparisons = [
      ...bundle.comparisons.map((c) => ({ ...c, user_id: userId })),
      ...ws.comparisons,
    ];
    ws.gaps = [...bundle.gaps.map((g) => ({ ...g, user_id: userId })), ...ws.gaps];
    ws.gapEvidence = [
      ...bundle.gapEvidence.map((ge) => ({ ...ge, user_id: userId })),
      ...ws.gapEvidence,
    ];
    ws.datasets = [...bundle.datasets.map((d) => ({ ...d, user_id: userId })), ...ws.datasets];
    writeLocalWorkspace(userId, ws);
    return ws;
  },

  async removeIllustrativeDemoData(userId: string): Promise<WorkspaceData> {
    if (isSupabaseConfigured && supabase) {
      await Promise.all([
        supabase.from('research_gaps').delete().eq('user_id', userId).eq('is_demo', true),
        supabase.from('paper_comparisons').delete().eq('user_id', userId).eq('is_demo', true),
        supabase.from('dataset_records').delete().eq('user_id', userId).eq('is_demo', true),
        supabase.from('research_papers').delete().eq('user_id', userId).eq('is_demo', true),
        supabase.from('research_projects').delete().eq('user_id', userId).eq('is_demo', true),
      ]);
      return this.fetchWorkspace(userId);
    }

    const ws = readLocalWorkspace(userId);
    const demoPaperIds = new Set(ws.papers.filter((p) => p.is_demo).map((p) => p.id));
    const demoProjectIds = new Set(ws.projects.filter((p) => p.is_demo).map((p) => p.id));
    const demoGapIds = new Set(ws.gaps.filter((g) => g.is_demo).map((g) => g.id));

    ws.projects = ws.projects.filter((p) => !p.is_demo);
    ws.papers = ws.papers.filter((p) => !p.is_demo);
    ws.projectPapers = ws.projectPapers.filter(
      (pp) => !demoProjectIds.has(pp.project_id) && !demoPaperIds.has(pp.paper_id)
    );
    ws.notes = ws.notes.filter((n) => !demoPaperIds.has(n.paper_id));
    ws.comparisons = ws.comparisons.filter((c) => !c.is_demo);
    ws.gaps = ws.gaps.filter((g) => !g.is_demo);
    ws.gapEvidence = ws.gapEvidence.filter(
      (ge) => !demoGapIds.has(ge.gap_id) && !demoPaperIds.has(ge.paper_id)
    );
    ws.datasets = ws.datasets.filter((d) => !d.is_demo);

    writeLocalWorkspace(userId, ws);
    return ws;
  },
};
