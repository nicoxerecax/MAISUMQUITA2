'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { validarSenha, forca } from '../../lib/validations';

export default function ResetPassword() {
  const router = useRouter();
  const [sessaoOk, setSessaoOk] = useState(false);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        setErro('Link inválido ou expirado. Solicite um novo link de recuperação.');
        setTimeout(() => router.replace('/login'), 3500);
        return;
      }
      setSessaoOk(true);
    });
  }, [router]);

  const senhaScore  = forca(novaSenha);
  const senhaValida = validarSenha(novaSenha);
  const senhasIguais = novaSenha === confirmar;
  const canSubmit = novaSenha && confirmar && senhasIguais && senhaValida && !loading;

  async function salvar(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setLoading(false);
    if (error) { setErro(error.message); return; }
    setSucesso(true);
    setTimeout(() => router.replace('/login'), 2500);
  }

  return (
    <div className="app-container" style={{ padding: '40px 28px', justifyContent: 'center', minHeight: '100vh' }}>
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <img src="/logo.png" alt="Quita" style={{ width: 72, height: 72, borderRadius: 18, margin: '0 auto 16px', display: 'block' }} />
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 26, color: 'var(--text)' }}>Quita</h1>
        <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>Menos dívidas. Mais Quita.</p>
      </div>

      {erro && <div className="alert alert-error visible"><span>⚠️</span><span>{erro}</span></div>}
      {sucesso && <div className="alert alert-success visible"><span>✅</span><span>Senha alterada com sucesso! Redirecionando...</span></div>}

      {sessaoOk && !sucesso && (
        <form onSubmit={salvar} style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 22, color: 'var(--text)', marginBottom: 6 }}>Criar nova senha</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginBottom: 28 }}>Escolha uma senha forte para proteger sua conta.</p>

          <div className="input-group">
            <label>Nova senha</label>
            <div className="input-wrap">
              <input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} placeholder="Mín. 8 chars, 1 maiúscula, 1 número, 1 especial" />
            </div>
            <div className={`pwd-strength ${senhaScore === 1 ? 'fraca' : senhaScore === 2 ? 'media' : senhaScore === 3 ? 'forte' : ''}`}>
              <span /><span /><span />
            </div>
            {novaSenha && <div className="pwd-strength-label" style={{ color: senhaScore === 1 ? '#E74C5F' : senhaScore === 2 ? '#F5A623' : '#10D9A8' }}>{senhaScore === 1 ? 'Fraca' : senhaScore === 2 ? 'Média' : 'Forte'}</div>}
            {novaSenha && !senhaValida && <div className="input-error-msg visible">Senha fraca — use maiúscula, número e caractere especial</div>}
          </div>

          <div className="input-group">
            <label>Confirmar nova senha</label>
            <div className="input-wrap">
              <input type="password" value={confirmar} onChange={e => setConfirmar(e.target.value)} placeholder="Repita a nova senha" className={confirmar && !senhasIguais ? 'error' : ''} />
            </div>
            {confirmar && !senhasIguais && <div className="input-error-msg visible">As senhas não conferem</div>}
          </div>

          <div className="security-badge" style={{ marginTop: 4 }}>
            <span>🔐</span>
            <span>Sua nova senha será armazenada com criptografia segura.</span>
          </div>

          <button type="submit" className="btn btn-primary" disabled={!canSubmit} style={{ marginTop: 8 }}>
            {loading ? <><span className="spinner" />Salvando...</> : 'Salvar nova senha'}
          </button>
        </form>
      )}
    </div>
  );
}
