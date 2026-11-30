import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { WorkspaceProvider } from '@/context/WorkspaceContext';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@/pages/AuthPages';
import { ComparativeAnalysisPage } from '@/pages/ComparativeAnalysisPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DatasetComparisonPage } from '@/pages/DatasetComparisonPage';
import { LandingPage } from '@/pages/LandingPage';
import { LiteratureMatrixPage } from '@/pages/LiteratureMatrixPage';
import { PaperDetailPage } from '@/pages/PaperDetailPage';
import { PapersPage } from '@/pages/PapersPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { ResearchGapsPage } from '@/pages/ResearchGapsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WorkspaceProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected dashboard routes */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/papers" element={<PapersPage />} />
              <Route path="/papers/:id" element={<PaperDetailPage />} />
              <Route path="/matrix" element={<LiteratureMatrixPage />} />
              <Route path="/compare" element={<ComparativeAnalysisPage />} />
              <Route path="/datasets" element={<DatasetComparisonPage />} />
              <Route path="/gaps" element={<ResearchGapsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </WorkspaceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
