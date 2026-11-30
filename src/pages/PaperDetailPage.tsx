import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { inputBaseClass } from '@/components/ui/FormField';
import { PaperFormModal } from '@/components/papers/PaperFormModal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { NoteCategory } from '@/types/database';
import { formatDate, formatDoiUrl, isValidHttpUrl } from '@/utils/formatters';

const FieldBlock: React.FC<{ label: string; value: string | number | null | undefined }> = ({
  label,
  value,
}) => (
  <div>
    <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">{label}</dt>
    <dd className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-[#202A2A]">
      {value !== null && value !== undefined && String(value).trim() !== '' ? (
        value
      ) : (
        <span className="text-[#929C9B]">Not documented</span>
      )}
    </dd>
  </div>
);

export const PaperDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    data,
    getPaperProjectIds,
    deletePaper,
    addLiteratureNote,
    deleteLiteratureNote,
  } = useWorkspace();

  const paper = data.papers.find((p) => p.id === id);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('General');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const linkedProjects = useMemo(() => {
    if (!paper) return [];
    const ids = new Set(getPaperProjectIds(paper.id));
    return data.projects.filter((p) => ids.has(p.id));
  }, [paper, getPaperProjectIds, data.projects]);

  const paperNotes = useMemo(
    () => (paper ? data.notes.filter((n) => n.paper_id === paper.id) : []),
    [paper, data.notes]
  );

  const linkedGaps = useMemo(() => {
    if (!paper) return [];
    const gapIds = new Set(
      data.gapEvidence.filter((ge) => ge.paper_id === paper.id).map((ge) => ge.gap_id)
    );
    return data.gaps.filter((g) => gapIds.has(g.id));
  }, [paper, data.gapEvidence, data.gaps]);

  if (!paper) {
    return (
      <div className="space-y-4">
        <Link
          to="/papers"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#155E59] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Paper Library
        </Link>
        <EmptyState
          title="Paper Not Found"
          description="The requested research paper record could not be located."
        />
      </div>
    );
  }

  const doiUrl = formatDoiUrl(paper.doi);
  const pubUrl = isValidHttpUrl(paper.publication_url) ? paper.publication_url.trim() : null;

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setSavingNote(true);
    try {
      await addLiteratureNote({
        paper_id: paper.id,
        category: noteCategory,
        content: noteContent.trim(),
      });
      setNoteContent('');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/papers"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#155E59] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Paper Library
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Edit2 className="h-3.5 w-3.5" />
            Edit Paper
          </Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Header Card */}
      <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
        <div className="flex flex-wrap items-center gap-2">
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
          {paper.domain && <Badge tone="neutral">{paper.domain}</Badge>}
          {paper.is_demo && <Badge tone="neutral">Illustrative Sample</Badge>}
          <span className="text-[12px] text-[#929C9B]">
            Updated {formatDate(paper.updated_at)}
          </span>
        </div>

        <h1 className="mt-2.5 text-[24px] font-semibold leading-snug text-[#202A2A]">
          {paper.title}
        </h1>
        <p className="mt-1.5 text-[13px] text-[#667575]">
          {paper.authors || 'Authors not recorded'}
          {paper.venue ? ` · ${paper.venue}` : ''}
          {paper.publication_year ? ` (${paper.publication_year})` : ''}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-[12px]">
          {paper.doi && (
            <span className="text-[#667575]">
              DOI:{' '}
              {doiUrl ? (
                <a
                  href={doiUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#155E59] hover:underline"
                >
                  {paper.doi}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-[#202A2A]">{paper.doi}</span>
              )}
            </span>
          )}
          {pubUrl && (
            <a
              href={pubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#155E59] hover:underline"
            >
              Publication Link
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {paper.keywords.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {paper.keywords.map((kw) => (
              <Badge key={kw} tone="outline">
                {kw}
              </Badge>
            ))}
          </div>
        )}

        {linkedProjects.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#DFE5E4] pt-3.5 text-[12px]">
            <span className="font-medium text-[#667575]">Projects:</span>
            {linkedProjects.map((proj) => (
              <Link
                key={proj.id}
                to={`/projects/${proj.id}`}
                className="rounded border border-[#CBE0DC] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-medium text-[#155E59] hover:underline"
              >
                {proj.title}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Structured Detail Sections */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* General & Findings */}
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4">
          <h2 className="border-b border-[#DFE5E4] pb-2 text-[15px] font-semibold text-[#202A2A]">
            Objective, Abstract &amp; Reported Findings
          </h2>
          <dl className="space-y-4">
            <FieldBlock label="Research Objective" value={paper.research_objective} />
            <FieldBlock label="Abstract" value={paper.abstract} />
            <FieldBlock label="Main Findings" value={paper.main_findings} />
            <FieldBlock label="Reported Results" value={paper.reported_results} />
            <FieldBlock label="Performance Metrics" value={paper.performance_metrics} />
            <FieldBlock label="Author-Stated Future Work" value={paper.future_work} />
          </dl>
        </section>

        {/* Methodology & Dataset */}
        <div className="space-y-6">
          <section className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#DFE5E4] pb-2 text-[15px] font-semibold text-[#202A2A]">
              Methodology
            </h2>
            <dl className="space-y-4">
              <FieldBlock label="Research Methodology" value={paper.methodology} />
              <FieldBlock label="Algorithms / Models" value={paper.algorithms_models} />
              <FieldBlock label="Experimental Approach" value={paper.experimental_approach} />
              <FieldBlock label="Evaluation Metrics" value={paper.evaluation_metrics} />
            </dl>
          </section>

          <section className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#DFE5E4] pb-2 text-[15px] font-semibold text-[#202A2A]">
              Dataset Characteristics
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldBlock label="Dataset Name" value={paper.dataset_name} />
              <FieldBlock label="Dataset Source" value={paper.dataset_source} />
              <FieldBlock label="Dataset Size" value={paper.dataset_size} />
              <FieldBlock label="Participants / Subjects" value={paper.num_participants} />
              <FieldBlock label="Data / Signal Type" value={paper.data_type} />
              <FieldBlock label="Availability" value={paper.dataset_availability} />
              <FieldBlock label="Preprocessing" value={paper.preprocessing_approach} />
              <FieldBlock label="Collection Conditions" value={paper.data_collection_conditions} />
            </dl>
          </section>
        </div>
      </div>

      {/* Limitations: Explicit Source vs Researcher Separation */}
      <section className="rounded-md border border-[#E7CFCF] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7CFCF] pb-2.5">
          <h2 className="text-[15px] font-semibold text-[#A84444]">
            Documented Limitations &amp; Unresolved Problems
          </h2>
          <span className="text-[11px] text-[#667575]">
            Source claims are kept distinct from researcher critique
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded border border-[#E7CFCF] bg-[#F8EEEE]/50 p-3.5">
            <FieldBlock
              label="1. Author-Reported Limitations (Source)"
              value={paper.author_limitations}
            />
          </div>
          <div className="rounded border border-[#DFE5E4] bg-[#F7F8F8] p-3.5">
            <FieldBlock
              label="2. Researcher-Observed Limitations"
              value={paper.researcher_limitations}
            />
          </div>
          <div className="rounded border border-[#DFE5E4] bg-[#F7F8F8] p-3.5">
            <FieldBlock label="3. Unresolved Problems" value={paper.unresolved_problems} />
          </div>
        </dl>
      </section>

      {/* Researcher Notes & Structured Literature Notes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-md border border-[#DFE5E4] bg-white p-5 lg:col-span-7">
          <h2 className="border-b border-[#DFE5E4] pb-2 text-[15px] font-semibold text-[#202A2A]">
            Structured Literature Notes ({paperNotes.length})
          </h2>

          <form onSubmit={handleAddNote} className="mt-4 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Note category"
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value as NoteCategory)}
                className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A]"
              >
                <option value="General">General</option>
                <option value="Methodology">Methodology</option>
                <option value="Dataset">Dataset</option>
                <option value="Limitation">Limitation</option>
                <option value="Findings">Findings</option>
              </select>
              <input
                type="text"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Add a dated reading note or critical observation…"
                className={`${inputBaseClass} flex-1`}
              />
              <Button type="submit" size="sm" loading={savingNote}>
                <Plus className="h-3.5 w-3.5" />
                Add Note
              </Button>
            </div>
          </form>

          {paperNotes.length === 0 ? (
            <p className="mt-4 text-[12px] text-[#667575]">No dated literature notes yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#DFE5E4] border-t border-[#DFE5E4]">
              {paperNotes.map((note) => (
                <li key={note.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={note.category === 'Limitation' ? 'crimson' : 'teal'}>
                        {note.category}
                      </Badge>
                      <span className="text-[11px] text-[#929C9B]">
                        {formatDate(note.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[#202A2A]">{note.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteLiteratureNote(note.id)}
                    aria-label="Delete note"
                    className="rounded p-1 text-[#929C9B] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-md border border-[#DFE5E4] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#DFE5E4] pb-2 text-[15px] font-semibold text-[#202A2A]">
              Personal Notes &amp; Relevance
            </h2>
            <dl className="space-y-4">
              <FieldBlock label="Project Relevance" value={paper.project_relevance} />
              <FieldBlock label="Personal Notes" value={paper.personal_notes} />
            </dl>
          </div>

          <div className="rounded-md border border-[#DFE5E4] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#DFE5E4] pb-2">
              <h2 className="text-[15px] font-semibold text-[#202A2A]">
                Linked Research Gaps ({linkedGaps.length})
              </h2>
              <Link to="/gaps" className="text-[12px] font-medium text-[#155E59] hover:underline">
                View all
              </Link>
            </div>
            {linkedGaps.length === 0 ? (
              <p className="mt-3 text-[12px] text-[#667575]">
                This paper is not yet linked as supporting evidence for a research gap.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {linkedGaps.map((g) => (
                  <li
                    key={g.id}
                    className="rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 py-2"
                  >
                    <p className="text-[13px] font-medium text-[#202A2A]">{g.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#A84444]">{g.status}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <PaperFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingPaper={paper}
      />

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deletePaper(paper.id);
          navigate('/papers');
        }}
        title="Delete Research Paper"
        description={`Permanently delete "${paper.title}" and its associated notes and evidence links?`}
        confirmLabel="Delete Paper"
      />
    </div>
  );
};
