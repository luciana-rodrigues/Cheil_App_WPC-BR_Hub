import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface Asset {
  id: string;
  name: string;
  description: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  category: string;
  author: { name: string };
  createdAt: string;
}

const REPO_INFO: Record<string, { label: string; icon: string; desc: string }> = {
  scom: { label: 'S.com', icon: '🏬', desc: 'Assets do repositório S.com' },
  'shop-app': { label: 'Shop App', icon: '📱', desc: 'Assets do repositório Shop App' },
};

const RepositoryPage: React.FC = () => {
  const { repo } = useParams<{ repo: string }>();
  const { canEdit, canDelete } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', category: '' });
  const [file, setFile] = useState<File | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const repoKey = repo === 'shop-app' ? 'SHOP_APP' : 'SCOM';
  const info = REPO_INFO[repo || ''] || { label: repo, icon: '📦', desc: '' };

  const load = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (activeCategory) params.category = activeCategory;
      const { data } = await api.get(`/repositories/${repoKey}`, { params });
      setAssets(data);
    } catch { toast.error('Erro ao carregar assets'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [repo, activeCategory]);

  const handleUpload = async () => {
    if (!file) { toast.error('Selecione um arquivo'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', formData.name || file.name);
      fd.append('description', formData.description);
      fd.append('category', formData.category);
      await api.post(`/repositories/${repoKey}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Asset enviado!');
      setShowModal(false);
      setFile(null);
      setFormData({ name: '', description: '', category: '' });
      load();
    } catch { toast.error('Erro ao enviar asset'); }
    finally { setUploading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar este asset?')) return;
    try {
      await api.delete(`/repositories/assets/${id}`);
      toast.success('Asset excluído');
      load();
    } catch { toast.error('Erro ao excluir'); }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('image')) return '🖼️';
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('svg')) return '🎨';
    if (fileType.includes('video')) return '🎥';
    if (fileType.includes('zip') || fileType.includes('rar')) return '🗜️';
    if (fileType.includes('json')) return '📋';
    if (fileType.includes('javascript') || fileType.includes('typescript')) return '💻';
    return '📎';
  };

  const isImage = (fileType: string) => fileType.startsWith('image/');

  const categories = [...new Set(assets.map(a => a.category).filter(Boolean))];

  const groupedAssets = activeCategory
    ? { [activeCategory]: assets }
    : assets.reduce((acc, a) => {
        const cat = a.category || 'Geral';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(a);
        return acc;
      }, {} as Record<string, Asset[]>);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">{info.icon}</div>
          <h1>Repositório — {info.label}</h1>
          <p>{info.desc}</p>
        </div>
        {canEdit('REPOSITORIES') && (
          <button className="btn btn-gradient" onClick={() => setShowModal(true)}>⬆️ Upload Asset</button>
        )}
      </div>

      {/* Category filters */}
      {categories.length > 0 && (
        <div className="flex gap-2 mb-6" style={{ flexWrap: 'wrap' }}>
          <button className={`btn btn-sm ${!activeCategory ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveCategory(null)}>Todos</button>
          {categories.map(cat => (
            <button key={cat} className={`btn btn-sm ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}>
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : assets.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">{info.icon}</div>
          <h3>Nenhum asset ainda</h3>
          <p>Faça upload de assets para este repositório</p>
          {canEdit('REPOSITORIES') && (
            <button className="btn btn-gradient" onClick={() => setShowModal(true)}>⬆️ Upload Asset</button>
          )}
        </div>
      ) : (
        Object.entries(groupedAssets).map(([cat, catAssets]) => (
          <div key={cat} style={{ marginBottom: '32px' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '4px', height: '20px', background: 'var(--gradient-primary)', borderRadius: '2px', display: 'inline-block' }} />
              {cat} <span className="badge badge-muted">{catAssets.length}</span>
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
              {catAssets.map(asset => (
                <div key={asset.id} className="card" style={{ padding: '0', overflow: 'hidden', cursor: 'default' }}>
                  {/* Preview */}
                  <div style={{
                    height: '120px', background: 'var(--color-bg-elevated)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderBottom: '1px solid var(--color-border)', overflow: 'hidden',
                  }}>
                    {isImage(asset.fileType) ? (
                      <img
                        src={`http://localhost:3001${asset.filePath}`}
                        alt={asset.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: '3rem' }}>{getFileIcon(asset.fileType)}</span>
                    )}
                  </div>

                  <div style={{ padding: '12px' }}>
                    <div className="truncate font-semibold text-sm" title={asset.name}>{asset.name}</div>
                    <div className="text-xs text-muted" style={{ marginTop: '2px' }}>{formatSize(asset.fileSize)}</div>

                    {asset.description && (
                      <p className="text-xs text-muted" style={{ marginTop: '6px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{asset.description}</p>
                    )}

                    <div className="flex gap-1 mt-3">
                      <a
                        href={`http://localhost:3001${asset.filePath}`}
                        download
                        className="btn btn-secondary btn-sm flex-1"
                        style={{ fontSize: '11px' }}
                      >
                        ⬇️ Download
                      </a>
                      {canDelete('REPOSITORIES') && (
                        <button className="btn btn-danger btn-sm" style={{ fontSize: '11px' }} onClick={() => handleDelete(asset.id)}>🗑️</button>
                      )}
                    </div>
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
              <h2>Upload de Asset — {info.label}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Arquivo *</label>
                <input type="file" className="form-input" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>
              <div className="form-group">
                <label className="form-label">Nome (opcional)</label>
                <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Nome do arquivo" />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <input className="form-input" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="Ex: Ícones, Banners, Scripts..." />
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
    </div>
  );
};

export default RepositoryPage;
