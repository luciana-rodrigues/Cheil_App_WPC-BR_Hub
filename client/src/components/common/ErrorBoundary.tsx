import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught React Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '32px',
          margin: '24px',
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid var(--color-danger)',
          borderRadius: 'var(--radius-lg)',
          color: 'var(--color-text-primary)',
        }}>
          <h2 style={{ color: 'var(--color-danger)', marginBottom: '8px' }}>
            ⚠️ {this.props.fallbackTitle || 'Ocorreu um erro ao carregar este componente'}
          </h2>
          <p style={{ marginBottom: '16px', color: 'var(--color-text-secondary)' }}>
            {this.state.error?.message || 'Erro desconhecido'}
          </p>
          {this.state.error?.stack && (
            <pre style={{
              background: 'var(--color-bg-base)',
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '12px',
              overflow: 'auto',
              maxHeight: '200px',
              fontFamily: 'monospace',
              color: '#f87171',
            }}>
              {this.state.error.stack}
            </pre>
          )}
          <button
            className="btn btn-secondary btn-sm"
            style={{ marginTop: '16px' }}
            onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
          >
            Tentar novamente
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
