import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, AuthRequest } from '../../middleware/auth';

const router = Router();

// GET /api/todo - Get current user's todo items
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const items = await prisma.todoItem.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ column: 'asc' }, { order: 'asc' }],
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar tarefas' });
  }
});

// POST /api/todo
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { title, description, column, priority, dueDate, reminderAt } = req.body;
    if (!title) return res.status(400).json({ error: 'Título é obrigatório' });
    const item = await prisma.todoItem.create({
      data: {
        title,
        description,
        column: column || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        reminderAt: reminderAt ? new Date(reminderAt) : null,
        userId: req.user!.id,
      },
    });
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar tarefa' });
  }
});

// PUT /api/todo/:id
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const item = await prisma.todoItem.findUnique({ where: { id: req.params.id } });
    if (!item || item.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Sem permissão' });
    }
    const { title, description, column, priority, order, dueDate, reminderAt, completed } = req.body;
    const updated = await prisma.todoItem.update({
      where: { id: req.params.id },
      data: {
        title, description, column, priority, order,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        reminderAt: reminderAt ? new Date(reminderAt) : undefined,
        completed,
      },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar tarefa' });
  }
});

// DELETE /api/todo/:id
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const item = await prisma.todoItem.findUnique({ where: { id: req.params.id } });
    if (!item || item.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Sem permissão' });
    }
    await prisma.todoItem.delete({ where: { id: req.params.id } });
    res.json({ message: 'Tarefa excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir tarefa' });
  }
});

// GET /api/todo/reminders - Get upcoming reminders
router.get('/reminders', authenticate, async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const items = await prisma.todoItem.findMany({
      where: {
        userId: req.user!.id,
        reminderAt: { gte: now },
        completed: false,
      },
      orderBy: { reminderAt: 'asc' },
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar lembretes' });
  }
});

export default router;
