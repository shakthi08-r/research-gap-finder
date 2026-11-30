export type PaperStatus = 'Not Reviewed' | 'Under Review' | 'Analysed';

export type GapStatus =
  | 'Newly Identified'
  | 'Under Investigation'
  | 'Validated'
  | 'Selected for Research'
  | 'Rejected';

export type ConfidenceLevel = 'Low' | 'Moderate' | 'High';

export type EvidenceType =
  | 'author_limitation'
  | 'researcher_observation'
  | 'comparative_inference';

export type NoteCategory =
  | 'General'
  | 'Methodology'
  | 'Dataset'
  | 'Limitation'
  | 'Findings';

export type DatasetAvailability =
  | 'Public'
  | 'Restricted'
  | 'Private'
  | 'Upon Request'
  | 'Unspecified';

export type CitationStyle = 'IEEE' | 'APA';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  institution: string;
  research_area: string;
  default_page_size: 10 | 25 | 50;
  citation_style: CitationStyle;
  created_at: string;
  updated_at: string;
}

export interface ResearchProject {
  id: string;
  user_id: string;
  title: string;
  domain: string;
  topic: string;
  objective: string;
  research_question: string;
  description: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResearchPaper {
  id: string;
  user_id: string;

  // General Information
  title: string;
  authors: string;
  publication_year: number | null;
  venue: string;
  doi: string;
  publication_url: string;
  domain: string;
  keywords: string[];
  abstract: string;
  research_objective: string;

  // Methodology
  methodology: string;
  algorithms_models: string;
  experimental_approach: string;
  evaluation_metrics: string;

  // Dataset
  dataset_name: string;
  dataset_source: string;
  dataset_size: string;
  dataset_size_numeric: number | null;
  num_participants: number | null;
  data_type: string;
  dataset_availability: string;
  preprocessing_approach: string;
  data_collection_conditions: string;

  // Findings
  main_findings: string;
  reported_results: string;
  performance_metrics: string;
  future_work: string;

  // Limitations
  author_limitations: string;
  researcher_limitations: string;
  unresolved_problems: string;

  // Additional Information
  personal_notes: string;
  project_relevance: string;
  status: PaperStatus;
  is_demo: boolean;

  created_at: string;
  updated_at: string;
}

export interface ProjectPaper {
  id: string;
  user_id: string;
  project_id: string;
  paper_id: string;
  created_at: string;
}

export interface LiteratureNote {
  id: string;
  user_id: string;
  paper_id: string;
  category: NoteCategory;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface PaperComparison {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  paper_ids: string[];
  observations: string;
  dimension_notes: Record<string, string>;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResearchGap {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string;
  related_methodologies: string;
  related_datasets: string;
  recurring_limitations: string;
  why_it_matters: string;
  proposed_direction: string;
  potential_contribution: string;
  confidence_level: ConfidenceLevel;
  status: GapStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface GapEvidence {
  id: string;
  user_id: string;
  gap_id: string;
  paper_id: string;
  evidence_type: EvidenceType;
  excerpt: string;
  created_at: string;
}

export interface DatasetRecord {
  id: string;
  user_id: string;
  paper_id: string | null;
  project_id: string | null;
  name: string;
  source: string;
  dataset_size: string;
  numeric_size: number | null;
  size_unit: string;
  num_subjects: number | null;
  data_type: string;
  availability: DatasetAvailability;
  preprocessing_approach: string;
  collection_conditions: string;
  notes: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceData {
  projects: ResearchProject[];
  papers: ResearchPaper[];
  projectPapers: ProjectPaper[];
  notes: LiteratureNote[];
  comparisons: PaperComparison[];
  gaps: ResearchGap[];
  gapEvidence: GapEvidence[];
  datasets: DatasetRecord[];
}

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
}

export interface WorkspaceNotification {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning';
  link: string;
}
