import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface UsefulLink {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  icon: string;
  author: { name: string };
}

const EMOJI_OPTIONS = ['🔗', '🌐', '🛠️', '📊', '🎨', '💻', '📱', '🔧', '🔑', '📋', '🚀', '⚡', '🤖', '💡', '🎯', '📝'];

const UsefulLinksPage: React.FC = () => {
  const { canEdit, canDelete } = useAuth();
  const [links, setLinks] = useState<UsefulLink[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingLink, setEditingLink] = useState<UsefulLink | null>(null);
  const [formData, setFormData] = useState({ title: '', url: '', description: '', category: '', icon: '🔗' });

  const loadLinks = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (activeCategory) params.category = activeCategory;
      const { data } = await api.get('/useful-links', { params });
      setLinks(data);
      const cats = [...new Set(data.map((l: UsefulLink) => l.category).filter(Boolean))] as string[];
      setCategories(cats);
    } catch { toast.error('Erro ao carregar links'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadLinks(); }, [search, activeCategory]);

  const openCreate = () => {
    setEditingLink(null);
    setFormData({ title: '', url: '', description: '', category: '', icon: '🔗' });
    setShowModal(true);
  };

  const openEdit = (link: UsefulLink) => {
    setEditingLink(link);
    setFormData({ title: link.title, url: link.url, description: link.description, category: link.category, icon: link.icon || '🔗' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.url) { toast.error('Título e URL são obrigatórios'); return; }
    try {
      if (editingLink) {
        await api.put(`/useful-links/${editingLink.id}`, formData);
        toast.success('Link atualizado!');
      } else {
        await api.post('/useful-links', formData);
        toast.success('Link criado!');
      }
      setShowModal(false);
      loadLinks();
    } catch { toast.error('Erro ao salvar'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar este link?')) return;
    try {
      await api.delete(`/useful-links/${id}`);
      toast.success('Link excluído');
      loadLinks();
    } catch { toast.error('Erro ao excluir'); }
  };

  const groupedLinks = links.reduce((acc, link) => {
    const cat = link.category || 'Geral';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(link);
    return acc;
  }, {} as Record<string, UsefulLink[]>);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">🔗</div>
          <h1>Links Úteis</h1>
          <p>Ferramentas e recursos da equipe</p>
        </div>
        {canEdit('USEFUL_LINKS') && (
          <button className="btn btn-gradient" onClick={openCreate}>+ Novo Link</button>
        )}
      </div>

      <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        <div className="search-bar flex-1" style={{ minWidth: '200px' }}>
          🔍<input placeholder="Buscar links..." value={search} onChange={e => { setSearch(e.target.value); setActiveCategory(null); }} />
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button className={`btn btn-sm ${!activeCategory ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveCategory(null)}>Todos</button>
          {categories.map(cat => (
            <button key={cat} className={`btn btn-sm ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : links.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔗</div>
          <h3>Nenhum link ainda</h3>
          <p>Adicione links e ferramentas úteis para a equipe</p>
          {canEdit('USEFUL_LINKS') && <button className="btn btn-gradient" onClick={openCreate}>+ Adicionar Link</button>}
        </div>
      ) : (
        Object.entries(groupedLinks).map(([category, catLinks]) => (
          <div key={category} style={{ marginBottom: '32px' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '4px', height: '20px', background: 'var(--gradient-primary)', borderRadius: '2px', display: 'inline-block' }} />
              {category} <span className="badge badge-muted">{catLinks.length}</span>
            </h3>
            <div className="links-grid">
              {catLinks.map(link => (
                <div key={link.id} className="link-card">
                  <div className="link-icon">{link.icon || '🔗'}</div>
                  <div className="link-title">{link.title}</div>
                  {link.description && <p className="link-description">{link.description}</p>}
                  <div className="link-url">{link.url}</div>
                  <div className="flex gap-2 mt-4">
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm flex-1" onClick={e => e.stopPropagation()}>
                      Acessar
                    </a>
                    {canEdit('USEFUL_LINKS') && (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(link); }}>Editar</button>
                        {canDelete('USEFUL_LINKS') && (
                          <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(link.id); }}>Excluir</button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingLink ? 'Editar Link' : 'Novo Link'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Ícone</label>
                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  {EMOJI_OPTIONS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setFormData({ ...formData, icon: emoji })}
                      style={{
                        width: '36px', height: '36px', fontSize: '1.2rem', cursor: 'pointer',
                        borderRadius: 'var(--radius-sm)', border: `2px solid ${formData.icon === emoji ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        background: formData.icon === emoji ? 'var(--color-primary-glow)' : 'var(--color-bg-elevated)',
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="Ex: Jira" />
              </div>
              <div className="form-group">
                <label className="form-label">URL *</label>
                <input className="form-input" value={formData.url} onChange={e => setFormData({ ...formData, url: e.target.value })} placeholder="https://..." type="url" />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Para que serve esta ferramenta..." />
              </div>
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <input className="form-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="Ex: Ferramentas, Comunicação..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSave}>{editingLink ? 'Atualizar' : 'Criar'} Link</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsefulLinksPage;
