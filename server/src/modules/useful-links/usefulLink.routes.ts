import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';

const router = Router();

// GET /api/useful-links
router.get('/', authenticate, checkPermission('USEFUL_LINKS', 'canView'), async (req, res) => {
  try {
    const { category, search } = req.query;
    const where: any = {};
    if (category) where.category = category as string;
    if (search) where.title = { contains: search as string };
    const links = await prisma.usefulLink.findMany({
      where,
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(links);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar links' });
  }
});

// POST /api/useful-links
router.post('/', authenticate, checkPermission('USEFUL_LINKS', 'canEdit'), async (req: AuthRequest, res) => {
  try {
    const { title, url, description, category, icon } = req.body;
    if (!title || !url) return res.status(400).json({ error: 'Título e URL são obrigatórios' });
    const link = await prisma.usefulLink.create({
      data: { title, url, description, category, icon, authorId: req.user!.id },
    });
    res.status(201).json(link);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar link' });
  }
});

// PUT /api/useful-links/:id
router.put('/:id', authenticate, checkPermission('USEFUL_LINKS', 'canEdit'), async (req, res) => {
  try {
    const { title, url, description, category, icon } = req.body;
    const link = await prisma.usefulLink.update({
      where: { id: req.params.id },
      data: { title, url, description, category, icon },
    });
    res.json(link);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar link' });
  }
});

// DELETE /api/useful-links/:id
router.delete('/:id', authenticate, checkPermission('USEFUL_LINKS', 'canDelete'), async (req, res) => {
  try {
    await prisma.usefulLink.delete({ where: { id: req.params.id } });
    res.json({ message: 'Link excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir link' });
  }
});

export default router;
