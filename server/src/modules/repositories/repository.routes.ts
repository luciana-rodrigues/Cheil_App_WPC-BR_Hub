import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, '../../../uploads/repositories');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// GET /api/repositories/:repo
router.get('/:repo', authenticate, checkPermission('REPOSITORIES', 'canView'), async (req, res) => {
  try {
    const repo = req.params.repo.toUpperCase() as any;
    const { category } = req.query;
    const where: any = { repository: repo };
    if (category) where.category = category as string;

    const assets = await prisma.repositoryAsset.findMany({
      where,
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(assets);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar assets' });
  }
});

// POST /api/repositories/:repo
router.post('/:repo', authenticate, checkPermission('REPOSITORIES', 'canEdit'), upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Arquivo é obrigatório' });
    const repo = req.params.repo.toUpperCase() as any;
    const { name, description, category } = req.body;

    const asset = await prisma.repositoryAsset.create({
      data: {
        name: name || req.file.originalname,
        description,
        filePath: `/uploads/repositories/${req.file.filename}`,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        repository: repo,
        category,
        authorId: req.user!.id,
      },
    });
    res.status(201).json(asset);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar asset' });
  }
});

// DELETE /api/repositories/assets/:id
router.delete('/assets/:id', authenticate, checkPermission('REPOSITORIES', 'canDelete'), async (req, res) => {
  try {
    const asset = await prisma.repositoryAsset.findUnique({ where: { id: req.params.id } });
    if (!asset) return res.status(404).json({ error: 'Asset não encontrado' });
    const filePath = path.join(__dirname, '../../../', asset.filePath);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await prisma.repositoryAsset.delete({ where: { id: req.params.id } });
    res.json({ message: 'Asset excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir asset' });
  }
});

export default router;
