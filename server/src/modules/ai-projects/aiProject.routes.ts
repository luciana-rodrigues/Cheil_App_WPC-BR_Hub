import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';
import { toJsonString, parseProject, parseCard } from '../../utils/json';


const router = Router();

// GET /api/ai-projects
router.get('/', authenticate, checkPermission('AI_PROJECTS', 'canView'), async (_req, res) => {
  try {
    const projects = await prisma.aIProject.findMany({
      include: {
        author: { select: { id: true, name: true } },
        cards: {
          include: {
            author: { select: { id: true, name: true } },
            assignee: { select: { id: true, name: true } },
          },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(projects.map(parseProject));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar projetos' });
  }
});

// GET /api/ai-projects/:id
router.get('/:id', authenticate, checkPermission('AI_PROJECTS', 'canView'), async (req, res) => {
  try {
    const project = await prisma.aIProject.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true } },
        cards: {
          include: {
            author: { select: { id: true, name: true } },
            assignee: { select: { id: true, name: true } },
          },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });
    res.json(parseProject(project));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar projeto' });
  }
});

// POST /api/ai-projects
router.post('/', authenticate, checkPermission('AI_PROJECTS', 'canEdit'), async (req: AuthRequest, res) => {
  try {
    const { name, description, columns } = req.body;
    const project = await prisma.aIProject.create({
      data: {
        name,
        description,
        columns: toJsonString(columns) || '["BACKLOG","TODO","IN_PROGRESS","REVIEW","DONE"]',
        authorId: req.user!.id,
      },
    });
    res.status(201).json(parseProject(project));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar projeto' });
  }
});

// PUT /api/ai-projects/:id
router.put('/:id', authenticate, checkPermission('AI_PROJECTS', 'canEdit'), async (req, res) => {
  try {
    const { name, description, columns } = req.body;
    const project = await prisma.aIProject.update({
      where: { id: req.params.id },
      data: {
        name,
        description,
        columns: columns !== undefined ? toJsonString(columns) || undefined : undefined,
      },
    });
    res.json(parseProject(project));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar projeto' });
  }
});

// DELETE /api/ai-projects/:id
router.delete('/:id', authenticate, checkPermission('AI_PROJECTS', 'canDelete'), async (req, res) => {
  try {
    await prisma.aIProject.delete({ where: { id: req.params.id } });
    res.json({ message: 'Projeto excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir projeto' });
  }
});

// --- CARDS ---

// POST /api/ai-projects/:projectId/cards
router.post('/:projectId/cards', authenticate, checkPermission('AI_PROJECTS', 'canEdit'), async (req: AuthRequest, res) => {
  try {
    const { title, description, content, status, priority, assigneeId, dueDate } = req.body;
    const card = await prisma.aIProjectCard.create({
      data: {
        title,
        description,
        content: toJsonString(content),
        status: status || 'BACKLOG',
        priority: priority || 'MEDIUM',
        assigneeId,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: req.params.projectId,
        authorId: req.user!.id,
      },
      include: {
        author: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });
    res.status(201).json(parseCard(card));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar card' });
  }
});

// PUT /api/ai-projects/cards/:cardId
router.put('/cards/:cardId', authenticate, checkPermission('AI_PROJECTS', 'canEdit'), async (req, res) => {
  try {
    const { title, description, content, status, priority, assigneeId, order, dueDate } = req.body;
    const card = await prisma.aIProjectCard.update({
      where: { id: req.params.cardId },
      data: {
        title,
        description,
        content: content !== undefined ? toJsonString(content) : undefined,
        status,
        priority,
        assigneeId,
        order,
        dueDate: dueDate ? new Date(dueDate) : undefined,
      },
      include: {
        author: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });
    res.json(parseCard(card));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar card' });
  }
});

// DELETE /api/ai-projects/cards/:cardId
router.delete('/cards/:cardId', authenticate, checkPermission('AI_PROJECTS', 'canDelete'), async (req, res) => {
  try {
    await prisma.aIProjectCard.delete({ where: { id: req.params.cardId } });
    res.json({ message: 'Card excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir card' });
  }
});

export default router;
