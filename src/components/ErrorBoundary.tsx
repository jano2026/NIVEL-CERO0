import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SAVE_STORAGE_KEY } from '../game/catalog';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error || 'Error desconocido');
    return { hasError: true, message };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Nivel Cero render error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetSave = (): void => {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      window.localStorage.removeItem('nivel_cero_controls_v1');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex h-[100dvh] w-screen items-center justify-center bg-[#12100a] p-6 text-[#f2ecd6]">
        <div className="w-full max-w-md border border-[#5c502c] bg-[#1a160d] p-6 shadow-2xl">
          <h1 className="font-pixel text-3xl font-bold text-[#e8cc61]">Nivel Cero</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#d4cbb0]">
            Ocurrió un error al cargar el juego. Intenta recargar la página o reiniciar los datos
            guardados si el problema continúa.
          </p>
          {this.state.message && (
            <p className="mt-3 break-words border border-[#4a2020] bg-[#1a0d0d] p-2.5 font-mono text-xs text-[#fca5a5]">
              {this.state.message}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] flex-1 bg-[#e8cc61] px-4 py-2 text-sm font-semibold text-[#141109] transition-colors hover:bg-[#f4dc7f]"
            >
              Recargar
            </button>
            <button
              type="button"
              onClick={this.handleResetSave}
              className="min-h-[44px] flex-1 border border-[#5c502c] bg-[#211d13] px-4 py-2 text-sm font-semibold text-[#f2ecd6] transition-colors hover:border-[#dc2626]"
            >
              Reiniciar datos
            </button>
          </div>
        </div>
      </div>
    );
  }
}
