import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import ErrorBoundary from '../../components/common/ErrorBoundary';

interface WikiPage {
  id: string;
  title: string;
  icon: string;
  content: any;
  isExcalidraw: boolean;
  excalidrawData: any;
  parentId: string | null;
  children: WikiPage[];
  order: number;
}

// Lazy load heavy components
const BlockNoteEditor = React.lazy(() => import('./BlockNoteEditor'));
const ExcalidrawEmbed = React.lazy(() => import('./ExcalidrawEmbed'));

const WikiTreeItem: React.FC<{
  page: WikiPage;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}> = ({ page, depth, selectedId, onSelect }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <div
        className={`wiki-tree-item ${selectedId === page.id ? 'active' : ''}`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
        onClick={() => { onSelect(page.id); if (page.children.length) setExpanded(!expanded); }}
      >
        {page.children.length > 0 && (
          <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', width: 12 }}>
            {expanded ? '▼' : '▶'}
          </span>
        )}
        <span>{page.icon || '📄'}</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {page.title}
        </span>
      </div>
      {expanded && page.children.map(child => (
        <WikiTreeItem key={child.id} page={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
};

const WikiPage: React.FC = () => {
  const { canEdit } = useAuth();
  const { pageId } = useParams();
  const navigate = useNavigate();

  const [pages, setPages] = useState<WikiPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<WikiPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPages = useCallback(async () => {
    try {
      const { data } = await api.get('/wiki');
      setPages(data);
    } catch {
      toast.error('Erro ao carregar páginas');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPage = useCallback(async (id: string) => {
    try {
      const { data } = await api.get(`/wiki/${id}`);
      setSelectedPage(data);
    } catch {
      toast.error('Erro ao carregar página');
    }
  }, []);

  useEffect(() => { loadPages(); }, [loadPages]);

  useEffect(() => {
    if (pageId) loadPage(pageId);
    else if (!selectedPage && pages.length > 0) {
      navigate(`/wiki/${pages[0].id}`, { replace: true });
    }
  }, [pageId, pages]);

  const createPage = async (parentId?: string) => {
    try {
      const { data } = await api.post('/wiki', {
        title: 'Nova Página',
        icon: '📄',
        parentId,
      });
      await loadPages();
      navigate(`/wiki/${data.id}`);
      toast.success('Página criada!');
    } catch {
      toast.error('Erro ao criar página');
    }
  };

  const createExcalidrawPage = async () => {
    try {
      const { data } = await api.post('/wiki', {
        title: 'Novo Diagrama',
        icon: '✏️',
        isExcalidraw: true,
      });
      await loadPages();
      navigate(`/wiki/${data.id}`);
      toast.success('Diagrama criado!');
    } catch {
      toast.error('Erro ao criar diagrama');
    }
  };

  const saveContent = async (content: any) => {
    if (!selectedPage) return;
    setSaving(true);
    try {
      await api.put(`/wiki/${selectedPage.id}`, { content });
      toast.success('Salvo!', { duration: 1000 });
    } catch {
      toast.error('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const saveExcalidraw = async (excalidrawData: any) => {
    if (!selectedPage) return;
    try {
      await api.put(`/wiki/${selectedPage.id}`, { excalidrawData });
    } catch {
      toast.error('Erro ao salvar diagrama');
    }
  };

  const deletePage = async () => {
    if (!selectedPage || !window.confirm(`Deletar "${selectedPage.title}"?`)) return;
    try {
      await api.delete(`/wiki/${selectedPage.id}`);
      setSelectedPage(null);
      await loadPages();
      navigate('/wiki');
      toast.success('Página excluída');
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  const updateTitle = async (title: string) => {
    if (!selectedPage) return;
    await api.put(`/wiki/${selectedPage.id}`, { title });
    await loadPages();
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="wiki-layout" style={{ height: 'calc(100vh - 128px)' }}>
      {/* Tree */}
      <div className="wiki-tree">
        <div className="flex items-center justify-between mb-4">
          <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Páginas
          </h3>
          {canEdit('WIKI') && (
            <div className="flex gap-2">
              <button className="btn btn-secondary btn-sm" onClick={() => createPage()} title="Nova página">+ Página</button>
              <button className="btn btn-secondary btn-sm" onClick={createExcalidrawPage} title="Novo diagrama">+ Diagrama</button>
            </div>
          )}
        </div>

        {pages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 8px', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
            <p>Nenhuma página ainda</p>
            {canEdit('WIKI') && (
              <button className="btn btn-primary btn-sm" style={{ marginTop: '12px' }} onClick={() => createPage()}>
                Criar primeira página
              </button>
            )}
          </div>
        ) : (
          pages.map(page => (
            <WikiTreeItem
              key={page.id}
              page={page}
              depth={0}
              selectedId={selectedPage?.id || null}
              onSelect={(id) => navigate(`/wiki/${id}`)}
            />
          ))
        )}
      </div>

      {/* Content */}
      <div className="wiki-content">
        {selectedPage ? (
          <>
            {/* Page header */}
            <div style={{
              padding: '16px 24px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}>
              <div className="flex items-center gap-3 flex-1">
                {canEdit('WIKI') ? (
                  <input
                    className="form-input"
                    value={selectedPage.title}
                    onChange={e => setSelectedPage({ ...selectedPage, title: e.target.value })}
                    onBlur={e => updateTitle(e.target.value)}
                    style={{
                      fontSize: 'var(--font-size-xl)',
                      fontWeight: 700,
                      background: 'transparent',
                      border: 'none',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  />
                ) : (
                  <h1 style={{ fontSize: 'var(--font-size-xl)' }}>{selectedPage.title}</h1>
                )}
              </div>
              <div className="flex gap-2">
                {saving && <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', alignSelf: 'center' }}>Salvando...</span>}
                {canEdit('WIKI') && !selectedPage.isExcalidraw && (
                  <button className="btn btn-secondary btn-sm" onClick={() => createPage(selectedPage.id)}>
                    + Subpágina
                  </button>
                )}
                {canEdit('WIKI') && (
                  <button className="btn btn-danger btn-sm" onClick={deletePage}>Excluir</button>
                )}
              </div>
            </div>

            {/* Editor area */}
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <ErrorBoundary fallbackTitle="Editor da Wiki">
                <React.Suspense fallback={<div className="loading-overlay"><div className="spinner" /></div>}>
                  {selectedPage.isExcalidraw ? (
                    <ExcalidrawEmbed
                      key={selectedPage.id}
                      data={selectedPage.excalidrawData}
                      onSave={saveExcalidraw}
                      readOnly={!canEdit('WIKI')}
                    />
                  ) : (
                    <BlockNoteEditor
                      key={selectedPage.id}
                      content={selectedPage.content}
                      onSave={saveContent}
                      readOnly={!canEdit('WIKI')}
                    />
                  )}
                </React.Suspense>
              </ErrorBoundary>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <h3>Selecione uma página</h3>
            <p>Escolha uma página na árvore ao lado para visualizar ou editar</p>
            {canEdit('WIKI') && (
              <button className="btn btn-gradient" onClick={() => createPage()}>
                + Nova Página
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WikiPage;
