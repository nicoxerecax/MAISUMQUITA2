'use client';

import { usePathname, useRouter } from 'next/navigation';

// Config foi movido pra dentro do menu de Perfil (já existe link lá em /perfil),
// abrindo espaço pro item de Open Finance na navbar.
const NAV_ITEMS = [
  { icon: '🏠', label: 'Início',        path: '/dashboard' },
  { icon: '💳', label: 'Dívidas',       path: '/dividas' },
  { icon: '➕', label: '',              path: null, special: true },
  { icon: '📊', label: 'Plano',         path: '/plano' },
  { icon: '🏦', label: 'Open Finance',  path: '/transacoes' },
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
