import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  permissions: Array<{ module: string; canView: boolean; canEdit: boolean; canDelete: boolean }>;
}

const MODULES = [
  { key: 'WIKI', label: '📝 Wiki' },
  { key: 'GLOSSARY', label: '📚 Glossário' },
  { key: 'GUIDES', label: '📄 Guides' },
  { key: 'TUTORIALS', label: '🎥 Tutoriais' },
  { key: 'USEFUL_LINKS', label: '🔗 Links Úteis' },
  { key: 'AI_PROJECTS', label: '🤖 Projetos IA' },
  { key: 'TODO', label: '✅ TO-DO' },
  { key: 'TEAM', label: '👥 Equipe' },
  { key: 'JIRA_MONITOR', label: '🎯 Jira Monitor' },
  { key: 'REPOSITORIES', label: '📦 Repositórios' },
  { key: 'QA', label: '🔍 QA' },
  { key: 'REPORTS', label: '📊 Relatórios' },
];

const AdminPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPermsModal, setShowPermsModal] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ email: '', name: '', password: '', role: 'VIEWER' });
  const [permissions, setPermissions] = useState<Record<string, { canView: boolean; canEdit: boolean; canDelete: boolean }>>({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch { toast.error('Erro ao carregar usuários'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingUser(null);
    setFormData({ email: '', name: '', password: '', role: 'VIEWER' });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setFormData({ email: user.email, name: user.name, password: '', role: user.role });
    setShowModal(true);
  };

  const openPermissions = (user: User) => {
    // Build permissions state from user data
    const perms: Record<string, { canView: boolean; canEdit: boolean; canDelete: boolean }> = {};
    MODULES.forEach(mod => {
      const existing = user.permissions?.find(p => p.module === mod.key);
      perms[mod.key] = {
        canView: existing?.canView || false,
        canEdit: existing?.canEdit || false,
        canDelete: existing?.canDelete || false,
      };
    });
    setPermissions(perms);
    setShowPermsModal(user);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.email) { toast.error('Nome e email são obrigatórios'); return; }
    if (!editingUser && !formData.password) { toast.error('Senha é obrigatória para novos usuários'); return; }
    try {
      if (editingUser) {
        const payload: any = { name: formData.name, email: formData.email, role: formData.role };
        if (formData.password) payload.password = formData.password;
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success('Usuário atualizado!');
      } else {
        await api.post('/users', formData);
        toast.success('Usuário criado!');
      }
      setShowModal(false);
      load();
    } catch (e: any) { toast.error(e.response?.data?.error || 'Erro ao salvar'); }
  };

  const handleToggleActive = async (user: User) => {
    try {
      await api.put(`/users/${user.id}`, { isActive: !user.isActive });
      toast.success(user.isActive ? 'Usuário desativado' : 'Usuário ativado');
      load();
    } catch { toast.error('Erro ao atualizar'); }
  };

  const handleSavePermissions = async () => {
    if (!showPermsModal) return;
    try {
      const permsArray = Object.entries(permissions).map(([module, perms]) => ({
        module, ...perms,
      }));
      await api.put(`/users/${showPermsModal.id}/permissions`, { permissions: permsArray });
      toast.success('Permissões salvas!');
      setShowPermsModal(null);
      load();
    } catch { toast.error('Erro ao salvar permissões'); }
  };

  const togglePerm = (mod: string, action: 'canView' | 'canEdit' | 'canDelete') => {
    setPermissions(prev => ({
      ...prev,
      [mod]: { ...prev[mod], [action]: !prev[mod][action] },
    }));
  };

  const getRoleBadge = (role: string) => {
    const map: Record<string, string> = { ADMIN: 'badge-danger', EDITOR: 'badge-warning', VIEWER: 'badge-info' };
    const labels: Record<string, string> = { ADMIN: 'Admin', EDITOR: 'Editor', VIEWER: 'Viewer' };
    return <span className={`badge ${map[role] || 'badge-muted'}`}>{labels[role] || role}</span>;
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">⚙️</div>
          <h1>Painel Administrativo</h1>
          <p>Gerencie usuários e permissões do sistema</p>
        </div>
        <button className="btn btn-gradient" onClick={openCreate}>+ Novo Usuário</button>
      </div>

      {/* Stats */}
      <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        {[
          { label: 'Total de Usuários', count: users.length, icon: '👤', color: 'var(--color-primary-light)' },
          { label: 'Admins', count: users.filter(u => u.role === 'ADMIN').length, icon: '🛡️', color: 'var(--color-danger)' },
          { label: 'Ativos', count: users.filter(u => u.isActive).length, icon: '✅', color: 'var(--color-success)' },
          { label: 'Inativos', count: users.filter(u => !u.isActive).length, icon: '⛔', color: 'var(--color-text-muted)' },
        ].map(stat => (
          <div key={stat.label} className="card" style={{ flex: '1 0 120px', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem' }}>{stat.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: stat.color }}>{stat.count}</div>
            <div className="text-xs text-muted">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Users table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Criado em</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: 'var(--gradient-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '12px', fontWeight: 700, color: 'white', flexShrink: 0,
                      }}>
                        {user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                      </div>
                      <span className="font-semibold">{user.name}</span>
                      {user.id === currentUser?.id && <span className="badge badge-primary">Você</span>}
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>{getRoleBadge(user.role)}</td>
                  <td>
                    <div
                      className={`toggle-switch ${user.isActive ? 'on' : ''}`}
                      onClick={() => user.id !== currentUser?.id && handleToggleActive(user)}
                      title={user.id === currentUser?.id ? 'Você não pode desativar sua própria conta' : undefined}
                      style={{ opacity: user.id === currentUser?.id ? 0.5 : 1, cursor: user.id === currentUser?.id ? 'not-allowed' : 'pointer' }}
                    />
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString('pt-BR')}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(user)}>✏️</button>
                      {user.role !== 'ADMIN' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => openPermissions(user)}>🔐 Permissões</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit User modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingUser ? 'Editar Usuário' : 'Novo Usuário'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Nome *</label>
                <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">{editingUser ? 'Nova Senha (opcional)' : 'Senha *'}</label>
                <input type="password" className="form-input" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                  <option value="VIEWER">👁️ Viewer (Visualizador)</option>
                  <option value="EDITOR">✏️ Editor</option>
                  <option value="ADMIN">🛡️ Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSave}>{editingUser ? 'Atualizar' : 'Criar'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions modal */}
      {showPermsModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Permissões — {showPermsModal.name}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowPermsModal(null)}>✕</button>
            </div>
            <div className="table-wrapper">
              <table className="table permissions-table">
                <thead>
                  <tr>
                    <th>Módulo</th>
                    <th style={{ textAlign: 'center' }}>Ver</th>
                    <th style={{ textAlign: 'center' }}>Editar</th>
                    <th style={{ textAlign: 'center' }}>Deletar</th>
                    <th style={{ textAlign: 'center' }}>Tudo</th>
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map(mod => (
                    <tr key={mod.key}>
                      <td className="font-semibold" style={{ fontSize: 'var(--font-size-sm)' }}>{mod.label}</td>
                      {(['canView', 'canEdit', 'canDelete'] as const).map(action => (
                        <td key={action} style={{ textAlign: 'center' }}>
                          <div
                            className={`toggle-switch ${permissions[mod.key]?.[action] ? 'on' : ''}`}
                            style={{ margin: '0 auto' }}
                            onClick={() => togglePerm(mod.key, action)}
                          />
                        </td>
                      ))}
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setPermissions(prev => ({
                            ...prev,
                            [mod.key]: { canView: true, canEdit: true, canDelete: true },
                          }))}
                        >
                          ✅ Todos
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '16px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => {
                const all: Record<string, any> = {};
                MODULES.forEach(m => all[m.key] = { canView: true, canEdit: true, canDelete: true });
                setPermissions(all);
              }}>
                ✅ Liberar Tudo
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => {
                const all: Record<string, any> = {};
                MODULES.forEach(m => all[m.key] = { canView: false, canEdit: false, canDelete: false });
                setPermissions(all);
              }}>
                ⛔ Revogar Tudo
              </button>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPermsModal(null)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSavePermissions}>💾 Salvar Permissões</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
