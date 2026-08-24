import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../../config/database';
import { authenticate, requireAdmin, AuthRequest } from '../../middleware/auth';

const router = Router();

// GET /api/users - List all users (admin only)
router.get('/', authenticate, requireAdmin, async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        permissions: true,
      },
      orderBy: { name: 'asc' },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar usuários' });
  }
});

// POST /api/users - Create user (admin only)
router.post('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { email, password, name, role } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, senha e nome são obrigatórios' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email já cadastrado' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: role || 'VIEWER',
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Create default permissions (all view only)
    const modules = [
      'WIKI', 'GLOSSARY', 'GUIDES', 'TUTORIALS', 'USEFUL_LINKS',
      'AI_PROJECTS', 'TODO', 'TEAM', 'JIRA_MONITOR', 'REPOSITORIES', 'QA', 'REPORTS',
    ];

    await prisma.userPermission.createMany({
      data: modules.map((mod) => ({
        userId: user.id,
        module: mod as any,
        canView: true,
        canEdit: role === 'ADMIN' || role === 'EDITOR',
        canDelete: role === 'ADMIN',
      })),
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Erro ao criar usuário' });
  }
});

// PUT /api/users/:id - Update user (admin only)
router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { email, name, role, isActive, password } = req.body;

    const updateData: any = {};
    if (email) updateData.email = email;
    if (name) updateData.name = name;
    if (role) updateData.role = role;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (password) updateData.password = await bcrypt.hash(password, 12);

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        updatedAt: true,
        permissions: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar usuário' });
  }
});

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Usuário excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir usuário' });
  }
});

// PUT /api/users/:id/permissions - Update user permissions (admin only)
router.put('/:id/permissions', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body; // Array of { module, canView, canEdit, canDelete }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissões devem ser um array' });
    }

    // Upsert each permission
    for (const perm of permissions) {
      await prisma.userPermission.upsert({
        where: {
          userId_module: {
            userId: id,
            module: perm.module,
          },
        },
        update: {
          canView: perm.canView,
          canEdit: perm.canEdit,
          canDelete: perm.canDelete,
        },
        create: {
          userId: id,
          module: perm.module,
          canView: perm.canView,
          canEdit: perm.canEdit,
          canDelete: perm.canDelete,
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { permissions: true },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar permissões' });
  }
});

export default router;
