import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import KeepOneApp from '../KeepOneApp';
import './standalone.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <KeepOneApp />
  </StrictMode>,
);
