import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface Guide {
  id: string;
  title: string;
  description: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  category: string;
  author: { name: string };
  createdAt: string;
}

const GuidesPage: React.FC = () => {
  const { canEdit, canDelete } = useAuth();
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', category: '' });
  const [file, setFile] = useState<File | null>(null);
  const [viewingGuide, setViewingGuide] = useState<Guide | null>(null);

  const loadGuides = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/guides');
      setGuides(data);
    } catch {
      toast.error('Erro ao carregar guides');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadGuides(); }, []);

  const handleUpload = async () => {
    if (!file) { toast.error('Selecione um arquivo'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', formData.title || file.name);
      fd.append('description', formData.description);
      fd.append('category', formData.category);
      await api.post('/guides', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Guide enviado!');
      setShowModal(false);
      setFile(null);
      setFormData({ title: '', description: '', category: '' });
      loadGuides();
    } catch {
      toast.error('Erro ao enviar guide');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar este guide?')) return;
    try {
      await api.delete(`/guides/${id}`);
      toast.success('Guide excluído');
      loadGuides();
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('word') || fileType.includes('document')) return '📝';
    if (fileType.includes('sheet') || fileType.includes('excel')) return '📊';
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('zip') || fileType.includes('rar')) return '🗜️';
    return '📎';
  };

  const isPDF = (fileType: string) => fileType.includes('pdf');

  const groupedGuides = guides.reduce((acc, g) => {
    const cat = g.category || 'Geral';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(g);
    return acc;
  }, {} as Record<string, Guide[]>);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">📄</div>
          <h1>Guides</h1>
          <p>Documentos e guias de referência da equipe</p>
        </div>
        {canEdit('GUIDES') && (
          <button className="btn btn-gradient" onClick={() => setShowModal(true)}>+ Upload Guide</button>
        )}
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : guides.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📄</div>
          <h3>Nenhum guide ainda</h3>
          <p>Faça upload de documentos para compartilhar com a equipe</p>
          {canEdit('GUIDES') && (
            <button className="btn btn-gradient" onClick={() => setShowModal(true)}>+ Upload Guide</button>
          )}
        </div>
      ) : (
        Object.entries(groupedGuides).map(([category, categoryGuides]) => (
          <div key={category} style={{ marginBottom: '32px' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '4px', height: '20px', background: 'var(--gradient-primary)', borderRadius: '2px', display: 'inline-block' }} />
              {category}
              <span className="badge badge-muted">{categoryGuides.length}</span>
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
              {categoryGuides.map(guide => (
                <div key={guide.id} className="card" style={{ cursor: 'default' }}>
                  <div className="flex items-center gap-3 mb-3">
                    <div style={{
                      width: '48px', height: '48px', background: 'var(--color-bg-elevated)',
                      borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0,
                    }}>
                      {getFileIcon(guide.fileType)}
                    </div>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div className="truncate font-semibold">{guide.title}</div>
                      <div className="text-xs text-muted">{formatSize(guide.fileSize)} · {guide.author.name}</div>
                    </div>
                  </div>
                  {guide.description && (
                    <p className="text-sm text-secondary mb-3" style={{ lineClamp: 2 }}>{guide.description}</p>
                  )}
                  <div className="flex gap-2">
                    {isPDF(guide.fileType) && (
                      <button
                        className="btn btn-secondary btn-sm flex-1"
                        onClick={() => setViewingGuide(guide)}
                      >
                        Visualizar
                      </button>
                    )}
                    <a
                      href={`http://localhost:3001${guide.filePath}`}
                      download
                      className="btn btn-secondary btn-sm flex-1"
                    >
                      Download
                    </a>
                    {canDelete('GUIDES') && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(guide.id)}>Excluir</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Upload modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Upload de Guide</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Arquivo *</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.zip"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Título</label>
                <input className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="Nome do documento" />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Descrição do documento..." />
              </div>
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <input className="form-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="Ex: Processos, Técnico, RH..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-gradient" onClick={handleUpload} disabled={uploading}>
                {uploading ? 'Enviando...' : '⬆️ Upload'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF viewer modal */}
      {viewingGuide && (
        <div className="modal-overlay">
          <div className="modal modal-xl" style={{ height: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>{viewingGuide.title}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setViewingGuide(null)}>✕</button>
            </div>
            <div style={{ flex: 1, overflow: 'hidden', borderRadius: 'var(--radius-md)', background: '#fff' }}>
              <iframe
                src={`http://localhost:3001${viewingGuide.filePath}`}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title={viewingGuide.title}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuidesPage;
