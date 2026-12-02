import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App.jsx';
import './index.css';

async function sincronizarStatusBarNativa() {
  if (!Capacitor.isNativePlatform()) return;

  const aplicarEstiloSegunTema = async () => {
    const esOscuro = document.documentElement.classList.contains('dark');
    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({
        color: esOscuro ? '#292524' : '#ffffff'
      });
      await StatusBar.setStyle({
        style: esOscuro ? Style.Dark : Style.Light
      });
    } catch {
      // Ignorar de forma segura en entornos sin soporte completo de StatusBar
    }
  };

  await aplicarEstiloSegunTema();

  const observadorTema = new MutationObserver(() => {
    aplicarEstiloSegunTema();
  });

  observadorTema.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  });
}

sincronizarStatusBarNativa();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);