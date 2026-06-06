'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { validarEmail } from '../../lib/validations';

let tentativas = 0;
let bloqueadoAte = null;

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetEnviado, setResetEnviado] = useState(false);

  const canSubmit = validarEmail(email) && senha.length >= 6 && !loading;

  function showErro(msg) {
    setErro(msg);
    setTimeout(() => setErro(''), 5000);
  }

  async function doLogin(e) {
    e.preventDefault();
    if (bloqueadoAte && new Date() < bloqueadoAte) {
      const seg = Math.ceil((bloqueadoAte - new Date()) / 1000);
      showErro(`Muitas tentativas. Aguarde ${seg}s.`);
      return;
    }
    if (!validarEmail(email)) { showErro('E-mail inválido.'); return; }
    if (!senha) { showErro('Digite sua senha.'); return; }

    setLoading(true);
    setErro('');
    
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });

    if (error) {
      setLoading(false); 
      tentativas++;
      if (tentativas >= 5) {
        bloqueadoAte = new Date(Date.now() + 60000);
        tentativas = 0;
        showErro('Muitas tentativas. Aguarde 60 segundos.');
      } else {
        showErro('E-mail ou senha incorretos.');
      }
      return;
    }

    tentativas = 0;
    bloqueadoAte = null;
    router.replace('/dashboard');
  }

  async function esqueceuSenha() {
    if (!validarEmail(email)) { showErro('Digite um e-mail válido primeiro.'); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) { showErro(error.message); return; }
    setResetEnviado(true);
  }

  return (
    <div className="app-container" style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      <div style={{
        background: 'linear-gradient(170deg, #0d2847 0%, #0f3460 55%, #122d52 100%)',
        padding: '52px 28px 44px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: '-60px', right: '-60px',
          width: '240px', height: '240px',
          background: 'radial-gradient(circle, rgba(16,217,168,0.10) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '-30px', left: '-30px',
          width: '160px', height: '160px',
          background: 'radial-gradient(circle, rgba(16,217,168,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ textAlign: 'center', position: 'relative' }}>
          <div style={{ marginBottom: 18 }}>
            <img
              src="/logo.png"
              alt="Quita"
              style={{
                width: 80, height: 80,
                borderRadius: 24,
                boxShadow: '0 12px 32px rgba(16,217,168,0.25), 0 4px 12px rgba(0,0,0,0.3)',
              }}
            />
          </div>
          <h1 style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 22, fontWeight: 600, color: 'rgba(255,255,255,0.88)',
            letterSpacing: '4px', marginBottom: 6,
            textTransform: 'uppercase',
          }}>QUITA</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.2px' }}>
            Menos dívidas. Mais vida.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
            {['🔐 LGPD', '🏦 Open Finance', '🔒 AES-256'].map(badge => (
              <span key={badge} style={{
                fontSize: 10, fontWeight: 700,
                color: 'rgba(255,255,255,0.45)',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 6, padding: '4px 8px',
                letterSpacing: '0.2px',
              }}>{badge}</span>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: '32px 28px', flex: 1 }}>

        {resetEnviado && (
          <div className="alert alert-success visible">
            <span>📧</span><span>Link enviado! Verifique seu e-mail.</span>
          </div>
        )}
        {erro && (
          <div className="alert alert-error visible">
            <span>⚠️</span><span>{erro}</span>
          </div>
        )}

        <form onSubmit={doLogin}>
          <div className="input-group">
            <label>E-mail</label>
            <div className="input-wrap">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: 8 }}>
            <label>Senha</label>
            <div className="input-wrap">
              <input
                type={mostrarSenha ? 'text' : 'password'}
                value={senha}
                onChange={e => setSenha(e.target.value)}
                placeholder="Sua senha"
                autoComplete="current-password"
              />
              <span className="suffix-icon" onClick={() => setMostrarSenha(v => !v)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>
                {mostrarSenha ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={esqueceuSenha}
            style={{
              background: 'none', border: 'none', color: 'var(--teal)',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
              textAlign: 'right', width: '100%', marginBottom: 24, padding: 0,
            }}
          >
            Esqueci minha senha
          </button>

          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {loading ? <><span className="spinner" />Entrando...</> : 'Entrar'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <span style={{ fontSize: 14, color: 'var(--text-sub)' }}>Não tem conta? </span>
          <button
            onClick={() => router.push('/cadastro')}
            style={{ background: 'none', border: 'none', color: 'var(--teal)', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
          >
            Criar conta grátis
          </button>
        </div>

        <div style={{
          marginTop: 36, paddingTop: 20,
          borderTop: '1px solid var(--border)',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Seus dados são protegidos com criptografia AES-256<br />
            e tratados conforme a LGPD (Lei 13.709/2018).
          </p>
        </div>
      </div>
    </div>
  );
}
