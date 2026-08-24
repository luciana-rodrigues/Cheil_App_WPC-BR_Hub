import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  explanation: string;
  category: string;
  author: { name: string };
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const GlossaryPage: React.FC = () => {
  const { canEdit, canDelete } = useAuth();
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedTerm, setSelectedTerm] = useState<GlossaryTerm | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ term: '', definition: '', explanation: '', category: '' });
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadTerms = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (activeLetter) params.letter = activeLetter;
      if (activeCategory) params.category = activeCategory;
      const { data } = await api.get('/glossary', { params });
      setTerms(data);
    } catch {
      toast.error('Erro ao carregar glossário');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const { data } = await api.get('/glossary/categories');
      setCategories(data);
    } catch {}
  };

  useEffect(() => { loadTerms(); }, [search, activeLetter, activeCategory]);
  useEffect(() => { loadCategories(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setFormData({ term: '', definition: '', explanation: '', category: '' });
    setShowModal(true);
  };

  const openEdit = (term: GlossaryTerm) => {
    setEditingId(term.id);
    setFormData({ term: term.term, definition: term.definition, explanation: term.explanation, category: term.category });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.term || !formData.definition) {
      toast.error('Termo e definição são obrigatórios');
      return;
    }
    try {
      if (editingId) {
        await api.put(`/glossary/${editingId}`, formData);
        toast.success('Termo atualizado!');
      } else {
        await api.post('/glossary', formData);
        toast.success('Termo criado!');
      }
      setShowModal(false);
      loadTerms();
    } catch {
      toast.error('Erro ao salvar');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar este termo?')) return;
    try {
      await api.delete(`/glossary/${id}`);
      toast.success('Termo excluído');
      if (selectedTerm?.id === id) setSelectedTerm(null);
      loadTerms();
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  const groupedTerms = ALPHABET.reduce((acc, letter) => {
    const filtered = terms.filter(t => t.term.toUpperCase().startsWith(letter));
    if (filtered.length > 0) acc[letter] = filtered;
    return acc;
  }, {} as Record<string, GlossaryTerm[]>);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">📚</div>
          <h1>Glossário</h1>
          <p>Dicionário de termos e conceitos da equipe</p>
        </div>
        {canEdit('GLOSSARY') && (
          <button className="btn btn-gradient" onClick={openCreate}>+ Novo Termo</button>
        )}
      </div>

      {/* Search + Category filter */}
      <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
        <div className="search-bar flex-1" style={{ minWidth: '200px' }}>
          🔍<input
            placeholder="Buscar termos..."
            value={search}
            onChange={e => { setSearch(e.target.value); setActiveLetter(null); }}
          />
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button
              key={cat}
              className={`btn btn-sm ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Alphabet nav */}
      <div className="alphabet-nav mb-6">
        <button
          className={`alphabet-btn ${!activeLetter ? 'active' : ''}`}
          onClick={() => setActiveLetter(null)}
        >
          ALL
        </button>
        {ALPHABET.map(letter => (
          <button
            key={letter}
            className={`alphabet-btn ${activeLetter === letter ? 'active' : ''}`}
            onClick={() => setActiveLetter(activeLetter === letter ? null : letter)}
          >
            {letter}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : terms.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <h3>Nenhum termo encontrado</h3>
          <p>Tente uma busca diferente ou adicione novos termos</p>
          {canEdit('GLOSSARY') && (
            <button className="btn btn-gradient" onClick={openCreate}>+ Adicionar Termo</button>
          )}
        </div>
      ) : (
        <div>
          {Object.entries(groupedTerms).map(([letter, letterTerms]) => (
            <div key={letter} style={{ marginBottom: '32px' }}>
              <div style={{
                fontSize: '28px', fontWeight: 800, color: 'var(--color-primary-light)',
                marginBottom: '16px', paddingBottom: '8px',
                borderBottom: '2px solid var(--color-primary-glow)',
              }}>
                {letter}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                {letterTerms.map(term => (
                  <div
                    key={term.id}
                    className="glossary-term-card"
                    onClick={() => setSelectedTerm(term)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="glossary-term-name">{term.term}</div>
                      {term.category && <span className="badge badge-primary">{term.category}</span>}
                    </div>
                    <p className="glossary-term-definition">{term.definition}</p>
                    {canEdit('GLOSSARY') && (
                      <div className="flex gap-2 mt-3" onClick={e => e.stopPropagation()}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(term)}>✏️</button>
                        {canDelete('GLOSSARY') && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(term.id)}>🗑️</button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Term detail modal */}
      {selectedTerm && (
        <div className="modal-overlay" onClick={() => setSelectedTerm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ color: 'var(--color-primary-light)' }}>{selectedTerm.term}</h2>
                {selectedTerm.category && <span className="badge badge-primary" style={{ marginTop: '8px' }}>{selectedTerm.category}</span>}
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedTerm(null)}>✕</button>
            </div>
            <div>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px' }}>DEFINIÇÃO</div>
                <p style={{ color: 'var(--color-text-secondary)' }}>{selectedTerm.definition}</p>
              </div>
              {selectedTerm.explanation && (
                <div>
                  <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px' }}>EXPLICAÇÃO DETALHADA</div>
                  <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{selectedTerm.explanation}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Editar Termo' : 'Novo Termo'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Termo *</label>
                <input className="form-input" value={formData.term} onChange={e => setFormData({ ...formData, term: e.target.value })} placeholder="Ex: API" />
              </div>
              <div className="form-group">
                <label className="form-label">Definição curta *</label>
                <input className="form-input" value={formData.definition} onChange={e => setFormData({ ...formData, definition: e.target.value })} placeholder="Definição em uma linha" />
              </div>
              <div className="form-group">
                <label className="form-label">Explicação detalhada</label>
                <textarea className="form-textarea" value={formData.explanation} onChange={e => setFormData({ ...formData, explanation: e.target.value })} placeholder="Explicação completa do termo..." style={{ minHeight: '120px' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <input className="form-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="Ex: Tecnologia, Gestão..." list="categories-list" />
                <datalist id="categories-list">
                  {categories.map(c => <option key={c} value={c} />)}
                </datalist>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleSave}>
                {editingId ? 'Atualizar' : 'Criar'} Termo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlossaryPage;
