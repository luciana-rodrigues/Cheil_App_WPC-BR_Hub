import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Icon } from '../common/Icons';
import toast from 'react-hot-toast';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  module?: string;
  comingSoon?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const navStructure: NavSection[] = [
  {
    label: 'Conhecimento',
    items: [
      { path: '/wiki', label: 'Wiki', icon: 'wiki', module: 'WIKI' },
      { path: '/glossary', label: 'Glossário', icon: 'glossary', module: 'GLOSSARY' },
      { path: '/guides', label: 'Guides', icon: 'guides', module: 'GUIDES' },
      { path: '/tutorials', label: 'Tutoriais em Vídeo', icon: 'tutorials', module: 'TUTORIALS' },
      { path: '/links', label: 'Links Úteis', icon: 'links', module: 'USEFUL_LINKS' },
    ],
  },
  {
    label: 'Gestão',
    items: [
      { path: '/ai-projects', label: 'Projetos de IA', icon: 'ai-projects', module: 'AI_PROJECTS' },
      { path: '/todo', label: 'TO-DO', icon: 'todo', module: 'TODO' },
      { path: '/team', label: 'Equipe', icon: 'team', module: 'TEAM' },
    ],
  },
  {
    label: 'Jira Monitor',
    items: [
      { path: '/jira/queues', label: 'Filas', icon: 'jira-queues', module: 'JIRA_MONITOR', comingSoon: true },
      { path: '/jira/epics', label: 'Epics', icon: 'jira-epics', module: 'JIRA_MONITOR', comingSoon: true },
      { path: '/jira/shop-app', label: 'Shop App', icon: 'jira-shop', module: 'JIRA_MONITOR', comingSoon: true },
      { path: '/jira/workflows', label: 'Workflows', icon: 'jira-workflows', module: 'JIRA_MONITOR', comingSoon: true },
    ],
  },
  {
    label: 'Repositórios',
    items: [
      { path: '/repositories/scom', label: 'S.com', icon: 'repos-scom', module: 'REPOSITORIES' },
      { path: '/repositories/shop-app', label: 'Shop App', icon: 'repos-shop', module: 'REPOSITORIES' },
    ],
  },
  {
    label: 'QA',
    items: [
      { path: '/qa/metrics', label: 'Métricas', icon: 'qa-metrics', module: 'QA', comingSoon: true },
      { path: '/qa/slides', label: 'Slides', icon: 'qa-slides', module: 'QA', comingSoon: true },
      { path: '/qa/checklists', label: 'Arquivos de Checklist', icon: 'qa-checklists', module: 'QA', comingSoon: true },
      { path: '/qa/patterns', label: 'Padrões de Checklist para comentários', icon: 'qa-patterns', module: 'QA', comingSoon: true },
    ],
  },
  {
    label: 'Relatórios',
    items: [
      { path: '/reports/weekly-qa', label: 'Weekly QA Report', icon: 'reports-qa', module: 'REPORTS', comingSoon: true },
      { path: '/reports/weekly-status', label: 'Weekly Status Report', icon: 'reports-status', module: 'REPORTS', comingSoon: true },
      { path: '/reports/lao-coe', label: 'LAO CoE (SLA)', icon: 'reports-lao', module: 'REPORTS', comingSoon: true },
      { path: '/reports/billing', label: 'Billing', icon: 'reports-billing', module: 'REPORTS', comingSoon: true },
      { path: '/reports/wisewires', label: 'WiseWires', icon: 'reports-wisewires', module: 'REPORTS', comingSoon: true },
    ],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { user, canView, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.success('Logout realizado');
  };

  const getInitials = (name: string) =>
    name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      ADMIN: 'Administrador',
      EDITOR: 'Editor',
      VIEWER: 'Visualizador',
    };
    return labels[role] || role;
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Icon name="logo" size={20} />
        </div>
        {!collapsed && (
          <div className="sidebar-logo-text">
            <h2>WPC-BR HUB</h2>
            <span>SISTEMA INTEGRADO</span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {navStructure.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.module || canView(item.module) || item.comingSoon
          );
          if (visibleItems.length === 0) return null;

          return (
            <div className="nav-section" key={section.label}>
              {!collapsed && (
                <div className="nav-section-label">{section.label}</div>
              )}
              {visibleItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''} ${item.comingSoon ? 'is-coming-soon' : ''}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <span className="nav-item-icon">
                    <Icon name={item.icon} size={16} />
                  </span>
                  {!collapsed && (
                    <>
                      <span className="nav-item-text">{item.label}</span>
                      {item.comingSoon && (
                        <span className="nav-badge">Em Breve</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}

        {/* Admin section */}
        {isAdmin && (
          <div className="nav-section">
            {!collapsed && <div className="nav-section-label">Administração</div>}
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              title={collapsed ? 'Painel Admin' : undefined}
            >
              <span className="nav-item-icon">
                <Icon name="admin" size={16} />
              </span>
              {!collapsed && <span className="nav-item-text">Painel Admin</span>}
            </NavLink>
            <NavLink
              to="/backup"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              title={collapsed ? 'Backup' : undefined}
            >
              <span className="nav-item-icon">
                <Icon name="backup" size={16} />
              </span>
              {!collapsed && <span className="nav-item-text">Backup</span>}
            </NavLink>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={handleLogout} title="Clique para sair">
          <div className="user-avatar">
            {user ? getInitials(user.name) : '?'}
          </div>
          {!collapsed && user && (
            <div className="user-info">
              <div className="user-info-name">{user.name}</div>
              <div className="user-info-role">{getRoleLabel(user.role)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Toggle button */}
      <button className="sidebar-toggle" onClick={onToggle} title={collapsed ? 'Expandir menu' : 'Recolher menu'}>
        {collapsed ? '›' : '‹'}
      </button>
    </aside>
  );
};

export default Sidebar;
