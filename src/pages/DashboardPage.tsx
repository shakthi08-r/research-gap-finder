import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Database,
  FolderPlus,
  GitCompare,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDate } from '@/utils/formatters';

interface ActivityEntry {
  id: string;
  type: 'Paper' | 'Project' | 'Comparison' | 'Gap';
  title: string;
  detail: string;
  timestamp: string;
  link: string;
}

export const DashboardPage: React.FC = () => {
  const {
    data,
    activeProjectId,
    setActiveProjectId,
    filteredPapersByActiveProject,
    getProjectPaperIds,
    hasDemoData,
    loadDemoData,
    removeDemoData,
    loading,
  } = useWorkspace();
  const navigate = useNavigate();
  const [confirmRemoveDemo, setConfirmRemoveDemo] = useState(false);

  const scopedPapers = filteredPapersByActiveProject;

  const scopedGaps = useMemo(() => {
    if (activeProjectId === 'all') return data.gaps;
    return data.gaps.filter((g) => g.project_id === activeProjectId);
  }, [activeProjectId, data.gaps]);

  const scopedComparisons = useMemo(() => {
    if (activeProjectId === 'all') return data.comparisons;
    return data.comparisons.filter((c) => c.project_id === activeProjectId);
  }, [activeProjectId, data.comparisons]);

  const stats = useMemo(() => {
    const analysedCount = scopedPapers.filter((p) => p.status === 'Analysed').length;
    const underReviewCount = scopedPapers.filter((p) => p.status === 'Under Review').length;
    const notReviewedCount = scopedPapers.filter((p) => p.status === 'Not Reviewed').length;

    let documentedLimitations = 0;
    for (const p of scopedPapers) {
      if (p.author_limitations.trim()) documentedLimitations += 1;
      if (p.researcher_limitations.trim()) documentedLimitations += 1;
    }

    return {
      totalPapers: scopedPapers.length,
      analysedCount,
      underReviewCount,
      notReviewedCount,
      activeProjects: data.projects.length,
      documentedLimitations,
      identifiedGaps: scopedGaps.length,
    };
  }, [scopedPapers, data.projects.length, scopedGaps.length]);

  const progressPct =
    stats.totalPapers > 0 ? Math.round((stats.analysedCount / stats.totalPapers) * 100) : 0;

  const recentActivity = useMemo<ActivityEntry[]>(() => {
    const entries: ActivityEntry[] = [];

    for (const paper of scopedPapers) {
      entries.push({
        id: `paper-${paper.id}`,
        type: 'Paper',
        title: paper.title,
        detail: `Status: ${paper.status}${paper.publication_year ? ` · ${paper.publication_year}` : ''}`,
        timestamp: paper.updated_at,
        link: `/papers/${paper.id}`,
      });
    }

    for (const project of data.projects) {
      if (activeProjectId !== 'all' && project.id !== activeProjectId) continue;
      entries.push({
        id: `project-${project.id}`,
        type: 'Project',
        title: project.title,
        detail: project.domain || 'Research project',
        timestamp: project.updated_at,
        link: `/projects/${project.id}`,
      });
    }

    for (const comp of scopedComparisons) {
      entries.push({
        id: `comp-${comp.id}`,
        type: 'Comparison',
        title: comp.title,
        detail: `${comp.paper_ids.length} papers compared`,
        timestamp: comp.updated_at,
        link: '/compare',
      });
    }

    for (const gap of scopedGaps) {
      entries.push({
        id: `gap-${gap.id}`,
        type: 'Gap',
        title: gap.title,
        detail: `${gap.status} · Confidence: ${gap.confidence_level}`,
        timestamp: gap.updated_at,
        link: '/gaps',
      });
    }

    return entries
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 7);
  }, [scopedPapers, data.projects, activeProjectId, scopedComparisons, scopedGaps]);

  const isWorkspaceEmpty =
    data.projects.length === 0 &&
    data.papers.length === 0 &&
    data.gaps.length === 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Research Dashboard</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Welcome back. Here&apos;s an overview of your research activities.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasDemoData ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmRemoveDemo(true)}
              loading={loading}
            >
              <Trash2 className="h-3.5 w-3.5 text-[#A84444]" />
              Remove Sample Data
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadDemoData()}
              loading={loading}
            >
              <Database className="h-3.5 w-3.5 text-[#155E59]" />
              Load Illustrative Sample Data
            </Button>
          )}
          <Button size="sm" onClick={() => navigate('/papers?action=new')}>
            <Plus className="h-3.5 w-3.5" />
            Add Paper
          </Button>
        </div>
      </div>

      {/* Illustrative Sample Data Notice */}
      {hasDemoData && (
        <div className="flex flex-col justify-between gap-2 rounded-md border border-[#CBE0DC] bg-[#EAF3F1] px-4 py-3 text-[12px] text-[#155E59] sm:flex-row sm:items-center">
          <p>
            <span className="font-semibold">Illustrative Sample Data Active:</span> Records prefixed
            with <code className="font-semibold">[Illustrative Sample]</code> are synthetic
            examples for workflow exploration—not genuine published papers.
          </p>
          <button
            type="button"
            onClick={() => setConfirmRemoveDemo(true)}
            className="shrink-0 font-medium underline hover:text-[#202A2A]"
          >
            Remove sample records
          </button>
        </div>
      )}

      {/* First-time Onboarding Guide */}
      {isWorkspaceEmpty && (
        <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#155E59]">
                Getting Started
              </p>
              <h2 className="mt-1 text-[18px] font-semibold text-[#202A2A]">
                Structured Workflow for Literature &amp; Gap Analysis
              </h2>
              <p className="mt-1 text-[13px] text-[#667575]">
                Your workspace currently contains no records. Follow the five steps below to build a
                traceable literature review, or load clearly labelled illustrative sample records to
                explore all modules.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button onClick={() => navigate('/projects?action=new')}>
                <FolderPlus className="h-4 w-4" />
                Create First Project
              </Button>
              <Button
                variant="secondary"
                onClick={() => void loadDemoData()}
                loading={loading}
              >
                Load Illustrative Demo Data
              </Button>
            </div>
          </div>

          <ol className="mt-5 grid grid-cols-1 gap-3 border-t border-[#DFE5E4] pt-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                step: '1',
                title: 'Create a research project',
                desc: 'Define domain, objective, and research question.',
                to: '/projects?action=new',
              },
              {
                step: '2',
                title: 'Add research papers',
                desc: 'Enter bibliographic details, methods, datasets, and limitations.',
                to: '/papers?action=new',
              },
              {
                step: '3',
                title: 'Complete the literature matrix',
                desc: 'Review structured summaries and export CSV tables.',
                to: '/matrix',
              },
              {
                step: '4',
                title: 'Compare selected papers',
                desc: 'Contrast 2–5 studies side-by-side and record observations.',
                to: '/compare',
              },
              {
                step: '5',
                title: 'Document potential research gaps',
                desc: 'Link supporting evidence and draft future directions.',
                to: '/gaps',
              },
            ].map((item) => (
              <li
                key={item.step}
                className="rounded border border-[#DFE5E4] bg-[#F7F8F8] p-3.5"
              >
                <span className="text-[11px] font-semibold text-[#155E59]">Step {item.step}</span>
                <Link
                  to={item.to}
                  className="mt-1 block text-[13px] font-medium text-[#202A2A] hover:text-[#155E59]"
                >
                  {item.title}
                </Link>
                <p className="mt-1 text-[11px] text-[#667575]">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Four Compact Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
          <p className="text-[12px] font-medium text-[#667575]">Total Papers Analysed</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-[26px] font-semibold text-[#202A2A]">{stats.analysedCount}</span>
            <span className="text-[11px] text-[#667575]">of {stats.totalPapers} added</span>
          </div>
        </div>

        <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
          <p className="text-[12px] font-medium text-[#667575]">Active Research Projects</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-[26px] font-semibold text-[#202A2A]">
              {stats.activeProjects}
            </span>
            <Link to="/projects" className="text-[11px] font-medium text-[#155E59] hover:underline">
              Manage
            </Link>
          </div>
        </div>

        <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
          <p className="text-[12px] font-medium text-[#667575]">Documented Limitations</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-[26px] font-semibold text-[#A84444]">
              {stats.documentedLimitations}
            </span>
            <span className="text-[11px] text-[#667575]">author &amp; observed</span>
          </div>
        </div>

        <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
          <p className="text-[12px] font-medium text-[#667575]">Identified Research Gaps</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-[26px] font-semibold text-[#202A2A]">
              {stats.identifiedGaps}
            </span>
            <Link to="/gaps" className="text-[11px] font-medium text-[#155E59] hover:underline">
              Review
            </Link>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Recent Activity & Research Projects */}
        <div className="space-y-6 lg:col-span-8">
          {/* A. Recent Activity */}
          <section className="rounded-md border border-[#DFE5E4] bg-white">
            <div className="flex items-center justify-between border-b border-[#DFE5E4] px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-[#202A2A]">Recent Activity</h2>
              <span className="text-[11px] text-[#929C9B]">Latest workspace updates</span>
            </div>

            {recentActivity.length === 0 ? (
              <div className="px-5 py-8 text-center text-[13px] text-[#667575]">
                No recorded activity yet. Add a research project or paper to begin tracking updates.
              </div>
            ) : (
              <ul className="divide-y divide-[#DFE5E4]">
                {recentActivity.map((item) => (
                  <li key={item.id} className="px-5 py-3 hover:bg-[#F7F8F8]">
                    <Link to={item.link} className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            tone={
                              item.type === 'Gap'
                                ? 'crimson'
                                : item.type === 'Project'
                                ? 'teal'
                                : 'neutral'
                            }
                          >
                            {item.type}
                          </Badge>
                          <p className="truncate text-[13px] font-medium text-[#202A2A]">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-1 text-[12px] text-[#667575]">{item.detail}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#929C9B]">
                        {formatDate(item.timestamp)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* B. Research Projects */}
          <section className="rounded-md border border-[#DFE5E4] bg-white">
            <div className="flex items-center justify-between border-b border-[#DFE5E4] px-5 py-3.5">
              <h2 className="text-[15px] font-semibold text-[#202A2A]">Research Projects</h2>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#155E59] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.projects.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-[13px] text-[#667575]">No research projects created yet.</p>
                <div className="mt-3">
                  <Button size="sm" onClick={() => navigate('/projects?action=new')}>
                    Create Research Project
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase tracking-wide text-[#667575]">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Project Title</th>
                      <th className="px-4 py-2.5 font-medium">Domain</th>
                      <th className="px-4 py-2.5 font-medium">Papers</th>
                      <th className="px-4 py-2.5 font-medium">Last Updated</th>
                      <th className="px-4 py-2.5 font-medium text-right">Scope</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFE5E4]">
                    {data.projects.map((project) => {
                      const paperCount = getProjectPaperIds(project.id).length;
                      const isActive = activeProjectId === project.id;
                      return (
                        <tr key={project.id} className="hover:bg-[#F7F8F8]">
                          <td className="px-5 py-3 font-medium text-[#202A2A]">
                            <Link
                              to={`/projects/${project.id}`}
                              className="hover:text-[#155E59] hover:underline"
                            >
                              {project.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-[#667575]">
                            {project.domain || <span className="text-[#929C9B]">Unspecified</span>}
                          </td>
                          <td className="px-4 py-3 text-[#202A2A]">{paperCount}</td>
                          <td className="px-4 py-3 text-[12px] text-[#667575]">
                            {formatDate(project.updated_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveProjectId(isActive ? 'all' : project.id)
                              }
                              className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                                isActive
                                  ? 'border-[#155E59] bg-[#EAF3F1] text-[#155E59]'
                                  : 'border-[#DFE5E4] bg-white text-[#667575] hover:text-[#202A2A]'
                              }`}
                            >
                              {isActive ? 'Selected' : 'Filter'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Research Progress & Quick Actions */}
        <div className="space-y-6 lg:col-span-4">
          {/* C. Research Progress */}
          <section className="rounded-md border border-[#DFE5E4] bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#202A2A]">Research Progress</h2>
            <p className="mt-1 text-[12px] text-[#667575]">
              Papers analysed relative to total papers added
              {activeProjectId !== 'all' ? ' in the selected project' : ''}.
            </p>

            <div className="mt-4">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-medium text-[#202A2A]">
                  {stats.analysedCount} / {stats.totalPapers} papers analysed
                </span>
                <span className="font-semibold text-[#155E59]">{progressPct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[#EAF3F1]">
                <div
                  className="h-full bg-[#155E59] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-[#DFE5E4] pt-4 text-[12px]">
              <div className="flex items-center justify-between">
                <dt className="text-[#667575]">Analysed</dt>
                <dd className="font-medium text-[#155E59]">{stats.analysedCount}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#667575]">Under Review</dt>
                <dd className="font-medium text-[#202A2A]">{stats.underReviewCount}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#667575]">Not Reviewed</dt>
                <dd className="font-medium text-[#929C9B]">{stats.notReviewedCount}</dd>
              </div>
            </dl>
          </section>

          {/* D. Quick Actions */}
          <section className="rounded-md border border-[#DFE5E4] bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#202A2A]">Quick Actions</h2>
            <div className="mt-3.5 space-y-2">
              <button
                type="button"
                onClick={() => navigate('/papers?action=new')}
                className="flex w-full items-center justify-between rounded border border-[#DFE5E4] bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-[#202A2A] hover:border-[#155E59] hover:bg-[#EAF3F1]/50 hover:text-[#155E59]"
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-[#155E59]" />
                  Add New Paper
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/projects?action=new')}
                className="flex w-full items-center justify-between rounded border border-[#DFE5E4] bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-[#202A2A] hover:border-[#155E59] hover:bg-[#EAF3F1]/50 hover:text-[#155E59]"
              >
                <span className="flex items-center gap-2.5">
                  <FolderPlus className="h-4 w-4 text-[#155E59]" />
                  Create Research Project
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/compare')}
                className="flex w-full items-center justify-between rounded border border-[#DFE5E4] bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-[#202A2A] hover:border-[#155E59] hover:bg-[#EAF3F1]/50 hover:text-[#155E59]"
              >
                <span className="flex items-center gap-2.5">
                  <GitCompare className="h-4 w-4 text-[#155E59]" />
                  Compare Papers
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/gaps?action=new')}
                className="flex w-full items-center justify-between rounded border border-[#DFE5E4] bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-[#202A2A] hover:border-[#A84444] hover:bg-[#F8EEEE]/60 hover:text-[#A84444]"
              >
                <span className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-[#A84444]" />
                  Document Research Gap
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemoveDemo}
        onClose={() => setConfirmRemoveDemo(false)}
        onConfirm={async () => {
          await removeDemoData();
          setConfirmRemoveDemo(false);
        }}
        title="Remove Illustrative Sample Data"
        description="This removes all synthetic sample projects, papers, comparisons, datasets, and research gaps marked as illustrative demos. Any research records you created manually will remain untouched."
        confirmLabel="Remove Sample Data"
        loading={loading}
      />
    </div>
  );
};
