import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../../config/database';
import { authenticate, checkPermission, AuthRequest } from '../../middleware/auth';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, '../../../uploads/tutorials');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } }); // 500MB

// GET /api/tutorials/courses
router.get('/courses', authenticate, checkPermission('TUTORIALS', 'canView'), async (req, res) => {
  try {
    const courses = await prisma.tutorialCourse.findMany({
      include: {
        author: { select: { id: true, name: true } },
        lessons: { select: { id: true }, orderBy: { order: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar cursos' });
  }
});

// GET /api/tutorials/courses/:id
router.get('/courses/:id', authenticate, checkPermission('TUTORIALS', 'canView'), async (req: AuthRequest, res) => {
  try {
    const course = await prisma.tutorialCourse.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, name: true } },
        lessons: {
          orderBy: { order: 'asc' },
          include: {
            progress: { where: { userId: req.user!.id } },
          },
        },
      },
    });
    if (!course) return res.status(404).json({ error: 'Curso não encontrado' });
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar curso' });
  }
});

// POST /api/tutorials/courses
router.post('/courses', authenticate, checkPermission('TUTORIALS', 'canEdit'), upload.single('thumbnail'), async (req: AuthRequest, res) => {
  try {
    const { title, description, category } = req.body;
    const course = await prisma.tutorialCourse.create({
      data: {
        title,
        description,
        category,
        thumbnail: req.file ? `/uploads/tutorials/${req.file.filename}` : null,
        authorId: req.user!.id,
      },
    });
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar curso' });
  }
});

// PUT /api/tutorials/courses/:id
router.put('/courses/:id', authenticate, checkPermission('TUTORIALS', 'canEdit'), async (req, res) => {
  try {
    const { title, description, category } = req.body;
    const course = await prisma.tutorialCourse.update({
      where: { id: req.params.id },
      data: { title, description, category },
    });
    res.json(course);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar curso' });
  }
});

// DELETE /api/tutorials/courses/:id
router.delete('/courses/:id', authenticate, checkPermission('TUTORIALS', 'canDelete'), async (req, res) => {
  try {
    await prisma.tutorialCourse.delete({ where: { id: req.params.id } });
    res.json({ message: 'Curso excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir curso' });
  }
});

// POST /api/tutorials/lessons
router.post('/lessons', authenticate, checkPermission('TUTORIALS', 'canEdit'), upload.single('video'), async (req: AuthRequest, res) => {
  try {
    const { title, description, videoUrl, courseId, order } = req.body;
    const lesson = await prisma.tutorialLesson.create({
      data: {
        title,
        description,
        videoUrl: req.file ? `/uploads/tutorials/${req.file.filename}` : videoUrl,
        videoType: req.file ? 'upload' : 'url',
        courseId,
        order: order ? parseInt(order) : 0,
      },
    });
    res.status(201).json(lesson);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar aula' });
  }
});

// PUT /api/tutorials/lessons/:id/progress
router.put('/lessons/:id/progress', authenticate, async (req: AuthRequest, res) => {
  try {
    const { completed, progressSec } = req.body;
    const progress = await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: req.user!.id,
          lessonId: req.params.id,
        },
      },
      update: { completed, progressSec },
      create: {
        userId: req.user!.id,
        lessonId: req.params.id,
        completed: completed || false,
        progressSec: progressSec || 0,
      },
    });
    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar progresso' });
  }
});

// DELETE /api/tutorials/lessons/:id
router.delete('/lessons/:id', authenticate, checkPermission('TUTORIALS', 'canDelete'), async (req, res) => {
  try {
    await prisma.tutorialLesson.delete({ where: { id: req.params.id } });
    res.json({ message: 'Aula excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir aula' });
  }
});

export default router;
