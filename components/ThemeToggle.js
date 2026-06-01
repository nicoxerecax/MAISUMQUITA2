'use client';

import { useState, useEffect } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const saved = localStorage.getItem('quita-theme') || 'light';
    applyTheme(saved);
  }, []);

  function applyTheme(t) {
    setTheme(t);
    const app = document.getElementById('app-shell');
    if (t === 'dark') app?.setAttribute('data-theme', 'dark');
    else app?.removeAttribute('data-theme');
    localStorage.setItem('quita-theme', t);
  }

  return (
    <button
      onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
      style={{
        width: 36, height: 36, borderRadius: 10,
        border: '1.5px solid var(--border)',
        background: 'var(--bg-alt)',
        cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, transition: 'all 0.2s',
        color: 'var(--text-sub)',
      }}
    >
      {theme === 'dark' ? '☀︎' : '◑'}
    </button>
  );
}
