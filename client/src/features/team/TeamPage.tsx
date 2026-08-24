import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface TeamMember {
  id: string;
  userId: string;
  position: string;
  department: string;
  birthday: string;
  phone: string;
  vacationStart: string;
  vacationEnd: string;
  dayOff: string;
  customIds: Record<string, string>;
  notes: string;
  daysUntil?: number;
  user: { id: string; name: string; email: string; avatar?: string };
}

const TeamPage: React.FC = () => {
  const { canEdit, canDelete, isAdmin } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [birthdays, setBirthdays] = useState<TeamMember[]>([]);
  const [vacations, setVacations] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState<TeamMember | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    userId: '', position: '', department: '', birthday: '',
    phone: '', vacationStart: '', vacationEnd: '', dayOff: '', notes: '',
    customIds: '{}',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [membersRes, birthdaysRes, vacationsRes] = await Promise.all([
        api.get('/team'),
        api.get('/team/birthdays'),
        api.get('/team/vacations'),
      ]);
      setMembers(membersRes.data);
      setBirthdays(birthdaysRes.data.slice(0, 5));
      setVacations(vacationsRes.data);
    } catch { toast.error('Erro ao carregar equipe'); }
    finally { setLoading(false); }
  };

  const loadUsers = async () => {
    if (!isAdmin) return;
    try {
      const { data } = await api.get('/users');
      setAllUsers(data);
    } catch {}
  };

  useEffect(() => { load(); loadUsers(); }, []);

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

  const openCreate = () => {
    setEditingId(null);
    setFormData({ userId: '', position: '', department: '', birthday: '', phone: '', vacationStart: '', vacationEnd: '', dayOff: '', notes: '', customIds: '{}' });
    setShowModal(true);
  };

  const openEdit = (member: TeamMember) => {
    setEditingId(member.id);
    setFormData({
      userId: member.userId,
      position: member.position || '',
      department: member.department || '',
      birthday: member.birthday ? member.birthday.substring(0, 10) : '',
      phone: member.phone || '',
      vacationStart: member.vacationStart ? member.vacationStart.substring(0, 10) : '',
      vacationEnd: member.vacationEnd ? member.vacationEnd.substring(0, 10) : '',
      dayOff: member.dayOff || '',
      notes: member.notes || '',
      customIds: JSON.stringify(member.customIds || {}, null, 2),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.userId && !editingId) { toast.error('Selecione um usuário'); return; }
    try {
      let customIds = {};
      try { customIds = JSON.parse(formData.customIds || '{}'); } catch {}

      if (editingId) {
        await api.put(`/team/${editingId}`, { ...formData, customIds });
        toast.success('Membro atualizado!');
      } else {
        await api.post('/team', { ...formData, customIds });
        toast.success('Membro adicionado!');
      }
      setShowModal(false);
      load();
    } catch { toast.error('Erro ao salvar'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remover este membro?')) return;
    try {
      await api.delete(`/team/${id}`);
      toast.success('Membro removido');
      load();
    } catch { toast.error('Erro ao remover'); }
  };

  const isOnVacation = (member: TeamMember) => {
    if (!member.vacationStart || !member.vacationEnd) return false;
    const now = new Date();
    return new Date(member.vacationStart) <= now && new Date(member.vacationEnd) >= now;
  };

  const getBirthdayStatus = (member: TeamMember) => {
    const b = birthdays.find(b => b.userId === member.userId);
    if (!b) return null;
    if (b.daysUntil === 0) return { label: '🎉 Hoje!', color: 'var(--color-warning)' };
    if (b.daysUntil! <= 7) return { label: `🎂 Em ${b.daysUntil} dias`, color: 'var(--color-warning)' };
    return null;
  };

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">👥</div>
          <h1>Equipe</h1>
          <p>Informações, férias e aniversários da equipe</p>
        </div>
        {canEdit('TEAM') && (
          <button className="btn btn-gradient" onClick={openCreate}>+ Adicionar Membro</button>
        )}
      </div>

      {/* Alerts row */}
      <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        {birthdays.slice(0, 3).map(b => (
          <div key={b.id} style={{
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
            borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px',
          }}>
            <div style={{ fontSize: '1.5rem' }}>{b.daysUntil === 0 ? '🎉' : '🎂'}</div>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--color-warning)' }}>{b.user.name}</div>
              <div className="text-xs text-muted">
                {b.daysUntil === 0 ? 'Hoje é o aniversário!' : `Aniversário em ${b.daysUntil} dias`}
              </div>
            </div>
          </div>
        ))}

        {vacations.slice(0, 2).map(v => (
          <div key={v.id} style={{
            background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)',
            borderRadius: 'var(--radius-md)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px',
          }}>
            <div style={{ fontSize: '1.5rem' }}>🌴</div>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--color-accent-light)' }}>{v.user.name}</div>
              <div className="text-xs text-muted">Em férias</div>
            </div>
          </div>
        ))}
      </div>

      {/* Members grid */}
      {members.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">👥</div>
          <h3>Equipe ainda não cadastrada</h3>
          <p>Adicione membros para visualizar informações aqui</p>
          {canEdit('TEAM') && <button className="btn btn-gradient" onClick={openCreate}>+ Adicionar Membro</button>}
        </div>
      ) : (
        <div className="team-grid">
          {members.map(member => {
            const bdayStatus = getBirthdayStatus(member);
            const onVacation = isOnVacation(member);

            return (
              <div key={member.id} className="team-card" onClick={() => setShowDetailModal(member)}>
                <div className="team-avatar">{getInitials(member.user.name)}</div>
                <div className="team-name">{member.user.name}</div>
                {member.position && <div className="team-position">{member.position}</div>}
                {member.department && <span className="badge badge-primary" style={{ marginBottom: '12px' }}>{member.department}</span>}

                {onVacation && (
                  <div className="vacation-banner" style={{ marginBottom: '8px' }}>🌴 Em férias até {new Date(member.vacationEnd).toLocaleDateString('pt-BR')}</div>
                )}

                {bdayStatus && (
                  <div className="team-birthday-alert">{bdayStatus.label}</div>
                )}

                {canEdit('TEAM') && (
                  <div className="flex gap-2 mt-4" onClick={e => e.stopPropagation()}>
                    <button className="btn btn-secondary btn-sm flex-1" onClick={() => openEdit(member)}>Editar</button>
                    {canDelete('TEAM') && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(member.id)}>Excluir</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail modal */}
      {showDetailModal && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-3">
                <div className="user-avatar" style={{ width: 48, height: 48, fontSize: '1.2rem' }}>{getInitials(showDetailModal.user.name)}</div>
                <div>
                  <h2>{showDetailModal.user.name}</h2>
                  {showDetailModal.position && <p className="text-sm text-muted">{showDetailModal.position}</p>}
                </div>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowDetailModal(null)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {showDetailModal.department && (
                <div><div className="form-label">Departamento</div><div className="text-sm">{showDetailModal.department}</div></div>
              )}
              {showDetailModal.user.email && (
                <div><div className="form-label">Email</div><div className="text-sm">{showDetailModal.user.email}</div></div>
              )}
              {showDetailModal.phone && (
                <div><div className="form-label">Telefone</div><div className="text-sm">{showDetailModal.phone}</div></div>
              )}
              {showDetailModal.birthday && (
                <div><div className="form-label">Aniversário</div><div className="text-sm">{new Date(showDetailModal.birthday).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}</div></div>
              )}
              {showDetailModal.vacationStart && (
                <div><div className="form-label">Férias</div><div className="text-sm">{new Date(showDetailModal.vacationStart).toLocaleDateString('pt-BR')} até {new Date(showDetailModal.vacationEnd).toLocaleDateString('pt-BR')}</div></div>
              )}
              {showDetailModal.dayOff && (
                <div><div className="form-label">Folga</div><div className="text-sm">{showDetailModal.dayOff}</div></div>
              )}
            </div>
            {showDetailModal.customIds && Object.keys(showDetailModal.customIds).length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <div className="form-label" style={{ marginBottom: '8px' }}>IDs</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {Object.entries(showDetailModal.customIds).map(([key, val]) => (
                    <div key={key} style={{ background: 'var(--color-bg-elevated)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                      <div className="text-xs text-muted">{key}</div>
                      <div className="text-sm font-semibold">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {showDetailModal.notes && (
              <div style={{ marginTop: '16px' }}>
                <div className="form-label" style={{ marginBottom: '8px' }}>Notas</div>
                <p className="text-sm text-secondary">{showDetailModal.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit/Create modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Editar Membro' : 'Novo Membro'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {!editingId && (
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Usuário *</label>
                  <select className="form-select" value={formData.userId} onChange={e => setFormData({ ...formData, userId: e.target.value })}>
                    <option value="">Selecionar usuário...</option>
                    {allUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Cargo</label>
                <input className="form-input" value={formData.position} onChange={e => setFormData({ ...formData, position: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Departamento</label>
                <input className="form-input" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-input" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Data de Aniversário</label>
                <input type="date" className="form-input" value={formData.birthday} onChange={e => setFormData({ ...formData, birthday: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Início das Férias</label>
                <input type="date" className="form-input" value={formData.vacationStart} onChange={e => setFormData({ ...formData, vacationStart: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Fim das Férias</label>
                <input type="date" className="form-input" value={formData.vacationEnd} onChange={e => setFormData({ ...formData, vacationEnd: e.target.value })} />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Dia de Folga</label>
                <select className="form-select" value={formData.dayOff} onChange={e => setFormData({ ...formData, dayOff: e.target.value })}>
                  <option value="">Nenhum</option>
                  <option>Segunda-feira</option><option>Terça-feira</option><option>Quarta-feira</option>
                  <option>Quinta-feira</option><option>Sexta-feira</option><option>Sábado</option><option>Domingo</option>
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">IDs (JSON: {"\"Jira\": \"abc123\""})</label>
                <textarea className="form-textarea" value={formData.customIds} onChange={e => setFormData({ ...formData, customIds: e.target.value })} style={{ fontFamily: 'monospace', fontSize: '0.875rem' }} />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label className="form-label">Notas</label>
                <textarea className="form-textarea" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSave}>{editingId ? 'Atualizar' : 'Adicionar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamPage;
