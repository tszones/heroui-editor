import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app.tsx';
import { prepareTheme } from './lib/theme-store.ts';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

void prepareTheme().finally(() => {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
