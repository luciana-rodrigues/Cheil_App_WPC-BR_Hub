import { Router } from 'express';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';
import { toJsonString, parseTeamMember } from '../../utils/json';


const router = Router();

// GET /api/team
router.get('/', authenticate, checkPermission('TEAM', 'canView'), async (_req, res) => {
  try {
    const members = await prisma.teamMember.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
      orderBy: { user: { name: 'asc' } },
    });
    res.json(members.map(parseTeamMember));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar equipe' });
  }
});

// GET /api/team/birthdays - Upcoming birthdays
router.get('/birthdays', authenticate, async (_req, res) => {
  try {
    const members = await prisma.teamMember.findMany({
      where: { birthday: { not: null } },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });

    const today = new Date();
    const upcoming = members
      .map(m => {
        if (!m.birthday) return null;
        const bday = new Date(m.birthday);
        const nextBirthday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
        if (nextBirthday < today) nextBirthday.setFullYear(today.getFullYear() + 1);
        const daysUntil = Math.ceil((nextBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return { ...m, daysUntil, nextBirthday };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.daysUntil - b.daysUntil);

    res.json(upcoming);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar aniversários' });
  }
});

// GET /api/team/vacations - Current vacations and days off
router.get('/vacations', authenticate, async (_req, res) => {
  try {
    const today = new Date();
    const members = await prisma.teamMember.findMany({
      where: {
        OR: [
          { vacationStart: { lte: today }, vacationEnd: { gte: today } },
          { dayOff: { not: null } },
        ],
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });
    res.json(members.map(parseTeamMember));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar férias/folgas' });
  }
});

// POST /api/team
router.post('/', authenticate, checkPermission('TEAM', 'canEdit'), async (req, res) => {
  try {
    const { userId, position, department, birthday, phone, vacationStart, vacationEnd, dayOff, customIds, notes } = req.body;
    const member = await prisma.teamMember.create({
      data: {
        userId,
        position,
        department,
        birthday: birthday ? new Date(birthday) : null,
        phone,
        vacationStart: vacationStart ? new Date(vacationStart) : null,
        vacationEnd: vacationEnd ? new Date(vacationEnd) : null,
        dayOff,
        customIds: toJsonString(customIds),
        notes,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.status(201).json(parseTeamMember(member));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao adicionar membro' });
  }
});

// PUT /api/team/:id
router.put('/:id', authenticate, checkPermission('TEAM', 'canEdit'), async (req, res) => {
  try {
    const { position, department, birthday, phone, vacationStart, vacationEnd, dayOff, customIds, notes } = req.body;
    const member = await prisma.teamMember.update({
      where: { id: req.params.id },
      data: {
        position,
        department,
        birthday: birthday ? new Date(birthday) : undefined,
        phone,
        vacationStart: vacationStart ? new Date(vacationStart) : undefined,
        vacationEnd: vacationEnd ? new Date(vacationEnd) : undefined,
        dayOff,
        customIds: toJsonString(customIds),
        notes,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json(parseTeamMember(member));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar membro' });
  }
});

// DELETE /api/team/:id
router.delete('/:id', authenticate, checkPermission('TEAM', 'canDelete'), async (req, res) => {
  try {
    await prisma.teamMember.delete({ where: { id: req.params.id } });
    res.json({ message: 'Membro removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover membro' });
  }
});

export default router;
