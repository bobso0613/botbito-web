import './index.css';

import { createRoot } from 'react-dom/client';

import App from './App.tsx';

const backgroundImage = new Image();
backgroundImage.src = `${import.meta.env.BASE_URL}base-background.png`;
backgroundImage.onload = () => {
  document.getElementById('root')?.classList.add('hd');
};

createRoot(document.getElementById('root')!).render(<App />);
