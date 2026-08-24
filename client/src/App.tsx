import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { AuthProvider, useAuth } from './features/auth/AuthContext';
import MainLayout from './components/layout/MainLayout';
import LoginPage from './features/auth/LoginPage';
import ComingSoonPage from './components/common/ComingSoonPage';
import './styles/global.css';

const WikiPage = React.lazy(() => import('./features/wiki/WikiPage'));
const GlossaryPage = React.lazy(() => import('./features/glossary/GlossaryPage'));
const GuidesPage = React.lazy(() => import('./features/guides/GuidesPage'));
const TutorialsListPage = React.lazy(() =>
  import('./features/tutorials/TutorialsPage').then(m => ({ default: m.TutorialsListPage }))
);
const TutorialCoursePage = React.lazy(() =>
  import('./features/tutorials/TutorialsPage').then(m => ({ default: m.TutorialCoursePage }))
);
const UsefulLinksPage = React.lazy(() => import('./features/useful-links/UsefulLinksPage'));
const AIProjectsPage = React.lazy(() => import('./features/ai-projects/AIProjectsPage'));
const TodoPage = React.lazy(() => import('./features/todo/TodoPage'));
const TeamPage = React.lazy(() => import('./features/team/TeamPage'));
const RepositoryPage = React.lazy(() => import('./features/repositories/RepositoryPage'));
const AdminPage = React.lazy(() => import('./features/admin/AdminPage'));
const BackupPage = React.lazy(() => import('./features/backup/BackupPage'));


import ErrorBoundary from './components/common/ErrorBoundary';

const LoadingFallback = () => (
  <div className="loading-overlay" style={{ minHeight: '60vh' }}>
    <div className="spinner" />
  </div>
);

// Protected route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingFallback />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/" replace />;

  return <>{children}</>;
};

const DashboardRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingFallback />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to="/wiki" replace />;
};

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingFallback />;
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route index element={<DashboardRedirect />} />

        {/* CONHECIMENTO */}
        <Route path="wiki" element={<Suspense fallback={<LoadingFallback />}><WikiPage /></Suspense>} />
        <Route path="wiki/:pageId" element={<Suspense fallback={<LoadingFallback />}><WikiPage /></Suspense>} />
        <Route path="glossary" element={<Suspense fallback={<LoadingFallback />}><GlossaryPage /></Suspense>} />
        <Route path="guides" element={<Suspense fallback={<LoadingFallback />}><GuidesPage /></Suspense>} />
        <Route path="tutorials" element={<Suspense fallback={<LoadingFallback />}><TutorialsListPage /></Suspense>} />
        <Route path="tutorials/:id" element={<Suspense fallback={<LoadingFallback />}><TutorialCoursePage /></Suspense>} />
        <Route path="links" element={<Suspense fallback={<LoadingFallback />}><UsefulLinksPage /></Suspense>} />

        {/* GESTÃO */}
        <Route path="ai-projects" element={<Suspense fallback={<LoadingFallback />}><AIProjectsPage /></Suspense>} />
        <Route path="todo" element={<Suspense fallback={<LoadingFallback />}><TodoPage /></Suspense>} />
        <Route path="team" element={<Suspense fallback={<LoadingFallback />}><TeamPage /></Suspense>} />

        {/* JIRA MONITOR — Coming Soon */}
        <Route path="jira/queues" element={<ComingSoonPage title="Filas do Jira" icon="📋" />} />
        <Route path="jira/epics" element={<ComingSoonPage title="Epics do Jira" icon="⚡" />} />
        <Route path="jira/shop-app" element={<ComingSoonPage title="Jira — Shop App" icon="🛒" />} />
        <Route path="jira/workflows" element={<ComingSoonPage title="Workflows do Jira" icon="🔄" />} />

        {/* REPOSITÓRIOS */}
        <Route path="repositories/:repo" element={<Suspense fallback={<LoadingFallback />}><RepositoryPage /></Suspense>} />

        {/* QA — Coming Soon */}
        <Route path="qa/metrics" element={<ComingSoonPage title="Métricas de QA" icon="📊" />} />
        <Route path="qa/slides" element={<ComingSoonPage title="Slides de QA" icon="🖼️" />} />
        <Route path="qa/checklists" element={<ComingSoonPage title="Arquivos de Checklist" icon="☑️" />} />
        <Route path="qa/patterns" element={<ComingSoonPage title="Padrões de Checklist" icon="📐" />} />

        {/* RELATÓRIOS — Coming Soon */}
        <Route path="reports/weekly-qa" element={<ComingSoonPage title="Weekly QA Report" icon="📈" />} />
        <Route path="reports/weekly-status" element={<ComingSoonPage title="Weekly Status Report" icon="📉" />} />
        <Route path="reports/lao-coe" element={<ComingSoonPage title="LAO CoE (SLA)" icon="🎯" />} />
        <Route path="reports/billing" element={<ComingSoonPage title="Billing" icon="💰" />} />
        <Route path="reports/wisewires" element={<ComingSoonPage title="WiseWires" icon="⚙️" />} />

        {/* ADMIN */}
        <Route path="admin" element={<ProtectedRoute adminOnly><Suspense fallback={<LoadingFallback />}><AdminPage /></Suspense></ProtectedRoute>} />
        <Route path="backup" element={<ProtectedRoute adminOnly><Suspense fallback={<LoadingFallback />}><BackupPage /></Suspense></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<ComingSoonPage title="Página não encontrada" icon="🔍" description="A página que você procura não existe ou ainda não foi implementada." />} />
      </Route>
    </Routes>
  );
};

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <ErrorBoundary fallbackTitle="Erro na Aplicação">
        <AppRoutes />
      </ErrorBoundary>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--color-bg-elevated)',
            color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)',
            borderRadius: '10px',
            fontSize: '14px',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: 'white' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: 'white' },
          },
        }}
      />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
