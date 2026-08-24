import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';

const breadcrumbs: Record<string, string> = {
  '/wiki': 'Conhecimento › Wiki',
  '/glossary': 'Conhecimento › Glossário',
  '/guides': 'Conhecimento › Guides',
  '/tutorials': 'Conhecimento › Tutoriais em Vídeo',
  '/links': 'Conhecimento › Links Úteis',
  '/ai-projects': 'Gestão › Projetos de IA',
  '/todo': 'Gestão › TO-DO',
  '/team': 'Gestão › Equipe',
  '/repositories/scom': 'Repositórios › S.com',
  '/repositories/shop-app': 'Repositórios › Shop App',
  '/admin': 'Administração › Painel Admin',
  '/backup': 'Administração › Backup',
};

const getBreadcrumb = (path: string) => {
  // Try exact match first
  if (breadcrumbs[path]) return breadcrumbs[path];
  // Try prefix match
  const base = '/' + path.split('/').slice(1, 3).join('/');
  return breadcrumbs[base] || 'WPC-BR Hub';
};

const MainLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  const crumb = getBreadcrumb(location.pathname);
  const parts = crumb.split(' › ');

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div
        className="main-content"
        style={{
          marginLeft: sidebarCollapsed
            ? 'var(--sidebar-collapsed)'
            : 'var(--sidebar-width)',
        }}
      >
        {/* Top bar */}
        <header className="topbar">
          <div className="topbar-left">
            <nav className="topbar-breadcrumb" aria-label="Breadcrumb">
              {parts.map((part, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span className="separator">›</span>}
                  <span className={i === parts.length - 1 ? 'current' : ''}>{part}</span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="topbar-right">
            <div className="topbar-search">
              🔍 <span>Buscar no Hub...</span>
              <span style={{ marginLeft: 'auto', fontSize: '11px', opacity: 0.5 }}>⌘K</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="page-wrapper">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
