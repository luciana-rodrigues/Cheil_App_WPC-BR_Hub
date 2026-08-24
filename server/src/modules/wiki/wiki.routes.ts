import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';
import { toJsonString, parseWikiPage } from '../../utils/json';

const router = Router();

// GET /api/wiki - List pages (tree structure)
router.get('/', authenticate, checkPermission('WIKI', 'canView'), async (_req, res) => {
  try {
    const pages = await prisma.wikiPage.findMany({
      where: { parentId: null },
      include: {
        children: {
          include: {
            children: { include: { children: true } },
          },
          orderBy: { order: 'asc' },
        },
        author: { select: { id: true, name: true } },
      },
      orderBy: { order: 'asc' },
    });
    res.json(pages.map(parseWikiPage));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar páginas' });
  }
});

// GET /api/wiki/:id
router.get('/:id', authenticate, checkPermission('WIKI', 'canView'), async (req, res) => {
  try {
    const page = await prisma.wikiPage.findUnique({
      where: { id: req.params.id },
      include: {
        children: { orderBy: { order: 'asc' } },
        author: { select: { id: true, name: true } },
      },
    });
    if (!page) return res.status(404).json({ error: 'Página não encontrada' });
    res.json(parseWikiPage(page));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar página' });
  }
});

// POST /api/wiki
router.post('/', authenticate, checkPermission('WIKI', 'canEdit'), async (req: AuthRequest, res) => {
  try {
    const { title, content, parentId, icon, isExcalidraw, excalidrawData } = req.body;
    const page = await prisma.wikiPage.create({
      data: {
        title: title || 'Nova Página',
        content: toJsonString(content),
        parentId,
        icon,
        isExcalidraw: isExcalidraw || false,
        excalidrawData: toJsonString(excalidrawData),
        authorId: req.user!.id,
      },
    });
    res.status(201).json(parseWikiPage(page));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar página' });
  }
});

// PUT /api/wiki/:id
router.put('/:id', authenticate, checkPermission('WIKI', 'canEdit'), async (req, res) => {
  try {
    const { title, content, parentId, icon, order, isExcalidraw, excalidrawData } = req.body;
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = toJsonString(content);
    if (parentId !== undefined) updateData.parentId = parentId;
    if (icon !== undefined) updateData.icon = icon;
    if (order !== undefined) updateData.order = order;
    if (isExcalidraw !== undefined) updateData.isExcalidraw = isExcalidraw;
    if (excalidrawData !== undefined) updateData.excalidrawData = toJsonString(excalidrawData);

    const page = await prisma.wikiPage.update({
      where: { id: req.params.id },
      data: updateData,
    });
    res.json(parseWikiPage(page));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar página' });
  }
});

// DELETE /api/wiki/:id
router.delete('/:id', authenticate, checkPermission('WIKI', 'canDelete'), async (req, res) => {
  try {
    await prisma.wikiPage.delete({ where: { id: req.params.id } });
    res.json({ message: 'Página excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir página' });
  }
});

// POST /api/wiki/reorder
router.post('/reorder', authenticate, checkPermission('WIKI', 'canEdit'), async (req, res) => {
  try {
    const { items } = req.body;
    for (const item of items) {
      await prisma.wikiPage.update({
        where: { id: item.id },
        data: { order: item.order, parentId: item.parentId },
      });
    }
    res.json({ message: 'Reordenação realizada' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao reordenar' });
  }
});

export default router;
