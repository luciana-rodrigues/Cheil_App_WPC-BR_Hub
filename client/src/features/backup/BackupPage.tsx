import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import toast from 'react-hot-toast';

interface BackupRecord {
  id: string;
  filename: string;
  size: string;
  description: string;
  createdAt: string;
}

const BackupPage: React.FC = () => {
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [description, setDescription] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/backup');
      setBackups(data);
    } catch { toast.error('Erro ao carregar backups'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await api.post('/backup/create', { description });
      toast.success('Backup criado com sucesso!');
      setDescription('');
      load();
    } catch { toast.error('Erro ao criar backup. Verifique se o mysqldump está instalado.'); }
    finally { setCreating(false); }
  };

  const handleRestore = async (id: string, filename: string) => {
    if (!window.confirm(`⚠️ Restaurar backup "${filename}"?\n\nEsta ação irá sobrescrever todos os dados atuais do banco de dados.`)) return;
    setRestoring(id);
    try {
      await api.post(`/backup/restore/${id}`);
      toast.success('Backup restaurado com sucesso! Recarregue a página.');
    } catch { toast.error('Erro ao restaurar backup'); }
    finally { setRestoring(null); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deletar este backup?')) return;
    try {
      await api.delete(`/backup/${id}`);
      toast.success('Backup excluído');
      load();
    } catch { toast.error('Erro ao excluir backup'); }
  };

  const formatSize = (size: string | number) => {
    const bytes = Number(size);
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">💾</div>
          <h1>Backup & Restore</h1>
          <p>Gerencie os backups do banco de dados e arquivos do sistema</p>
        </div>
      </div>

      {/* Warning */}
      <div style={{
        background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
        borderRadius: 'var(--radius-lg)', padding: '16px 20px', marginBottom: '24px',
        display: 'flex', alignItems: 'flex-start', gap: '12px',
      }}>
        <span style={{ fontSize: '1.5rem' }}>⚠️</span>
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-warning)', marginBottom: '4px' }}>Atenção</div>
          <p className="text-sm text-secondary">
            O backup cria um dump completo do banco MySQL e copia os arquivos de uploads.
            Para funcionar, o <strong>mysqldump</strong> precisa estar disponível no PATH do sistema.
            A restauração irá sobrescrever todos os dados atuais.
          </p>
        </div>
      </div>

      {/* Create backup */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>Criar Novo Backup</h3>
        <div className="flex gap-4 items-center" style={{ flexWrap: 'wrap' }}>
          <input
            className="form-input flex-1"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Descrição do backup (opcional)..."
            style={{ minWidth: '200px' }}
          />
          <button
            className="btn btn-gradient"
            onClick={handleCreate}
            disabled={creating}
          >
            {creating ? (
              <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Criando...</>
            ) : (
              '💾 Criar Backup'
            )}
          </button>
        </div>
      </div>

      {/* Backups list */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3>Backups Disponíveis</h3>
          <span className="badge badge-muted">{backups.length} backup{backups.length !== 1 ? 's' : ''}</span>
        </div>

        {loading ? (
          <div className="loading-overlay" style={{ minHeight: '100px' }}><div className="spinner" /></div>
        ) : backups.length === 0 ? (
          <div className="empty-state" style={{ padding: '32px' }}>
            <div className="empty-state-icon" style={{ fontSize: '2.5rem' }}>💾</div>
            <h3>Nenhum backup encontrado</h3>
            <p>Crie o primeiro backup do sistema</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Arquivo</th>
                  <th>Descrição</th>
                  <th>Tamanho</th>
                  <th>Data de Criação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {backups.map(backup => (
                  <tr key={backup.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <span>💾</span>
                        <span className="text-sm" style={{ fontFamily: 'monospace' }}>{backup.filename}</span>
                      </div>
                    </td>
                    <td className="text-sm text-muted">{backup.description || '—'}</td>
                    <td>{formatSize(backup.size)}</td>
                    <td className="text-sm">{new Date(backup.createdAt).toLocaleString('pt-BR')}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRestore(backup.id, backup.filename)}
                          disabled={restoring === backup.id}
                        >
                          {restoring === backup.id ? '⏳ Restaurando...' : '🔄 Restaurar'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(backup.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BackupPage;
