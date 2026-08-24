import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import ReactPlayer from 'react-player';

interface Lesson {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  videoType: string;
  duration: number;
  order: number;
  progress?: { completed: boolean; progressSec: number }[];
}

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  category: string;
  author: { name: string };
  lessons: Lesson[];
  createdAt: string;
}

interface CourseDetail extends Course {
  lessons: Lesson[];
}

/** Extract YouTube Video ID from any format (standard, short, embed, shorts) */
export function getYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

/** Extract Vimeo Video ID */
export function getVimeoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
  return match ? match[1] : null;
}

/** Get best thumbnail for a course or lesson */
export function getVideoThumbnail(url: string): string | null {
  const ytId = getYouTubeId(url);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  return null;
}

export function getCourseThumbnail(course: Course | CourseDetail): string | null {
  if (course.thumbnail) {
    return course.thumbnail.startsWith('http') ? course.thumbnail : `http://localhost:3001${course.thumbnail}`;
  }
  if (course.lessons && course.lessons.length > 0) {
    for (const l of course.lessons) {
      const thumb = getVideoThumbnail(l.videoUrl);
      if (thumb) return thumb;
    }
  }
  return null;
}

/** Dedicated Universal Video Player */
const UniversalVideoPlayer: React.FC<{
  lesson: Lesson;
  onEnded?: () => void;
}> = ({ lesson, onEnded }) => {
  const videoUrl = lesson.videoUrl || '';
  const ytId = getYouTubeId(videoUrl);
  const vimeoId = getVimeoId(videoUrl);
  const isUpload = lesson.videoType === 'upload' || videoUrl.startsWith('/uploads/');
  const fullUploadUrl = isUpload ? (videoUrl.startsWith('http') ? videoUrl : `http://localhost:3001${videoUrl}`) : videoUrl;

  if (ytId) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${ytId}?autoplay=0&rel=0&modestbranding=1&enablejsapi=1`}
        title={lesson.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        style={{ width: '100%', height: '100%', border: 'none' }}
      />
    );
  }

  if (vimeoId) {
    return (
      <iframe
        src={`https://player.vimeo.com/video/${vimeoId}?autoplay=0`}
        title={lesson.title}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        style={{ width: '100%', height: '100%', border: 'none' }}
      />
    );
  }

  if (isUpload || /\.(mp4|webm|ogg|mov|mkv)(\?.*)?$/i.test(videoUrl)) {
    return (
      <video
        src={fullUploadUrl}
        controls
        playsInline
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        onEnded={onEnded}
      />
    );
  }

  return (
    <ReactPlayer
      url={fullUploadUrl}
      controls
      width="100%"
      height="100%"
      onEnded={onEnded}
      config={{
        youtube: { playerVars: { origin: window.location.origin } },
      }}
    />
  );
};

export const TutorialsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { canEdit, canDelete } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', category: '', thumbnail: '' });

  const loadCourses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tutorials/courses');
      setCourses(data);
    } catch {
      toast.error('Erro ao carregar cursos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleCreate = async () => {
    if (!formData.title) {
      toast.error('Título obrigatório');
      return;
    }
    try {
      const { data } = await api.post('/tutorials/courses', formData);
      toast.success('Curso criado!');
      setShowModal(false);
      navigate(`/tutorials/${data.id}`);
    } catch {
      toast.error('Erro ao criar curso');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Deletar este curso?')) return;
    try {
      await api.delete(`/tutorials/courses/${id}`);
      toast.success('Curso excluído');
      loadCourses();
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-header-icon">🎥</div>
          <h1>Tutoriais em Vídeo</h1>
          <p>Aprenda com os cursos e tutoriais da equipe</p>
        </div>
        {canEdit('TUTORIALS') && (
          <button className="btn btn-gradient" onClick={() => setShowModal(true)}>
            + Novo Curso
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-overlay">
          <div className="spinner" />
        </div>
      ) : courses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎥</div>
          <h3>Nenhum curso ainda</h3>
          <p>Crie o primeiro curso para a equipe</p>
          {canEdit('TUTORIALS') && (
            <button className="btn btn-gradient" onClick={() => setShowModal(true)}>
              + Novo Curso
            </button>
          )}
        </div>
      ) : (
        <div className="courses-grid">
          {courses.map((course) => {
            const thumbnail = getCourseThumbnail(course);
            return (
              <div
                key={course.id}
                className="course-card"
                onClick={() => navigate(`/tutorials/${course.id}`)}
                style={{ cursor: 'pointer' }}
              >
                <div className="course-thumbnail" style={{ position: 'relative', overflow: 'hidden' }}>
                  {thumbnail ? (
                    <img
                      src={thumbnail}
                      alt={course.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span>🎬</span>
                  )}
                  {course.lessons && course.lessons.length > 0 && (
                    <span
                      className="badge badge-primary"
                      style={{
                        position: 'absolute',
                        bottom: '8px',
                        right: '8px',
                        fontSize: '11px',
                        backdropFilter: 'blur(8px)',
                      }}
                    >
                      ▶ {course.lessons.length} {course.lessons.length === 1 ? 'aula' : 'aulas'}
                    </span>
                  )}
                </div>
                <div className="course-info">
                  <div className="course-title">{course.title}</div>
                  {course.description && (
                    <p
                      className="text-sm text-muted"
                      style={{
                        marginTop: '4px',
                        marginBottom: '8px',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {course.description}
                    </p>
                  )}
                  <div className="course-meta">
                    {course.category && <span className="badge badge-primary">{course.category}</span>}
                    <span>👤 {course.author?.name || 'Equipe'}</span>
                  </div>
                  {canDelete('TUTORIALS') && (
                    <button
                      className="btn btn-danger btn-sm"
                      style={{ marginTop: '12px', width: '100%' }}
                      onClick={(e) => handleDelete(course.id, e)}
                    >
                      Excluir Curso
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Novo Curso</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input
                  className="form-input"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Como registrar bundle no S.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Sobre o que é este curso..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <input
                  className="form-input"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="Ex: QA, Processos, Ferramentas..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancelar
              </button>
              <button className="btn btn-gradient" onClick={handleCreate}>
                Criar Curso
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const TutorialCoursePage: React.FC = () => {
  const navigate = useNavigate();
  const { id: courseId = '' } = useParams<{ id: string }>();
  const { canEdit, canDelete } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [lessonForm, setLessonForm] = useState({ title: '', description: '', videoUrl: '' });

  const loadCourse = async (id: string) => {
    try {
      const { data } = await api.get(`/tutorials/courses/${id}`);
      setCourse(data);
      if (data.lessons.length > 0) {
        setActiveLesson((prev) => {
          if (!prev) return data.lessons[0];
          const found = data.lessons.find((l: Lesson) => l.id === prev.id);
          return found || data.lessons[0];
        });
      }
    } catch {
      toast.error('Erro ao carregar curso');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) loadCourse(courseId);
  }, [courseId]);

  const handleComplete = async (lessonId: string) => {
    try {
      await api.put(`/tutorials/lessons/${lessonId}/progress`, { completed: true });
      toast.success('Aula marcada como concluída!');
      loadCourse(courseId);
    } catch {
      toast.error('Erro ao atualizar progresso');
    }
  };

  const handleAddLesson = async () => {
    if (!lessonForm.title || !lessonForm.videoUrl) {
      toast.error('Título e URL do vídeo são obrigatórios');
      return;
    }
    try {
      await api.post('/tutorials/lessons', {
        ...lessonForm,
        courseId,
        order: course?.lessons.length || 0,
      });
      toast.success('Aula adicionada com sucesso!');
      setShowAddLesson(false);
      setLessonForm({ title: '', description: '', videoUrl: '' });
      loadCourse(courseId);
    } catch {
      toast.error('Erro ao adicionar aula');
    }
  };

  const handleDeleteLesson = async (lessonId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Excluir esta aula?')) return;
    try {
      await api.delete(`/tutorials/lessons/${lessonId}`);
      toast.success('Aula excluída');
      if (activeLesson?.id === lessonId) {
        setActiveLesson(null);
      }
      loadCourse(courseId);
    } catch {
      toast.error('Erro ao excluir aula');
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="empty-state">
        <p>Curso não encontrado</p>
        <button className="btn btn-secondary" onClick={() => navigate('/tutorials')}>
          ← Voltar para Cursos
        </button>
      </div>
    );
  }

  const completedCount = course.lessons.filter((l) => l.progress?.[0]?.completed).length;
  const progressPct = course.lessons.length > 0 ? (completedCount / course.lessons.length) * 100 : 0;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6" style={{ justifyContent: 'space-between' }}>
        <div className="flex items-center gap-3">
          <button className="btn btn-ghost" onClick={() => navigate('/tutorials')}>
            ← Voltar
          </button>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)' }}>{course.title}</h1>
            <p className="text-sm text-muted">
              {completedCount}/{course.lessons.length} aulas concluídas · {Math.round(progressPct)}% completo
            </p>
          </div>
        </div>
        {canEdit('TUTORIALS') && (
          <button className="btn btn-gradient btn-sm" onClick={() => setShowAddLesson(true)}>
            + Adicionar Aula
          </button>
        )}
      </div>

      <div
        style={{
          width: '100%',
          marginBottom: '16px',
          height: '6px',
          background: 'var(--color-bg-elevated)',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            background: 'var(--gradient-primary)',
            transition: 'width 0.5s ease',
          }}
        />
      </div>

      <div className="video-page">
        <div className="video-player-container">
          {activeLesson ? (
            <>
              <div className="video-wrapper">
                <UniversalVideoPlayer
                  key={activeLesson.id + activeLesson.videoUrl}
                  lesson={activeLesson}
                  onEnded={() => handleComplete(activeLesson.id)}
                />
              </div>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                  <div>
                    <h2 style={{ fontSize: 'var(--font-size-xl)', marginBottom: '8px' }}>{activeLesson.title}</h2>
                    {activeLesson.description && (
                      <p className="text-sm text-secondary" style={{ lineHeight: 1.6 }}>
                        {activeLesson.description}
                      </p>
                    )}
                  </div>
                  {!activeLesson.progress?.[0]?.completed ? (
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ flexShrink: 0 }}
                      onClick={() => handleComplete(activeLesson.id)}
                    >
                      Concluir Aula
                    </button>
                  ) : (
                    <span className="badge badge-success" style={{ flexShrink: 0, padding: '4px 10px' }}>
                      Concluída
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ minHeight: '300px' }}>
              <div className="empty-state-icon">🎬</div>
              <h3>Selecione uma aula</h3>
              <p>Escolha uma aula na lista ao lado para começar a assistir</p>
            </div>
          )}
        </div>

        <div className="lesson-list">
          <div
            style={{
              padding: '16px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h3 style={{ fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Aulas ({course.lessons.length})
            </h3>
            {canEdit('TUTORIALS') && (
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddLesson(true)} title="Nova Aula">
                +
              </button>
            )}
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {course.lessons.length === 0 ? (
              <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                Nenhuma aula adicionada ainda.
              </div>
            ) : (
              course.lessons.map((lesson, idx) => {
                const thumb = getVideoThumbnail(lesson.videoUrl);
                const isCurrent = activeLesson?.id === lesson.id;
                const isDone = lesson.progress?.[0]?.completed;

                return (
                  <div
                    key={lesson.id}
                    className={`lesson-item ${isCurrent ? 'active' : ''} ${isDone ? 'completed' : ''}`}
                    onClick={() => setActiveLesson(lesson)}
                    style={{ position: 'relative' }}
                  >
                    {thumb ? (
                      <div
                        style={{
                          width: 48,
                          height: 32,
                          borderRadius: 'var(--radius-sm)',
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: '#000',
                          position: 'relative',
                        }}
                      >
                        <img src={thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        {isDone && (
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              background: 'rgba(16, 185, 129, 0.6)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontSize: '12px',
                              fontWeight: 700,
                            }}
                          >
                            ✓
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          flexShrink: 0,
                          background: isDone ? 'var(--color-success)' : 'var(--color-bg-surface)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          border: `1px solid ${isDone ? 'var(--color-success)' : 'var(--color-border)'}`,
                          color: isDone ? 'white' : 'var(--color-text-secondary)',
                        }}
                      >
                        {isDone ? '✓' : idx + 1}
                      </div>
                    )}

                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div
                        className="truncate"
                        style={{
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: isCurrent ? 600 : 400,
                          color: isCurrent ? 'var(--color-primary-light)' : 'inherit',
                        }}
                      >
                        {lesson.title}
                      </div>
                    </div>

                    {canDelete('TUTORIALS') && (
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        style={{ padding: '2px 6px', fontSize: '11px', opacity: 0.6 }}
                        onClick={(e) => handleDeleteLesson(lesson.id, e)}
                        title="Excluir aula"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {showAddLesson && (
        <div className="modal-overlay">
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Nova Aula</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAddLesson(false)}>
                ✕
              </button>
            </div>
            <div>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input
                  className="form-input"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="Ex: Passo 1 - Configurando o ambiente"
                />
              </div>
              <div className="form-group">
                <label className="form-label">URL do Vídeo * (YouTube, Vimeo ou link de vídeo)</label>
                <input
                  className="form-input"
                  value={lessonForm.videoUrl}
                  onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Descrição (opcional)</label>
                <textarea
                  className="form-textarea"
                  value={lessonForm.description}
                  onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                  placeholder="Resumo dos tópicos abordados nesta aula..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddLesson(false)}>
                Cancelar
              </button>
              <button className="btn btn-gradient" onClick={handleAddLesson}>
                Adicionar Aula
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
