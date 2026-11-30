import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileBarChart2, Link2, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDate } from '@/utils/formatters';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    data,
    activeProjectId,
    setActiveProjectId,
    getProjectPaperIds,
    setProjectPapers,
  } = useWorkspace();

  const project = data.projects.find((p) => p.id === id);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>([]);
  const [savingLinks, setSavingLinks] = useState(false);

  const associatedPaperIds = useMemo(
    () => (project ? getProjectPaperIds(project.id) : []),
    [project, getProjectPaperIds]
  );

  const associatedPapers = useMemo(() => {
    const idSet = new Set(associatedPaperIds);
    return data.papers.filter((p) => idSet.has(p.id));
  }, [data.papers, associatedPaperIds]);

  const projectGaps = useMemo(
    () => (project ? data.gaps.filter((g) => g.project_id === project.id) : []),
    [project, data.gaps]
  );

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#155E59] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Research Projects
        </Link>
        <EmptyState
          title="Project Not Found"
          description="The requested research project does not exist or may have been deleted."
        />
      </div>
    );
  }

  const openAssociateModal = () => {
    setSelectedPaperIds(associatedPaperIds);
    setLinkModalOpen(true);
  };

  const togglePaperSelection = (paperId: string) => {
    setSelectedPaperIds((prev) =>
      prev.includes(paperId) ? prev.filter((item) => item !== paperId) : [...prev, paperId]
    );
  };

  const handleSaveAssociations = async () => {
    setSavingLinks(true);
    try {
      await setProjectPapers(project.id, selectedPaperIds);
      setLinkModalOpen(false);
    } finally {
      setSavingLinks(false);
    }
  };

  const isActive = activeProjectId === project.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#155E59] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Research Projects
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setActiveProjectId(isActive ? 'all' : project.id)}
          >
            {isActive ? 'Active Project Scope' : 'Set as Active Project'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setActiveProjectId(project.id);
              navigate('/reports');
            }}
          >
            <FileBarChart2 className="h-3.5 w-3.5" />
            Generate Report
          </Button>
          <Button size="sm" onClick={openAssociateModal}>
            <Link2 className="h-3.5 w-3.5" />
            Associate Papers
          </Button>
        </div>
      </div>

      {/* Project Header & Metadata */}
      <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
        <div className="flex flex-wrap items-center gap-2">
          {project.domain && <Badge tone="teal">{project.domain}</Badge>}
          {project.is_demo && <Badge tone="neutral">Illustrative Sample</Badge>}
          <span className="text-[12px] text-[#929C9B]">
            Created {formatDate(project.created_at)} · Last modified {formatDate(project.updated_at)}
          </span>
        </div>

        <h1 className="mt-2.5 text-[24px] font-semibold text-[#202A2A]">{project.title}</h1>

        <dl className="mt-5 grid grid-cols-1 gap-5 border-t border-[#DFE5E4] pt-5 md:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
              Research Topic
            </dt>
            <dd className="mt-1 text-[13px] text-[#202A2A]">
              {project.topic || <span className="text-[#929C9B]">Not specified</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
              Research Objective
            </dt>
            <dd className="mt-1 text-[13px] text-[#202A2A]">
              {project.objective || <span className="text-[#929C9B]">Not specified</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
              Research Question
            </dt>
            <dd className="mt-1 text-[13px] text-[#202A2A]">
              {project.research_question || <span className="text-[#929C9B]">Not specified</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
              Description
            </dt>
            <dd className="mt-1 text-[13px] text-[#202A2A]">
              {project.description || <span className="text-[#929C9B]">Not specified</span>}
            </dd>
          </div>
        </dl>
      </div>

      {/* Associated Papers */}
      <section className="rounded-md border border-[#DFE5E4] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE5E4] px-5 py-3.5">
          <h2 className="text-[16px] font-semibold text-[#202A2A]">
            Associated Research Papers ({associatedPapers.length})
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={openAssociateModal}>
              Manage Paper Links
            </Button>
            <Button size="sm" onClick={() => navigate(`/papers?action=new&project=${project.id}`)}>
              <Plus className="h-3.5 w-3.5" />
              Add Paper
            </Button>
          </div>
        </div>

        {associatedPapers.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px] text-[#667575]">
            No papers are currently associated with this project.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase tracking-wide text-[#667575]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Paper Title</th>
                  <th className="px-4 py-2.5 font-medium">Year</th>
                  <th className="px-4 py-2.5 font-medium">Methodology</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE5E4]">
                {associatedPapers.map((paper) => (
                  <tr key={paper.id} className="hover:bg-[#F7F8F8]">
                    <td className="px-5 py-3">
                      <Link
                        to={`/papers/${paper.id}`}
                        className="font-medium text-[#202A2A] hover:text-[#155E59] hover:underline"
                      >
                        {paper.title}
                      </Link>
                      {paper.authors && (
                        <p className="mt-0.5 text-[12px] text-[#667575]">{paper.authors}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#667575]">{paper.publication_year ?? '—'}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-[#667575]">
                      {paper.methodology || <span className="text-[#929C9B]">Not recorded</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          paper.status === 'Analysed'
                            ? 'teal'
                            : paper.status === 'Under Review'
                            ? 'outline'
                            : 'neutral'
                        }
                      >
                        {paper.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Linked Research Gaps */}
      <section className="rounded-md border border-[#DFE5E4] bg-white">
        <div className="flex items-center justify-between border-b border-[#DFE5E4] px-5 py-3.5">
          <h2 className="text-[16px] font-semibold text-[#202A2A]">
            Project Research Gaps ({projectGaps.length})
          </h2>
          <Link to="/gaps" className="text-[12px] font-medium text-[#155E59] hover:underline">
            Manage Gaps
          </Link>
        </div>

        {projectGaps.length === 0 ? (
          <div className="px-5 py-6 text-center text-[13px] text-[#667575]">
            No research gaps linked to this project yet.
          </div>
        ) : (
          <ul className="divide-y divide-[#DFE5E4]">
            {projectGaps.map((gap) => (
              <li key={gap.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-medium text-[#202A2A]">{gap.title}</p>
                  <div className="flex items-center gap-2">
                    <Badge tone="crimson">{gap.status}</Badge>
                    <Badge tone="neutral">Confidence: {gap.confidence_level}</Badge>
                  </div>
                </div>
                {gap.description && (
                  <p className="mt-1 text-[13px] text-[#667575]">{gap.description}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Associate Papers Modal */}
      <Modal
        open={linkModalOpen}
        onClose={() => setLinkModalOpen(false)}
        title="Associate Papers with Project"
        subtitle="Select which papers from your library belong to this research project."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLinkModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAssociations} loading={savingLinks}>
              Save Associations ({selectedPaperIds.length})
            </Button>
          </>
        }
      >
        {data.papers.length === 0 ? (
          <p className="text-[13px] text-[#667575]">
            Your Paper Library is empty. Add papers first to associate them with this project.
          </p>
        ) : (
          <div className="divide-y divide-[#DFE5E4] rounded border border-[#DFE5E4]">
            {data.papers.map((paper) => {
              const checked = selectedPaperIds.includes(paper.id);
              return (
                <label
                  key={paper.id}
                  className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-[#F7F8F8]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePaperSelection(paper.id)}
                    className="mt-1 h-4 w-4 rounded border-[#DFE5E4] accent-[#155E59]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[#202A2A]">{paper.title}</p>
                    <p className="text-[12px] text-[#667575]">
                      {paper.authors || 'Authors not recorded'}
                      {paper.publication_year ? ` · ${paper.publication_year}` : ''}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
};
