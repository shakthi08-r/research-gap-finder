import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Database, GitCompare, SearchCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F7F8F8] text-[#202A2A]">
      {/* Header */}
      <header className="border-b border-[#DFE5E4] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[#667575] md:flex">
            <a href="#overview" className="hover:text-[#155E59]">
              Overview
            </a>
            <a href="#features" className="hover:text-[#155E59]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#155E59]">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-[13px] font-medium text-[#202A2A] hover:text-[#155E59]"
                >
                  Sign In
                </Link>
                <Link to="/register">
                  <Button size="sm">Start Analysing</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero / Overview */}
      <section id="overview" className="border-b border-[#DFE5E4] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#155E59]">
                Academic Literature Comparison &amp; Gap Analysis Platform
              </p>
              <h1 className="mt-3 text-[30px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#202A2A] sm:text-[36px]">
                Identify the Gaps. Define the Next Discovery.
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#667575]">
                A structured research analysis platform to compare published studies, evaluate
                methodologies, examine datasets and uncover opportunities for future research.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to={user ? '/dashboard' : '/register'}>
                  <Button size="lg">
                    Start Analysing
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button variant="secondary" size="lg">
                    Explore Features
                  </Button>
                </a>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#DFE5E4] pt-6 max-w-lg">
                <div>
                  <p className="text-[12px] font-semibold text-[#202A2A]">Traceable Evidence</p>
                  <p className="mt-0.5 text-[12px] text-[#667575]">
                    Links every gap directly to source studies
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-[#202A2A]">Source Distinction</p>
                  <p className="mt-0.5 text-[12px] text-[#667575]">
                    Separates author limits from observations
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-[#202A2A]">Export Ready</p>
                  <p className="mt-0.5 text-[12px] text-[#667575]">
                    Structured CSV matrices &amp; PDF reports
                  </p>
                </div>
              </div>
            </div>

            {/* Structured Academic Schematic Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-md border border-[#DFE5E4] bg-[#F7F8F8] p-4">
                <div className="flex items-center justify-between border-b border-[#DFE5E4] pb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667575]">
                    Comparative Literature Matrix — Structure
                  </span>
                  <span className="rounded border border-[#CBE0DC] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-medium text-[#155E59]">
                    Structured Review
                  </span>
                </div>

                <div className="mt-3 overflow-hidden rounded border border-[#DFE5E4] bg-white">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b border-[#DFE5E4] bg-[#F7F8F8] text-[#667575]">
                      <tr>
                        <th className="px-2.5 py-2 font-medium">Dimension</th>
                        <th className="px-2.5 py-2 font-medium">Study A</th>
                        <th className="px-2.5 py-2 font-medium">Study B</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFE5E4]">
                      <tr>
                        <td className="px-2.5 py-2 font-medium text-[#202A2A]">Methodology</td>
                        <td className="bg-[#EAF3F1]/60 px-2.5 py-2 text-[#155E59]">
                          Spectral SVM
                        </td>
                        <td className="bg-[#EAF3F1]/60 px-2.5 py-2 text-[#155E59]">
                          Compact 2D CNN
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-2 font-medium text-[#202A2A]">Evaluation</td>
                        <td className="px-2.5 py-2 text-[#667575]">Within-subject</td>
                        <td className="px-2.5 py-2 text-[#667575]">LOSO Cross-subject</td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-2 font-medium text-[#202A2A]">Limitations</td>
                        <td className="bg-[#F8EEEE] px-2.5 py-2 text-[#A84444]">
                          No unseen-subject test
                        </td>
                        <td className="bg-[#F8EEEE] px-2.5 py-2 text-[#A84444]">
                          22% LOSO accuracy drop
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2">
                  <p className="text-[11px] font-semibold text-[#A84444]">
                    Candidate Research Gap (Requires Verification)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#202A2A]">
                    Limited zero-calibration cross-subject generalization across evaluated EEG
                    protocols.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Feature Sections */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#155E59]">
            Core Capabilities
          </p>
          <h2 className="mt-2 text-[22px] font-semibold text-[#202A2A]">
            Built for Systematic Engineering &amp; Scientific Reviews
          </h2>
          <p className="mt-2 text-[14px] text-[#667575]">
            Organize papers, methodologies, datasets, and limitations into a coherent repository
            without losing traceability to source literature.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-4 w-4 text-[#155E59]" strokeWidth={1.8} />
              <h3 className="text-[16px] font-semibold text-[#202A2A]">
                1. Research Paper Management
              </h3>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#667575]">
              Catalog literature across multiple research projects with structured fields for
              bibliographic metadata, DOI links, methods, findings, author-reported limitations,
              researcher observations, and review status. Partial entries are supported so notes can
              evolve iteratively.
            </p>
          </div>

          <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <GitCompare className="h-4 w-4 text-[#155E59]" strokeWidth={1.8} />
              <h3 className="text-[16px] font-semibold text-[#202A2A]">
                2. Methodology Comparison
              </h3>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#667575]">
              Inspect studies in a scrollable Literature Review Matrix or compare 2 to 5 selected
              papers side-by-side across objectives, algorithms, evaluation metrics, results,
              limitations, and future work—recording written comparison observations with clear
              missing-data indicators.
            </p>
          </div>

          <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Database className="h-4 w-4 text-[#155E59]" strokeWidth={1.8} />
              <h3 className="text-[16px] font-semibold text-[#202A2A]">
                3. Dataset Analysis
              </h3>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#667575]">
              Evaluate datasets across papers by source, sample size, subject count, signal or data
              modality, availability, preprocessing pipeline, and collection conditions. Numerical
              charts plot only verified positive values and explicitly exclude missing entries.
            </p>
          </div>

          <div className="rounded-md border border-[#DFE5E4] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <SearchCheck className="h-4 w-4 text-[#155E59]" strokeWidth={1.8} />
              <h3 className="text-[16px] font-semibold text-[#202A2A]">
                4. Research Gap Identification
              </h3>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#667575]">
              Document candidate research gaps with explicit links to supporting papers and clear
              classification of author-reported limitations, researcher-observed limitations, and
              comparative inferences. Track verification status and export formal academic reports.
            </p>
          </div>
        </div>
      </section>

      {/* Three-Step Workflow */}
      <section id="how-it-works" className="border-y border-[#DFE5E4] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#155E59]">
              Structured Workflow
            </p>
            <h2 className="mt-2 text-[22px] font-semibold text-[#202A2A]">
              From Literature Collection to Documented Research Opportunities
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-md border border-[#DFE5E4] bg-[#F7F8F8] p-5">
              <span className="inline-block rounded border border-[#CBE0DC] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-semibold text-[#155E59]">
                Step 1
              </span>
              <h3 className="mt-3 text-[15px] font-semibold text-[#202A2A]">
                Add research papers
              </h3>
              <p className="mt-1.5 text-[13px] text-[#667575]">
                Create a research project and enter bibliographic metadata, methodologies, datasets,
                reported results, and limitations as you read each study.
              </p>
            </div>

            <div className="rounded-md border border-[#DFE5E4] bg-[#F7F8F8] p-5">
              <span className="inline-block rounded border border-[#CBE0DC] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-semibold text-[#155E59]">
                Step 2
              </span>
              <h3 className="mt-3 text-[15px] font-semibold text-[#202A2A]">
                Compare findings and limitations
              </h3>
              <p className="mt-1.5 text-[13px] text-[#667575]">
                Review all studies in the Literature Matrix, perform focused 2–5 paper comparisons,
                and audit dataset sizes, availability, and preprocessing constraints.
              </p>
            </div>

            <div className="rounded-md border border-[#DFE5E4] bg-[#F7F8F8] p-5">
              <span className="inline-block rounded border border-[#CBE0DC] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-semibold text-[#155E59]">
                Step 3
              </span>
              <h3 className="mt-3 text-[15px] font-semibold text-[#202A2A]">
                Identify potential research opportunities
              </h3>
              <p className="mt-1.5 text-[13px] text-[#667575]">
                Record candidate research gaps backed by linked evidence, distinguish source claims
                from researcher interpretation, and generate formal PDF and CSV reports.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#DFE5E4] bg-white px-6 py-5">
            <div>
              <h3 className="text-[15px] font-semibold text-[#202A2A]">
                Begin organizing your literature review
              </h3>
              <p className="mt-0.5 text-[13px] text-[#667575]">
                Create an account to manage private research projects, or explore with optional
                illustrative sample records.
              </p>
            </div>
            <Link to={user ? '/dashboard' : '/register'}>
              <Button>
                Start Analysing
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#F7F8F8]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-[12px] text-[#667575] sm:flex-row sm:items-center sm:px-6">
          <div>
            <BrandLogo />
            <p className="mt-2 max-w-md text-[12px] text-[#667575]">
              An academic research organization and literature comparison tool. Potential gaps
              documented in the platform represent researcher hypotheses requiring formal scholarly
              verification.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <a href="#overview" className="hover:text-[#155E59]">
              Overview
            </a>
            <a href="#features" className="hover:text-[#155E59]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#155E59]">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#155E59]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
