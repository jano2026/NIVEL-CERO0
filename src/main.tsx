import {useEffect, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

interface BootWindow extends Window {
  __nivelCeroMounted?: boolean;
  __nivelCeroMarkMounted?: () => void;
  __nivelCeroBootError?: (detail: unknown, isTimeout?: boolean, force?: boolean) => void;
}

const bootWindow = window as BootWindow;

function MountSignal({children}: {children: ReactNode}) {
  useEffect(() => {
    if (bootWindow.__nivelCeroMarkMounted) {
      bootWindow.__nivelCeroMarkMounted();
    } else {
      bootWindow.__nivelCeroMounted = true;
    }
  }, []);
  return children;
}

const rootEl = document.getElementById('root');

try {
  if (!rootEl) {
    throw new Error('No se encontró el contenedor #root.');
  }
  createRoot(rootEl, {
    onUncaughtError: (error) => {
      console.error('Nivel Cero uncaught error:', error);
      bootWindow.__nivelCeroBootError?.(error, false, true);
    },
  }).render(
    <MountSignal>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </MountSignal>
  );
} catch (error) {
  console.error('Nivel Cero boot error:', error);
  bootWindow.__nivelCeroBootError?.(error, false, true);
}
