import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaperFormModal } from '@/components/papers/PaperFormModal';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { PaperStatus, ResearchPaper } from '@/types/database';
import { formatDate, formatDoiUrl, isValidHttpUrl } from '@/utils/formatters';

type SortKey = 'updated_at' | 'title' | 'publication_year';

export const PapersPage: React.FC = () => {
  const { profile } = useAuth();
  const {
    data,
    activeProjectId,
    filteredPapersByActiveProject,
    getPaperProjectIds,
    deletePaper,
  } = useWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPaper, setEditingPaper] = useState<ResearchPaper | null>(null);
  const [defaultProjectIds, setDefaultProjectIds] = useState<string[]>([]);
  const [deletingPaper, setDeletingPaper] = useState<ResearchPaper | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [domainFilter, setDomainFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaperStatus>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const pageSize = profile?.default_page_size || 10;

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      const projParam = searchParams.get('project');
      const initialProj = projParam
        ? [projParam]
        : activeProjectId !== 'all'
        ? [activeProjectId]
        : [];
      setEditingPaper(null);
      setDefaultProjectIds(initialProj);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, activeProjectId, setSearchParams]);

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set(
        filteredPapersByActiveProject
          .map((p) => p.publication_year)
          .filter((y): y is number => y !== null)
      )
    );
    return years.sort((a, b) => b - a);
  }, [filteredPapersByActiveProject]);

  const availableDomains = useMemo(() => {
    return Array.from(
      new Set(
        filteredPapersByActiveProject.map((p) => p.domain.trim()).filter(Boolean)
      )
    ).sort();
  }, [filteredPapersByActiveProject]);

  const processedPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = filteredPapersByActiveProject.filter((p) => {
      if (q) {
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.authors.toLowerCase().includes(q) ||
          p.venue.toLowerCase().includes(q) ||
          p.keywords.some((k) => k.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (yearFilter !== 'all' && String(p.publication_year ?? '') !== yearFilter) {
        return false;
      }
      if (domainFilter !== 'all' && p.domain.trim() !== domainFilter) {
        return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'title') {
        cmp = a.title.localeCompare(b.title);
      } else if (sortBy === 'publication_year') {
        cmp = (a.publication_year ?? 0) - (b.publication_year ?? 0);
      } else {
        cmp = new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [
    filteredPapersByActiveProject,
    searchQuery,
    yearFilter,
    domainFilter,
    statusFilter,
    sortBy,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(processedPapers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedPapers = processedPapers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  useEffect(() => {
    setPage(1);
  }, [searchQuery, yearFilter, domainFilter, statusFilter, activeProjectId, pageSize]);

  const openAddModal = () => {
    setEditingPaper(null);
    setDefaultProjectIds(activeProjectId !== 'all' ? [activeProjectId] : []);
    setModalOpen(true);
  };

  const openEditModal = (paper: ResearchPaper) => {
    setEditingPaper(paper);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingPaper) return;
    setDeleting(true);
    try {
      await deletePaper(deletingPaper.id);
      setDeletingPaper(null);
    } finally {
      setDeleting(false);
    }
  };

  const projectMap = useMemo(
    () => new Map(data.projects.map((p) => [p.id, p.title])),
    [data.projects]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Research Paper Library</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Catalog published literature, methodologies, datasets, findings, and documented
            limitations.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Research Paper
        </Button>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="rounded-md border border-[#DFE5E4] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#929C9B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, author, venue, keyword…"
              className="h-9 w-full rounded border border-[#DFE5E4] bg-[#F7F8F8] pl-8 pr-3 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by publication year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A] md:col-span-2"
          >
            <option value="all">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A] md:col-span-2"
          >
            <option value="all">All Domains</option>
            {availableDomains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by review status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PaperStatus)}
            className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] text-[#202A2A] md:col-span-2"
          >
            <option value="all">All Statuses</option>
            <option value="Not Reviewed">Not Reviewed</option>
            <option value="Under Review">Under Review</option>
            <option value="Analysed">Analysed</option>
          </select>

          <div className="flex items-center gap-1.5 md:col-span-2">
            <select
              aria-label="Sort papers by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 flex-1 rounded border border-[#DFE5E4] bg-white px-2 text-[12px] text-[#202A2A]"
            >
              <option value="updated_at">Date Updated</option>
              <option value="publication_year">Pub. Year</option>
              <option value="title">Title</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
              className="h-9 rounded border border-[#DFE5E4] bg-white px-2.5 text-[11px] font-medium text-[#667575] hover:bg-[#F7F8F8]"
            >
              {sortDir === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>
      </div>

      {/* Paper Table */}
      {filteredPapersByActiveProject.length === 0 ? (
        <EmptyState
          title="No Research Papers in Current Scope"
          description="Add your first research paper with bibliographic details, methodology, dataset characteristics, and limitations."
          action={
            <Button onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Research Paper
            </Button>
          }
        />
      ) : processedPapers.length === 0 ? (
        <EmptyState
          title="No Papers Match Active Filters"
          description="Clear or broaden your search and filter criteria to inspect papers."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchQuery('');
                setYearFilter('all');
                setDomainFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="rounded-md border border-[#DFE5E4] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[11px] uppercase tracking-wide text-[#667575]">
                <tr>
                  <th className="px-4 py-3 font-medium">Paper Title &amp; Authors</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">Domain / Projects</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFE5E4]">
                {paginatedPapers.map((paper) => {
                  const doiUrl = formatDoiUrl(paper.doi);
                  const validUrl = isValidHttpUrl(paper.publication_url)
                    ? paper.publication_url.trim()
                    : null;
                  const linkedProjects = getPaperProjectIds(paper.id)
                    .map((pid) => projectMap.get(pid))
                    .filter((name): name is string => Boolean(name));

                  return (
                    <tr key={paper.id} className="hover:bg-[#F7F8F8]">
                      <td className="max-w-md px-4 py-3">
                        <Link
                          to={`/papers/${paper.id}`}
                          className="font-medium text-[#202A2A] hover:text-[#155E59] hover:underline"
                        >
                          {paper.title}
                        </Link>
                        <p className="mt-0.5 truncate text-[12px] text-[#667575]">
                          {paper.authors || 'Authors not recorded'}
                          {paper.venue ? ` · ${paper.venue}` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-[#202A2A] whitespace-nowrap">
                        {paper.publication_year ?? (
                          <span className="text-[#929C9B]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {paper.domain ? (
                            <Badge tone="neutral">{paper.domain}</Badge>
                          ) : (
                            <span className="text-[12px] text-[#929C9B]">—</span>
                          )}
                          {linkedProjects.slice(0, 1).map((pname) => (
                            <Badge key={pname} tone="teal" className="max-w-[160px] truncate">
                              {pname}
                            </Badge>
                          ))}
                          {linkedProjects.length > 1 && (
                            <Badge tone="outline">+{linkedProjects.length - 1}</Badge>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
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

                      <td className="px-4 py-3 whitespace-nowrap text-[12px]">
                        <div className="flex items-center gap-2">
                          {doiUrl && (
                            <a
                              href={doiUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#155E59] hover:underline"
                            >
                              DOI
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {validUrl && (
                            <a
                              href={validUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#155E59] hover:underline"
                            >
                              URL
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {!doiUrl && !validUrl && (
                            <span className="text-[#929C9B]">—</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[12px] text-[#667575] whitespace-nowrap">
                        {formatDate(paper.updated_at)}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(paper)}
                            aria-label={`Edit ${paper.title}`}
                            className="rounded p-1.5 text-[#667575] hover:bg-white hover:text-[#202A2A]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingPaper(paper)}
                            aria-label={`Delete ${paper.title}`}
                            className="rounded p-1.5 text-[#667575] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFE5E4] px-4 py-3 text-[12px] text-[#667575]">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, processedPapers.length)} of {processedPapers.length}{' '}
              paper{processedPapers.length === 1 ? '' : 's'}
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </Button>
              <span className="px-1 text-[12px] font-medium text-[#202A2A]">
                Page {safePage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <PaperFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingPaper={editingPaper}
        defaultProjectIds={defaultProjectIds}
      />

      <ConfirmDialog
        open={Boolean(deletingPaper)}
        onClose={() => setDeletingPaper(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Research Paper"
        description={`Delete "${deletingPaper?.title}" from your library? This also removes its project links, attached literature notes, and gap evidence links.`}
        confirmLabel="Delete Paper"
        loading={deleting}
      />
    </div>
  );
};
