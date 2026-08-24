import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import prisma from '../../config/database';
import { authenticate, requireAdmin } from '../../middleware/auth';

const router = Router();

const BACKUP_DIR = path.join(__dirname, '../../../backups');
const DB_FILE = path.join(__dirname, '../../../prisma/wpc_hub.db');
const DB_FILE_ROOT = path.join(__dirname, '../../wpc_hub.db');

// Ensure backup dir exists
fs.mkdirSync(BACKUP_DIR, { recursive: true });

function getActualDbPath(): string {
  if (fs.existsSync(DB_FILE)) return DB_FILE;
  if (fs.existsSync(DB_FILE_ROOT)) return DB_FILE_ROOT;
  const cwdDb = path.join(process.cwd(), 'prisma/wpc_hub.db');
  if (fs.existsSync(cwdDb)) return cwdDb;
  return path.join(process.cwd(), 'wpc_hub.db');
}

// GET /api/backup - List backups
router.get('/', authenticate, requireAdmin, async (_req, res) => {
  try {
    const backups = await prisma.backupRecord.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(backups);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar backups' });
  }
});

// POST /api/backup/create - Create backup
router.post('/create', authenticate, requireAdmin, async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `wpc-hub-backup-${timestamp}.db`;
    const filePath = path.join(BACKUP_DIR, filename);
    const { description } = req.body;

    const currentDb = getActualDbPath();

    if (!fs.existsSync(currentDb)) {
      return res.status(500).json({ error: 'Arquivo do banco de dados SQLite não encontrado' });
    }

    // Direct SQLite file copy backup
    fs.copyFileSync(currentDb, filePath);
    const stats = fs.statSync(filePath);

    const record = await prisma.backupRecord.create({
      data: {
        filename,
        size: stats.size,
        description: description || null,
      },
    });

    res.json({ message: 'Backup criado com sucesso', backup: record });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({ error: 'Erro ao criar backup' });
  }
});

// POST /api/backup/restore/:id - Restore backup
router.post('/restore/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const backup = await prisma.backupRecord.findUnique({
      where: { id: req.params.id },
    });

    if (!backup) return res.status(404).json({ error: 'Backup não encontrado' });

    const filePath = path.join(BACKUP_DIR, backup.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Arquivo de backup não encontrado' });
    }

    const currentDb = getActualDbPath();
    fs.copyFileSync(filePath, currentDb);

    res.json({ message: 'Backup restaurado com sucesso' });
  } catch (error) {
    console.error('Restore error:', error);
    res.status(500).json({ error: 'Erro ao restaurar backup' });
  }
});

// DELETE /api/backup/:id - Delete backup
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const backup = await prisma.backupRecord.findUnique({
      where: { id: req.params.id },
    });
    if (!backup) return res.status(404).json({ error: 'Backup não encontrado' });

    const filePath = path.join(BACKUP_DIR, backup.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await prisma.backupRecord.delete({ where: { id: req.params.id } });
    res.json({ message: 'Backup excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir backup' });
  }
});

export default router;
