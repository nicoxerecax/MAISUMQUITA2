'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import Navbar from '../../components/Navbar';

const VERSAO = '1.0.0';

export default function Configuracoes() {
  const router = useRouter();
  const [theme, setTheme] = useState('light');
  const [plano, setPlano] = useState('avalanche');
  const [user, setUser] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    const saved = localStorage.getItem('quita-theme') || 'light';
    setTheme(saved);

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      const res = await fetch('/api/perfil');
      if (res.ok) {
        const json = await res.json();
        setPlano(json.perfil?.plano_quitacao || 'avalanche');
      }
    });
  }, [router]);

  function applyTheme(t) {
    setTheme(t);
    const app = document.getElementById('app-shell');
    if (t === 'dark') app?.setAttribute('data-theme', 'dark');
    else app?.removeAttribute('data-theme');
    localStorage.setItem('quita-theme', t);
  }

  async function salvarPlano(novoPlano) {
    setPlano(novoPlano);
    setSalvando(true);
    const res = await fetch('/api/perfil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plano_quitacao: novoPlano }),
    });
    setSalvando(false);
    if (res.ok) showToast('Plano atualizado! ✅');
    else showToast('Erro ao salvar.', 'erro');
  }

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      <div style={{ overflowY: 'auto', flex: 1 }}>
        {/* Header */}
        <div style={{ background: 'linear-gradient(170deg, #0d2847 0%, #0f3460 60%, #112c55 100%)', padding: '40px 20px 32px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '180px', height: '180px', background: 'radial-gradient(circle, rgba(16,217,168,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
          <h2 style={{ color: '#FFF', fontSize: 22, fontWeight: 800, fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Configurações
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 4 }}>Personalize sua experiência</p>
        </div>

        <div style={{ padding: '24px 20px' }}>

          {/* Aparência */}
          <div style={{ marginBottom: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Aparência
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>Tema</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { value: 'light', label: 'Claro', icon: '☀︎' },
                { value: 'dark',  label: 'Escuro', icon: '◑' },
              ].map(({ value, label, icon }) => (
                <button
                  key={value}
                  onClick={() => applyTheme(value)}
                  style={{
                    padding: '14px 0', borderRadius: 12,
                    border: `2px solid ${theme === value ? 'var(--teal)' : 'var(--border)'}`,
                    background: theme === value ? 'var(--teal-bg)' : 'var(--bg-alt)',
                    cursor: 'pointer', transition: 'all 0.15s',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  }}
                >
                  <span style={{ fontSize: 22 }}>{icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: theme === value ? 'var(--teal)' : 'var(--text-sub)' }}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Plano de quitação */}
          <div style={{ marginBottom: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Método de quitação
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Estratégia ativa</div>
            <div style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 14, lineHeight: 1.5 }}>
              Define a ordem das dívidas no seu plano.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { value: 'avalanche', icon: '⚡', label: 'Avalanche', desc: 'Maior juros primeiro — economiza mais dinheiro' },
                { value: 'boladeneve', icon: '⛄', label: 'Bola de neve', desc: 'Menor valor primeiro — mais motivação' },
              ].map(({ value, icon, label, desc }) => (
                <button
                  key={value}
                  onClick={() => salvarPlano(value)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                    borderRadius: 14, border: `2px solid ${plano === value ? 'var(--teal)' : 'var(--border)'}`,
                    background: plano === value ? 'var(--teal-bg)' : 'var(--bg-alt)',
                    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: 24, flexShrink: 0 }}>{icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: plano === value ? 'var(--teal)' : 'var(--text)' }}>{label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
                  </div>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                    border: `2px solid ${plano === value ? 'var(--teal)' : 'var(--border)'}`,
                    background: plano === value ? 'var(--teal)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: '#0C2340',
                  }}>
                    {plano === value ? '✓' : ''}
                  </div>
                </button>
              ))}
            </div>
            {salvando && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, textAlign: 'center' }}>Salvando...</div>}
          </div>

          {/* Segurança */}
          <div style={{ marginBottom: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Segurança
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Autenticação em 2 fatores</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>MFA via e-mail ou app autenticador</div>
                </div>
                <span style={{ fontSize: 12, background: 'var(--bg-alt)', color: 'var(--text-muted)', padding: '4px 10px', borderRadius: 8, fontWeight: 700 }}>Em breve</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Criptografia de dados</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>CPF criptografado com AES-256</div>
                </div>
                <span style={{ fontSize: 12, background: 'var(--teal-bg)', color: 'var(--teal)', padding: '4px 10px', borderRadius: 8, fontWeight: 700 }}>Ativo ✓</span>
              </div>
            </div>
          </div>

          {/* Sobre o app */}
          <div style={{ marginBottom: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Sobre o Quita
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
              <img src="/logo.png" alt="Quita" style={{ width: 52, height: 52, borderRadius: 14 }} />
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.3px' }}>Quita</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Versão {VERSAO}</div>
              </div>
            </div>
            {[
              { label: 'Desenvolvido por', valor: 'Nico · UNA Divinópolis' },
              { label: 'Stack', valor: 'Next.js 14 · Supabase · Vercel' },
              { label: 'Proteção de dados', valor: 'LGPD Compliant' },
              { label: 'Conta', valor: user?.email || '—' },
            ].map(({ label, valor }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
                <span style={{ fontSize: 13, color: 'var(--text)', fontWeight: 700, textAlign: 'right', maxWidth: '55%', wordBreak: 'break-all' }}>{valor}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
      <Navbar />
    </div>
  );
}
