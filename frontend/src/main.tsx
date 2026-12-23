import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureTextBuilder } from 'troika-three-text';
import sceneFont from '@fontsource/roboto/files/roboto-latin-400-normal.woff?url';
import App from './App';
import './index.css';

configureTextBuilder({ defaultFontURL: new URL(sceneFont, window.location.href).href });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
