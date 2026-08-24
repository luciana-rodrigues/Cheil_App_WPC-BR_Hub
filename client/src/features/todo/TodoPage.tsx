import React, { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface TodoItem {
  id: string;
  title: string;
  description: string;
  column: 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  order: number;
  dueDate?: string;
  reminderAt?: string;
  completed: boolean;
}

const PRIORITY_COLORS = { LOW: '#3b82f6', MEDIUM: '#f59e0b', HIGH: '#ef4444' };
const PRIORITY_LABELS = { LOW: '🟢 Baixa', MEDIUM: '🟡 Média', HIGH: '🔴 Alta' };

const COLUMNS = [
  { id: 'TODO', label: 'A Fazer', icon: '📋', color: '#7c3aed' },
  { id: 'IN_PROGRESS', label: 'Em Progresso', icon: '⚙️', color: '#f59e0b' },
  { id: 'DONE', label: 'Concluído', icon: '✅', color: '#10b981' },
];

const TodoPage: React.FC = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<TodoItem | null>(null);
  const [defaultCol, setDefaultCol] = useState<string>('TODO');
  const [formData, setFormData] = useState({
    title: '', description: '', priority: 'MEDIUM',
    dueDate: '', reminderAt: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/todo');
      setItems(data);
    } catch { toast.error('Erro ao carregar tarefas'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // Check reminders every minute
  useEffect(() => {
    const check = () => {
      const now = new Date();
      items.forEach(item => {
        if (!item.reminderAt || item.completed) return;
        const reminderTime = new Date(item.reminderAt);
        const diff = Math.abs(now.getTime() - reminderTime.getTime());
        if (diff < 60000) { // within 1 min
          toast(`⏰ Lembrete: ${item.title}`, { duration: 8000, icon: '🔔' });
        }
      });
    };
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, [items]);

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const newCol = destination.droppableId as 'TODO' | 'IN_PROGRESS' | 'DONE';

    setItems(prev => prev.map(i => i.id === draggableId ? { ...i, column: newCol, order: destination.index } : i));

    try {
      await api.put(`/todo/${draggableId}`, {
        column: newCol,
        order: destination.index,
        completed: newCol === 'DONE',
      });
    } catch { toast.error('Erro ao mover tarefa'); load(); }
  };

  const openCreate = (col: string) => {
    setEditingItem(null);
    setDefaultCol(col);
    setFormData({ title: '', description: '', priority: 'MEDIUM', dueDate: '', reminderAt: '' });
    setShowModal(true);
  };

  const openEdit = (item: TodoItem) => {
    setEditingItem(item);
    setFormData({
      title: item.title, description: item.description || '',
      priority: item.priority,
      dueDate: item.dueDate ? item.dueDate.substring(0, 10) : '',
      reminderAt: item.reminderAt ? item.reminderAt.substring(0, 16) : '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.title) { toast.error('Título é obrigatório'); return; }
    try {
      if (editingItem) {
        await api.put(`/todo/${editingItem.id}`, formData);
        toast.success('Tarefa atualizada!');
      } else {
        await api.post('/todo', { ...formData, column: defaultCol });
        toast.success('Tarefa criada!');
      }
      setShowModal(false);
      load();
    } catch { toast.error('Erro ao salvar tarefa'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar esta tarefa?')) return;
    try {
      await api.delete(`/todo/${id}`);
      toast.success('Tarefa excluída');
      load();
    } catch { toast.error('Erro ao excluir'); }
  };

  const getColumnItems = (col: string) =>
    items.filter(i => i.column === col).sort((a, b) => a.order - b.order);

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">✅</div>
          <h1>Meu TO-DO</h1>
          <p>Seu board pessoal de tarefas — {user?.name}</p>
        </div>
        <button className="btn btn-gradient" onClick={() => openCreate('TODO')}>+ Nova Tarefa</button>
      </div>

      {/* Stats */}
      <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        {COLUMNS.map(col => (
          <div key={col.id} className="card" style={{ flex: '1 0 120px', textAlign: 'center', padding: '16px', borderColor: col.color + '40' }}>
            <div style={{ fontSize: '1.5rem' }}>{col.icon}</div>
            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: col.color }}>{getColumnItems(col.id).length}</div>
            <div className="text-xs text-muted">{col.label}</div>
          </div>
        ))}
        <div className="card" style={{ flex: '1 0 120px', textAlign: 'center', padding: '16px' }}>
          <div style={{ fontSize: '1.5rem' }}>🎯</div>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: 'var(--color-primary-light)' }}>{items.length}</div>
          <div className="text-xs text-muted">Total</div>
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="kanban-board">
          {COLUMNS.map(col => {
            const colItems = getColumnItems(col.id);
            return (
              <Droppable key={col.id} droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    className="kanban-column"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    style={{
                      background: snapshot.isDraggingOver ? col.color + '10' : undefined,
                      borderColor: snapshot.isDraggingOver ? col.color + '40' : undefined,
                    }}
                  >
                    <div className="kanban-column-header">
                      <div className="kanban-column-title" style={{ color: col.color }}>
                        {col.icon} {col.label}
                        <span className="kanban-column-count">{colItems.length}</span>
                      </div>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openCreate(col.id)}>+</button>
                    </div>
                    <div className="kanban-cards">
                      {colItems.map((item, index) => {
                        const isOverdue = item.dueDate && new Date(item.dueDate) < new Date() && !item.completed;
                        return (
                          <Draggable key={item.id} draggableId={item.id} index={index}>
                            {(dragProvided, dragSnapshot) => (
                              <div
                                className="kanban-card"
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                style={{
                                  ...dragProvided.draggableProps.style,
                                  opacity: dragSnapshot.isDragging ? 0.8 : 1,
                                  borderColor: isOverdue ? 'var(--color-danger)' : undefined,
                                }}
                                onClick={() => openEdit(item)}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="kanban-card-title" style={{ textDecoration: item.completed ? 'line-through' : undefined, opacity: item.completed ? 0.6 : 1 }}>
                                    {item.title}
                                  </div>
                                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: PRIORITY_COLORS[item.priority], flexShrink: 0, marginTop: '4px' }} />
                                </div>
                                {item.description && (
                                  <p className="text-xs text-muted" style={{ marginTop: '4px' }}>{item.description}</p>
                                )}
                                <div className="kanban-card-meta">
                                  {item.dueDate && (
                                    <span className={`text-xs ${isOverdue ? '' : 'text-muted'}`} style={{ color: isOverdue ? 'var(--color-danger)' : undefined }}>
                                      📅 {new Date(item.dueDate).toLocaleDateString('pt-BR')} {isOverdue && '⚠️ Atrasado'}
                                    </span>
                                  )}
                                  {item.reminderAt && (
                                    <span className="text-xs text-muted">🔔 {new Date(item.reminderAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                                  )}
                                  <button
                                    className="btn btn-ghost btn-sm"
                                    style={{ padding: '2px 6px', fontSize: '11px', marginLeft: 'auto', opacity: 0.6 }}
                                    onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                                    title="Excluir tarefa"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                      {colItems.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '32px 8px', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)', opacity: 0.5 }}>
                          <div>Arraste itens aqui</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingItem ? 'Editar Tarefa' : 'Nova Tarefa'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="flex gap-4">
                <div className="form-group flex-1">
                  <label className="form-label">Prioridade</label>
                  <select className="form-select" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value })}>
                    <option value="LOW">🟢 Baixa</option>
                    <option value="MEDIUM">🟡 Média</option>
                    <option value="HIGH">🔴 Alta</option>
                  </select>
                </div>
                <div className="form-group flex-1">
                  <label className="form-label">Data de vencimento</label>
                  <input type="date" className="form-input" value={formData.dueDate} onChange={e => setFormData({ ...formData, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">🔔 Lembrete (data e hora)</label>
                <input type="datetime-local" className="form-input" value={formData.reminderAt} onChange={e => setFormData({ ...formData, reminderAt: e.target.value })} />
                <div className="text-xs text-muted" style={{ marginTop: '4px' }}>Você receberá uma notificação neste horário</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSave}>{editingItem ? 'Atualizar' : 'Criar'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodoPage;
