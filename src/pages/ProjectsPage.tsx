import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit2, FolderPlus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { Modal } from '@/components/ui/Modal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { ResearchProject } from '@/types/database';
import { formatDate } from '@/utils/formatters';

const projectSchema = z.object({
  title: z.string().min(2, 'Project title is required.'),
  domain: z.string().optional(),
  topic: z.string().optional(),
  objective: z.string().optional(),
  research_question: z.string().optional(),
  description: z.string().optional(),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

export const ProjectsPage: React.FC = () => {
  const {
    data,
    activeProjectId,
    setActiveProjectId,
    getProjectPaperIds,
    createProject,
    updateProject,
    deleteProject,
  } = useWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ResearchProject | null>(null);
  const [deletingProject, setDeletingProject] = useState<ResearchProject | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const openCreateModal = () => {
    setEditingProject(null);
    reset({
      title: '',
      domain: '',
      topic: '',
      objective: '',
      research_question: '',
      description: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (project: ResearchProject) => {
    setEditingProject(project);
    reset({
      title: project.title,
      domain: project.domain,
      topic: project.topic,
      objective: project.objective,
      research_question: project.research_question,
      description: project.description,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: ProjectFormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        title: values.title.trim(),
        domain: values.domain?.trim() || '',
        topic: values.topic?.trim() || '',
        objective: values.objective?.trim() || '',
        research_question: values.research_question?.trim() || '',
        description: values.description?.trim() || '',
      };

      if (editingProject) {
        await updateProject(editingProject.id, payload);
      } else {
        await createProject(payload);
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProject) return;
    setSubmitting(true);
    try {
      await deleteProject(deletingProject.id);
      setDeletingProject(null);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProjects = data.projects.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.domain.toLowerCase().includes(q) ||
      p.topic.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold text-[#202A2A]">Research Projects</h1>
          <p className="mt-1 text-[13px] text-[#667575]">
            Organize literature reviews, research objectives, and associated studies by project.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <FolderPlus className="h-4 w-4" />
          New Research Project
        </Button>
      </div>

      {/* Filter Bar */}
      {data.projects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#DFE5E4] bg-white px-4 py-3">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter projects by title, domain, or topic…"
            className="h-8 w-full max-w-sm rounded border border-[#DFE5E4] bg-[#F7F8F8] px-3 text-[13px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
          />
          <span className="text-[12px] text-[#667575]">
            Showing {filteredProjects.length} of {data.projects.length} project
            {data.projects.length === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {/* Project Grid */}
      {data.projects.length === 0 ? (
        <EmptyState
          title="No Research Projects Yet"
          description="Create a research project to define your research objective, formulate a research question, and associate relevant papers."
          action={
            <Button onClick={openCreateModal}>
              <FolderPlus className="h-4 w-4" />
              Create First Project
            </Button>
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title="No Matching Projects"
          description="Adjust your search filter to view your projects."
          action={
            <Button variant="secondary" onClick={() => setSearchTerm('')}>
              Clear Search
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredProjects.map((project) => {
            const paperIds = getProjectPaperIds(project.id);
            const gapCount = data.gaps.filter((g) => g.project_id === project.id).length;
            const isSelected = activeProjectId === project.id;

            return (
              <div
                key={project.id}
                className={`flex flex-col justify-between rounded-md border bg-white p-5 ${
                  isSelected ? 'border-[#155E59]' : 'border-[#DFE5E4]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {project.domain && <Badge tone="teal">{project.domain}</Badge>}
                        {project.is_demo && <Badge tone="neutral">Illustrative Sample</Badge>}
                        {isSelected && <Badge tone="outline">Active Scope</Badge>}
                      </div>
                      <Link
                        to={`/projects/${project.id}`}
                        className="mt-2 block text-[16px] font-semibold text-[#202A2A] hover:text-[#155E59] hover:underline"
                      >
                        {project.title}
                      </Link>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        aria-label={`Edit ${project.title}`}
                        className="rounded p-1.5 text-[#667575] hover:bg-[#F7F8F8] hover:text-[#202A2A]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        aria-label={`Delete ${project.title}`}
                        className="rounded p-1.5 text-[#667575] hover:bg-[#F8EEEE] hover:text-[#A84444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {project.topic && (
                    <p className="mt-2 text-[12px] font-medium text-[#667575]">
                      Topic: <span className="font-normal text-[#202A2A]">{project.topic}</span>
                    </p>
                  )}

                  {project.objective && (
                    <p className="mt-2 line-clamp-2 text-[13px] text-[#667575]">
                      {project.objective}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFE5E4] pt-3.5">
                  <div className="flex items-center gap-4 text-[12px] text-[#667575]">
                    <span>
                      <strong className="font-semibold text-[#202A2A]">{paperIds.length}</strong>{' '}
                      paper{paperIds.length === 1 ? '' : 's'}
                    </span>
                    <span>
                      <strong className="font-semibold text-[#202A2A]">{gapCount}</strong> gap
                      {gapCount === 1 ? '' : 's'}
                    </span>
                    <span>Updated {formatDate(project.updated_at)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveProjectId(isSelected ? 'all' : project.id)}
                    >
                      {isSelected ? 'Clear Scope' : 'Set Active'}
                    </Button>
                    <Link to={`/projects/${project.id}`}>
                      <Button size="sm">Open Details</Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? 'Edit Research Project' : 'Create Research Project'}
        subtitle="Define the scope, research objective, and guiding question for your literature review."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-form" loading={submitting}>
              {editingProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Project Title" htmlFor="proj-title" required error={errors.title?.message}>
            <input
              id="proj-title"
              type="text"
              placeholder="e.g., EEG-Based Cognitive State Classification"
              className={inputBaseClass}
              {...register('title')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Research Domain" htmlFor="proj-domain">
              <input
                id="proj-domain"
                type="text"
                placeholder="e.g., Neural Engineering"
                className={inputBaseClass}
                {...register('domain')}
              />
            </FormField>

            <FormField label="Research Topic" htmlFor="proj-topic">
              <input
                id="proj-topic"
                type="text"
                placeholder="e.g., Cross-subject EEG decoding models"
                className={inputBaseClass}
                {...register('topic')}
              />
            </FormField>
          </div>

          <FormField label="Research Objective" htmlFor="proj-objective">
            <textarea
              id="proj-objective"
              rows={2}
              placeholder="Explore machine learning approaches for identifying cognitive states using EEG signals."
              className={inputBaseClass}
              {...register('objective')}
            />
          </FormField>

          <FormField label="Primary Research Question" htmlFor="proj-rq">
            <textarea
              id="proj-rq"
              rows={2}
              placeholder="State the primary analytical or experimental question guiding this review."
              className={inputBaseClass}
              {...register('research_question')}
            />
          </FormField>

          <FormField label="Project Description" htmlFor="proj-desc">
            <textarea
              id="proj-desc"
              rows={3}
              placeholder="Inclusion criteria, scope boundaries, or review protocol notes."
              className={inputBaseClass}
              {...register('description')}
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDelete}
        title="Delete Research Project"
        description={`Are you sure you want to delete "${deletingProject?.title}"? Paper associations with this project will be removed, while papers themselves will remain in your Paper Library.`}
        confirmLabel="Delete Project"
        loading={submitting}
      />
    </div>
  );
};
