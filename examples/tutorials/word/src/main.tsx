import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { WordPage } from './word-page';

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <WordPage />
    </StrictMode>
  );
