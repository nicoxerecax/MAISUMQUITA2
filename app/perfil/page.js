'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import Navbar from '../../components/Navbar';
import ThemeToggle from '../../components/ThemeToggle';
import LGPDModal from '../../components/LGPDModal';

export default function Perfil() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [showLGPD, setShowLGPD] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      const res = await fetch(`/api/perfil`);
      if (res.ok) {
        const json = await res.json();
        setPerfil(json.perfil);
      }
    });
  }, [router]);

  async function exportarDados() {
    if (!user) return;
    try {
      const res = await fetch(`/api/perfil/exportar`);
      if (!res.ok) { showToast('Erro ao exportar dados.', 'erro'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'meus-dados-quita.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Dados exportados! ✅');
    } catch {
      showToast('Erro ao exportar dados.', 'erro');
    }
  }

  async function sair() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function deletarConta() {
    if (!confirm('Esta ação é irreversível. Todos os seus dados serão apagados permanentemente. Tem certeza?')) return;
    try {
      const res = await fetch('/api/perfil', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) { showToast('Erro ao deletar conta.', 'erro'); return; }
      await supabase.auth.signOut();
      router.replace('/login');
    } catch {
      showToast('Erro ao deletar conta.', 'erro');
    }
  }

  if (!user) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
      </div>
    );
  }

  const nome = perfil?.nome || user?.user_metadata?.nome || user?.email?.split('@')[0] || 'Usuário';
  const email = perfil?.email || user?.email || '';
  const initials = nome.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();

  return (
    <div className="app-container">
      {showLGPD && <LGPDModal onConfirm={() => setShowLGPD(false)} onClose={() => setShowLGPD(false)} />}

      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      <div style={{ overflowY: 'auto', flex: 1 }}>
        {/* Header navy */}
        <div style={{ background: 'linear-gradient(170deg, #0d2847 0%, #0f3460 60%, #112c55 100%)', padding: '40px 20px 40px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(16,217,168,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24, position: 'relative' }}>
            <ThemeToggle />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, position: 'relative' }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'linear-gradient(135deg, #10D9A8, #0DC499)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 800, color: '#0C2340',
              boxShadow: '0 8px 24px rgba(16,217,168,0.35)',
            }}>
              {initials}
            </div>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ color: '#FFF', fontSize: 20, fontWeight: 800 }}>{nome}</h2>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 4 }}>{email}</p>
              {perfil?.plano_quitacao && (
                <div style={{ marginTop: 8, display: 'inline-block', background: 'rgba(16,217,168,0.15)', border: '1px solid rgba(16,217,168,0.3)', borderRadius: 8, padding: '4px 12px', fontSize: 12, color: 'var(--teal)', fontWeight: 700 }}>
                  {perfil.plano_quitacao === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ padding: '24px 20px' }}>

          {/* Menu items */}
          <div style={{ marginBottom: 8 }}>
            <button className="profile-item" onClick={() => router.push('/dividas')}>
              <div className="profile-item-icon" style={{ background: 'rgba(59,130,246,0.1)' }}>💳</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Minhas dívidas</div>
                <div className="profile-item-sub">Gerenciar e editar dívidas</div>
              </div>
              <span className="profile-item-arrow">›</span>
            </button>

            <button className="profile-item" onClick={() => router.push('/plano')}>
              <div className="profile-item-icon" style={{ background: 'rgba(16,217,168,0.1)' }}>📊</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Plano de quitação</div>
                <div className="profile-item-sub">Ver progresso e estimativas</div>
              </div>
              <span className="profile-item-arrow">›</span>
            </button>

            <button className="profile-item" onClick={() => router.push('/relatorios')}>
              <div className="profile-item-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>📈</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Relatórios</div>
                <div className="profile-item-sub">Histórico de pagamentos</div>
              </div>
              <span className="profile-item-arrow">›</span>
            </button>

            <button className="profile-item" onClick={exportarDados}>
              <div className="profile-item-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>📥</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Exportar meus dados</div>
                <div className="profile-item-sub">Download JSON (LGPD)</div>
              </div>
              <span className="profile-item-arrow">↓</span>
            </button>

            <button className="profile-item" onClick={() => router.push('/configuracoes')}>
              <div className="profile-item-icon" style={{ background: 'rgba(100,116,139,0.1)' }}>⚙️</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Configurações</div>
                <div className="profile-item-sub">Tema, plano, segurança</div>
              </div>
              <span className="profile-item-arrow">›</span>
            </button>

            <button className="profile-item" onClick={() => setShowLGPD(true)}>
              <div className="profile-item-icon" style={{ background: 'rgba(16,217,168,0.1)' }}>🔐</div>
              <div className="profile-item-text">
                <div className="profile-item-title">Política de Privacidade</div>
                <div className="profile-item-sub">Seus direitos e LGPD</div>
              </div>
              <span className="profile-item-arrow">›</span>
            </button>
          </div>

          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-outline" onClick={sair}>Sair da conta</button>
            <button className="btn btn-danger" onClick={deletarConta} style={{ fontSize: 14 }}>
              Deletar conta permanentemente
            </button>
          </div>

          <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 20 }}>
            Quita v1.0 · Dados protegidos conforme LGPD
          </p>
        </div>
      </div>

      <Navbar />
    </div>
  );
}
