import React, { useEffect, useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface Card {
  id: string;
  title: string;
  description: string;
  content: any;
  status: string;
  priority: string;
  order: number;
  assignee?: { id: string; name: string };
  author: { id: string; name: string };
  dueDate?: string;
}

interface Project {
  id: string;
  name: string;
  description: string;
  columns: string[];
  cards: Card[];
  author: { name: string };
}

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'var(--color-info)',
  MEDIUM: 'var(--color-warning)',
  HIGH: 'var(--color-danger)',
  URGENT: '#ff0066',
};

const COLUMN_LABELS: Record<string, string> = {
  BACKLOG: 'Backlog',
  TODO: 'A Fazer',
  IN_PROGRESS: 'Em Progresso',
  REVIEW: 'Revisão',
  DONE: 'Concluído',
};

const COLUMN_ICONS: Record<string, string> = {
  BACKLOG: '📋', TODO: '📝', IN_PROGRESS: '⚙️', REVIEW: '👁️', DONE: '✅',
};

const AIProjectsPage: React.FC = () => {
  const { canEdit, canDelete, user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [defaultColumn, setDefaultColumn] = useState<string>('BACKLOG');
  const [projectForm, setProjectForm] = useState({ name: '', description: '' });
  const [cardForm, setCardForm] = useState({ title: '', description: '', priority: 'MEDIUM', assigneeId: '', dueDate: '' });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ai-projects');
      setProjects(data);
      if (data.length > 0 && !activeProject) setActiveProject(data[0]);
    } catch { toast.error('Erro ao carregar projetos'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination || !activeProject) return;
    const { draggableId, destination } = result;
    const newStatus = destination.droppableId;

    // Optimistic update
    setProjects(prev => prev.map(p => p.id === activeProject.id ? {
      ...p,
      cards: p.cards.map(c => c.id === draggableId ? { ...c, status: newStatus, order: destination.index } : c),
    } : p));
    setActiveProject(prev => prev ? {
      ...prev,
      cards: prev.cards.map(c => c.id === draggableId ? { ...c, status: newStatus, order: destination.index } : c),
    } : null);

    try {
      await api.put(`/ai-projects/cards/${draggableId}`, { status: newStatus, order: destination.index });
    } catch { toast.error('Erro ao mover card'); load(); }
  };

  const openCardCreate = (column: string) => {
    setEditingCard(null);
    setDefaultColumn(column);
    setCardForm({ title: '', description: '', priority: 'MEDIUM', assigneeId: '', dueDate: '' });
    setShowCardModal(true);
  };

  const openCardEdit = (card: Card) => {
    setEditingCard(card);
    setCardForm({
      title: card.title, description: card.description || '',
      priority: card.priority, assigneeId: card.assignee?.id || '',
      dueDate: card.dueDate ? card.dueDate.substring(0, 10) : '',
    });
    setShowCardModal(true);
  };

  const handleSaveCard = async () => {
    if (!cardForm.title) { toast.error('Título é obrigatório'); return; }
    try {
      if (editingCard) {
        await api.put(`/ai-projects/cards/${editingCard.id}`, cardForm);
        toast.success('Card atualizado!');
      } else {
        await api.post(`/ai-projects/${activeProject!.id}/cards`, { ...cardForm, status: defaultColumn });
        toast.success('Card criado!');
      }
      setShowCardModal(false);
      load();
    } catch { toast.error('Erro ao salvar card'); }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!window.confirm('Deletar este card?')) return;
    try {
      await api.delete(`/ai-projects/cards/${cardId}`);
      toast.success('Card excluído');
      load();
    } catch { toast.error('Erro ao excluir card'); }
  };

  const handleCreateProject = async () => {
    if (!projectForm.name) { toast.error('Nome é obrigatório'); return; }
    try {
      const { data } = await api.post('/ai-projects', projectForm);
      toast.success('Projeto criado!');
      setShowProjectModal(false);
      setProjectForm({ name: '', description: '' });
      await load();
      setActiveProject(data);
    } catch { toast.error('Erro ao criar projeto'); }
  };

  const getColumnCards = (status: string) =>
    (activeProject?.cards || []).filter(c => c.status === status).sort((a, b) => a.order - b.order);

  const columns = activeProject?.columns || ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">🤖</div>
          <h1>Projetos de IA</h1>
          <p>Gerencie projetos no estilo Trello</p>
        </div>
        {canEdit('AI_PROJECTS') && (
          <button className="btn btn-gradient" onClick={() => setShowProjectModal(true)}>+ Novo Projeto</button>
        )}
      </div>

      {/* Project tabs */}
      {projects.length > 0 && (
        <div className="flex gap-2 mb-6" style={{ overflowX: 'auto', paddingBottom: '4px' }}>
          {projects.map(p => (
            <button
              key={p.id}
              className={`btn ${activeProject?.id === p.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveProject(p)}
            >
              🤖 {p.name}
            </button>
          ))}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🤖</div>
          <h3>Nenhum projeto ainda</h3>
          <p>Crie o primeiro board de projeto</p>
          {canEdit('AI_PROJECTS') && (
            <button className="btn btn-gradient" onClick={() => setShowProjectModal(true)}>+ Criar Projeto</button>
          )}
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="kanban-board">
            {columns.map(col => {
              const cards = getColumnCards(col);
              return (
                <Droppable key={col} droppableId={col} isDropDisabled={!canEdit('AI_PROJECTS')}>
                  {(provided, snapshot) => (
                    <div
                      className="kanban-column"
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{ background: snapshot.isDraggingOver ? 'var(--color-bg-hover)' : undefined }}
                    >
                      <div className="kanban-column-header">
                        <div className="kanban-column-title">
                          {COLUMN_ICONS[col]} {COLUMN_LABELS[col] || col}
                          <span className="kanban-column-count">{cards.length}</span>
                        </div>
                        {canEdit('AI_PROJECTS') && (
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openCardCreate(col)}>+</button>
                        )}
                      </div>
                      <div className="kanban-cards">
                        {cards.map((card, index) => (
                          <Draggable key={card.id} draggableId={card.id} index={index} isDragDisabled={!canEdit('AI_PROJECTS')}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                className="kanban-card"
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                style={{
                                  ...dragProvided.draggableProps.style,
                                  opacity: dragSnapshot.isDragging ? 0.8 : 1,
                                  boxShadow: dragSnapshot.isDragging ? 'var(--shadow-xl)' : undefined,
                                }}
                                onClick={() => openCardEdit(card)}
                              >
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                                  <div className="kanban-card-title">{card.title}</div>
                                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: PRIORITY_COLORS[card.priority], flexShrink: 0, marginTop: '4px' }} title={card.priority} />
                                </div>
                                {card.description && (
                                  <p className="text-xs text-muted" style={{ marginTop: '4px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                                    {card.description}
                                  </p>
                                )}
                                <div className="kanban-card-meta">
                                  {card.assignee && (
                                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'var(--gradient-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 700, color: 'white' }}>
                                        {card.assignee.name[0]}
                                      </div>
                                      {card.assignee.name}
                                    </div>
                                  )}
                                  {card.dueDate && (
                                    <span className="text-xs text-muted">📅 {new Date(card.dueDate).toLocaleDateString('pt-BR')}</span>
                                  )}
                                  {canDelete('AI_PROJECTS') && (
                                    <button
                                      className="btn btn-ghost btn-sm"
                                      style={{ padding: '2px 6px', fontSize: '11px', opacity: 0.6 }}
                                      onClick={(e) => { e.stopPropagation(); handleDeleteCard(card.id); }}
                                      title="Excluir card"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        {canEdit('AI_PROJECTS') && cards.length === 0 && (
                          <button
                            className="btn btn-ghost btn-sm w-full"
                            style={{ marginTop: '4px', opacity: 0.5 }}
                            onClick={() => openCardCreate(col)}
                          >
                            + Adicionar card
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </Droppable>
              );
            })}
          </div>
        </DragDropContext>
      )}

      {/* Project modal */}
      {showProjectModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Novo Projeto</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowProjectModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Nome *</label>
                <input className="form-input" value={projectForm.name} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} placeholder="Nome do projeto" />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={projectForm.description} onChange={e => setProjectForm({ ...projectForm, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleCreateProject}>Criar Projeto</button>
            </div>
          </div>
        </div>
      )}

      {/* Card modal */}
      {showCardModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingCard ? 'Editar Card' : 'Novo Card'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCardModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input className="form-input" value={cardForm.title} onChange={e => setCardForm({ ...cardForm, title: e.target.value })} placeholder="Título do card" autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={cardForm.description} onChange={e => setCardForm({ ...cardForm, description: e.target.value })} placeholder="Descreva o que precisa ser feito..." />
              </div>
              <div className="flex gap-4">
                <div className="form-group flex-1">
                  <label className="form-label">Prioridade</label>
                  <select className="form-select" value={cardForm.priority} onChange={e => setCardForm({ ...cardForm, priority: e.target.value })}>
                    <option value="LOW">🟢 Baixa</option>
                    <option value="MEDIUM">🟡 Média</option>
                    <option value="HIGH">🔴 Alta</option>
                    <option value="URGENT">🚨 Urgente</option>
                  </select>
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Data de vencimento</label>
                  <input type="date" className="form-input" value={cardForm.dueDate} onChange={e => setCardForm({ ...cardForm, dueDate: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCardModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSaveCard}>{editingCard ? 'Atualizar' : 'Criar'} Card</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIProjectsPage;
