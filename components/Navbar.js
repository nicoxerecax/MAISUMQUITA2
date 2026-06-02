'use client';

import { usePathname, useRouter } from 'next/navigation';

const NAV_ITEMS = [
  { icon: '🏠', label: 'Início',  path: '/dashboard' },
  { icon: '💳', label: 'Dívidas', path: '/dividas' },
  { icon: '➕', label: '',        path: null, special: true },
  { icon: '📊', label: 'Plano',   path: '/plano' },
  { icon: '👤', label: 'Perfil',  path: '/perfil' },
];

export default function Navbar({ onAddDebt }) {
  const pathname = usePathname();
  const router = useRouter();

  function handleSpecial() {
    if (onAddDebt) onAddDebt();
    else router.push('/pagamento');
  }

  return (
    <nav className="navbar">
      {NAV_ITEMS.map((item, i) => (
        <button
          key={i}
          className={`nav-btn${item.special ? ' special' : ''}${pathname === item.path ? ' active' : ''}`}
          onClick={() => item.special ? handleSpecial() : router.push(item.path)}
          aria-label={item.label || 'Registrar pagamento'}
        >
          <span className="nav-icon">{item.icon}</span>
          {!item.special && <span className="nav-label">{item.label}</span>}
        </button>
      ))}
    </nav>
  );
}
