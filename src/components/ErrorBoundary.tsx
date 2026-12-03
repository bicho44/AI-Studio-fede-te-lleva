import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Error inesperado en la aplicación.' };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ftl-error-screen">
          <div className="ftl-error-screen__card">
            <h2 className="ftl-error-screen__title">Algo no salió como esperábamos</h2>
            <p className="ftl-error-screen__text">
              Ocurrió un inconveniente al cargar los datos o permisos de esta vista. Podés recargar para continuar.
            </p>
            <button
              type="button"
              className="ftl-button ftl-button--primary"
              onClick={() => window.location.reload()}
            >
              Recargar sitio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
