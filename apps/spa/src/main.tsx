import '@fontsource/kaushan-script/400.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './App';
import { createDependencies } from './core/dependencies/create-dependencies';
import { DependenciesProvider } from './core/dependencies/DependenciesContext';
import './style.css';

const root = document.querySelector('#root');
if (!root) {
  throw new Error("L'élément racine de l'application est introuvable.");
}

createRoot(root).render(
  <StrictMode>
    <DependenciesProvider dependencies={createDependencies()}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DependenciesProvider>
  </StrictMode>,
);
