import React from 'react';

interface ComingSoonProps {
  title: string;
  description?: string;
  icon?: string;
}

const ComingSoonPage: React.FC<ComingSoonProps> = ({ title, description, icon = '🚀' }) => (
  <div className="coming-soon">
    <div className="coming-soon-icon">{icon}</div>
    <h2>{title}</h2>
    <p className="text-secondary" style={{ maxWidth: '400px', lineHeight: 1.7 }}>
      {description || 'Esta funcionalidade está em desenvolvimento e será disponibilizada em breve. Aguarde as próximas atualizações!'}
    </p>
    <div style={{
      display: 'flex',
      gap: '12px',
      marginTop: '16px',
      flexWrap: 'wrap',
      justifyContent: 'center',
    }}>
      {['Em desenvolvimento', 'Disponível em breve'].map(tag => (
        <span key={tag} className="badge badge-primary">{tag}</span>
      ))}
    </div>
  </div>
);

export default ComingSoonPage;
