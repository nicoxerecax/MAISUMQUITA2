'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useAvatar } from './AvatarContext';

const IconHome = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);
const IconCard = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
  </svg>
);
const IconBank = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/>
    <line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/>
    <polygon points="12 2 20 7 4 7"/>
  </svg>
);
const IconChart = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
    <line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
);
const IconUser = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const NAV_ITEMS = [
  { Icon: IconHome,  label: 'Início',  path: '/dashboard' },
  { Icon: IconCard,  label: 'Dívidas', path: '/dividas' },
  { Icon: IconBank,  label: 'Open',    path: '/transacoes', highlight: true },
  { Icon: IconChart, label: 'Plano',   path: '/plano' },
  { Icon: null,      label: 'Perfil',  path: '/perfil' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { avatarUrl } = useAvatar();

  return (
    <nav className="navbar">
      {NAV_ITEMS.map((item, i) => {
        const active = pathname === item.path;
        const isPerfil = item.path === '/perfil';
        return (
          <button
            key={i}
            className={`nav-btn${item.highlight ? ' highlight' : ''}${active ? ' active' : ''}`}
            onClick={() => router.push(item.path)}
            aria-label={item.label}
            style={{ color: active ? 'var(--teal)' : item.highlight ? 'var(--teal)' : 'var(--text-muted)' }}
          >
            {isPerfil && avatarUrl ? (
              <div style={{
                width: 24, height: 24, borderRadius: '50%', overflow: 'hidden',
                border: active ? '2px solid var(--teal)' : '2px solid var(--border)',
                flexShrink: 0,
              }}>
                <img
                  src={avatarUrl}
                  alt="Perfil"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={() => {}}
                />
              </div>
            ) : (
              isPerfil ? <IconUser /> : <item.Icon />
            )}
            <span className="nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
