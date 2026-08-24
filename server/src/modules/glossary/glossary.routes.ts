import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';

const router = Router();

// GET /api/glossary
router.get('/', authenticate, checkPermission('GLOSSARY', 'canView'), async (req, res) => {
  try {
    const { search, category, letter } = req.query;
    const where: any = {};
    if (search) where.term = { contains: search as string };
    if (category) where.category = category as string;
    if (letter) where.term = { startsWith: letter as string };

    const terms = await prisma.glossaryTerm.findMany({
      where,
      include: { author: { select: { id: true, name: true } } },
      orderBy: { term: 'asc' },
    });
    res.json(terms);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar termos' });
  }
});

// GET /api/glossary/categories
router.get('/categories', authenticate, async (_req, res) => {
  try {
    const categories = await prisma.glossaryTerm.findMany({
      select: { category: true },
      distinct: ['category'],
      where: { category: { not: null } },
    });
    res.json(categories.map(c => c.category).filter(Boolean));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar categorias' });
  }
});

// GET /api/glossary/:id
router.get('/:id', authenticate, checkPermission('GLOSSARY', 'canView'), async (req, res) => {
  try {
    const term = await prisma.glossaryTerm.findUnique({
      where: { id: req.params.id },
      include: { author: { select: { id: true, name: true } } },
    });
    if (!term) return res.status(404).json({ error: 'Termo não encontrado' });
    res.json(term);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar termo' });
  }
});

// POST /api/glossary
router.post('/', authenticate, checkPermission('GLOSSARY', 'canEdit'), async (req: AuthRequest, res) => {
  try {
    const { term, definition, explanation, category } = req.body;
    if (!term || !definition) {
      return res.status(400).json({ error: 'Termo e definição são obrigatórios' });
    }
    const newTerm = await prisma.glossaryTerm.create({
      data: { term, definition, explanation, category, authorId: req.user!.id },
    });
    res.status(201).json(newTerm);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar termo' });
  }
});

// PUT /api/glossary/:id
router.put('/:id', authenticate, checkPermission('GLOSSARY', 'canEdit'), async (req, res) => {
  try {
    const { term, definition, explanation, category } = req.body;
    const updated = await prisma.glossaryTerm.update({
      where: { id: req.params.id },
      data: { term, definition, explanation, category },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar termo' });
  }
});

// DELETE /api/glossary/:id
router.delete('/:id', authenticate, checkPermission('GLOSSARY', 'canDelete'), async (req, res) => {
  try {
    await prisma.glossaryTerm.delete({ where: { id: req.params.id } });
    res.json({ message: 'Termo excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir termo' });
  }
});

export default router;
