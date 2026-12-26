import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Offline caching and Service Worker lifecycle are managed exclusively by
// vite-plugin-pwa (Workbox) in vite.config.ts to prevent dual-SW contention.
createRoot(document.getElementById('root')!).render(<App />);
