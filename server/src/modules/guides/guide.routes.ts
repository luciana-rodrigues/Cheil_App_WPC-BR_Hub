import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';

const router = Router();

// Multer config
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, '../../../uploads/guides');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB

// GET /api/guides
router.get('/', authenticate, checkPermission('GUIDES', 'canView'), async (req, res) => {
  try {
    const { category } = req.query;
    const where: any = {};
    if (category) where.category = category as string;
    const guides = await prisma.guide.findMany({
      where,
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(guides);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar guides' });
  }
});

// POST /api/guides
router.post('/', authenticate, checkPermission('GUIDES', 'canEdit'), upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Arquivo é obrigatório' });
    const { title, description, category } = req.body;
    const guide = await prisma.guide.create({
      data: {
        title: title || req.file.originalname,
        description,
        filePath: `/uploads/guides/${req.file.filename}`,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        category,
        authorId: req.user!.id,
      },
    });
    res.status(201).json(guide);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar guide' });
  }
});

// DELETE /api/guides/:id
router.delete('/:id', authenticate, checkPermission('GUIDES', 'canDelete'), async (req, res) => {
  try {
    const guide = await prisma.guide.findUnique({ where: { id: req.params.id } });
    if (!guide) return res.status(404).json({ error: 'Guide não encontrado' });
    // Delete file
    const filePath = path.join(__dirname, '../../../', guide.filePath);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await prisma.guide.delete({ where: { id: req.params.id } });
    res.json({ message: 'Guide excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir guide' });
  }
});

export default router;
