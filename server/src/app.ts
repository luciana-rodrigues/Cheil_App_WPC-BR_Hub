import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';

// Load env
dotenv.config();

// Import routes
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import wikiRoutes from './modules/wiki/wiki.routes';
import glossaryRoutes from './modules/glossary/glossary.routes';
import guideRoutes from './modules/guides/guide.routes';
import tutorialRoutes from './modules/tutorials/tutorial.routes';
import usefulLinkRoutes from './modules/useful-links/usefulLink.routes';
import aiProjectRoutes from './modules/ai-projects/aiProject.routes';
import todoRoutes from './modules/todo/todo.routes';
import teamRoutes from './modules/team/team.routes';
import repositoryRoutes from './modules/repositories/repository.routes';
import backupRoutes from './modules/backup/backup.routes';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/wiki', wikiRoutes);
app.use('/api/glossary', glossaryRoutes);
app.use('/api/guides', guideRoutes);
app.use('/api/tutorials', tutorialRoutes);
app.use('/api/useful-links', usefulLinkRoutes);
app.use('/api/ai-projects', aiProjectRoutes);
app.use('/api/todo', todoRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/repositories', repositoryRoutes);
app.use('/api/backup', backupRoutes);

// Health check and root route
app.get('/', (_req, res) => {
  res.json({ message: '🚀 WPC-BR Hub API is running', status: 'ok', clientUrl: 'http://localhost:5173', timestamp: new Date().toISOString() });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 WPC-BR Hub API running on http://localhost:${PORT}`);
});

export default app;
