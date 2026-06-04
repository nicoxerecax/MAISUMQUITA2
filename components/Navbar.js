'use client';

import { usePathname, useRouter } from 'next/navigation';

const NAV_ITEMS = [
  { icon: '🏠', label: 'Início',  path: '/dashboard' },
  { icon: '💳', label: 'Dívidas', path: '/dividas' },
  { icon: '🏦', label: 'Open',    path: '/transacoes', highlight: true },
  { icon: '📊', label: 'Plano',   path: '/plano' },
  { icon: '👤', label: 'Perfil',  path: '/perfil' },
];

export default function Navbar({ onAddDebt }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="navbar">
      {NAV_ITEMS.map((item, i) => (
        <button
          key={i}
          className={`nav-btn${item.highlight ? ' highlight' : ''}${pathname === item.path ? ' active' : ''}`}
          onClick={() => router.push(item.path)}
          aria-label={item.label}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
