'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency, filterName, maskPhone } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import Navbar from '../../components/Navbar';
import LGPDModal from '../../components/LGPDModal';

const SALARIO_MINIMO_2026 = 1621.00;

export default function Perfil() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [showLGPD, setShowLGPD] = useState(false);
  const [toast, setToast] = useState(null);
  const [editando, setEditando] = useState(null);
  const [editNome, setEditNome] = useState('');
  const [editTelefone, setEditTelefone] = useState('');
  const [editRenda, setEditRenda] = useState('');
  const [editSenhaAtual, setEditSenhaAtual] = useState('');
  const [editSenhaNova, setEditSenhaNova] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [uploadandoFoto, setUploadandoFoto] = useState(false);
  const fileInputRef = useRef(null);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  async function carregarAvatar(uid) {
    try {
      const { data } = await supabase.storage
        .from('avatars')
        .createSignedUrl(uid, 60 * 60); // URL válida por 1h
      if (data?.signedUrl) setAvatarUrl(data.signedUrl);
    } catch {
      // sem foto ainda, normal
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      carregarAvatar(session.user.id);
      const res = await fetch('/api/perfil', { headers: { 'Content-Type': 'application/json' } });
      if (res.ok) {
        const json = await res.json();
        setPerfil(json.perfil);
      }
    });
  }, [router]);

  async function handleFotoChange(e) {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('Foto deve ter no máximo 2MB.', 'erro');
      return;
    }

    setUploadandoFoto(true);
    try {
      const { error } = await supabase.storage
        .from('avatars')
        .upload(user.id, file, { upsert: true, contentType: file.type });

      if (error) { showToast('Erro ao enviar foto.', 'erro'); return; }

      await carregarAvatar(user.id);
      showToast('Foto atualizada! ✅');
    } catch {
      showToast('Erro ao enviar foto.', 'erro');
    } finally {
      setUploadandoFoto(false);
      e.target.value = '';
    }
  }

  async function removerFoto() {
    if (!user) return;
    setUploadandoFoto(true);
    try {
      await supabase.storage.from('avatars').remove([user.id]);
      setAvatarUrl(null);
      showToast('Foto removida.');
    } catch {
      showToast('Erro ao remover foto.', 'erro');
    } finally {
      setUploadandoFoto(false);
    }
  }

  async function exportarDados() {
    try {
      const res = await fetch('/api/perfil/exportar');
      if (!res.ok) { showToast('Erro ao exportar dados.', 'erro'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'meus-dados-quita.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Dados exportados! ✅');
    } catch { showToast('Erro ao exportar dados.', 'erro'); }
  }

  async function sair() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function deletarConta() {
    if (!confirm('Esta ação é irreversível. Todos os seus dados serão apagados permanentemente. Tem certeza?')) return;
    try {
      await fetch('/api/perfil', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      await supabase.auth.signOut();
      router.replace('/login');
    } catch { showToast('Erro ao deletar conta.', 'erro'); }
  }

  async function salvarNome() {
    if (!editNome.trim()) return;
    setSalvando(true);
    const res = await fetch('/api/perfil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: editNome }),
    });
    setSalvando(false);
    if (res.ok) {
      const json = await res.json();
      setPerfil(json.perfil);
      setEditando(null);
      showToast('Nome atualizado! ✅');
    } else { showToast('Erro ao salvar.', 'erro'); }
  }

  async function salvarTelefone() {
    setSalvando(true);
    const res = await fetch('/api/perfil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telefone: editTelefone }),
    });
    setSalvando(false);
    if (res.ok) {
      const json = await res.json();
      setPerfil(json.perfil);
      setEditando(null);
      showToast('Telefone atualizado! ✅');
    } else { showToast('Erro ao salvar.', 'erro'); }
  }

  async function salvarRenda() {
    const renda = parseCurrency(editRenda);
    if (renda <= 0) { showToast('Valor inválido.', 'erro'); return; }
    setSalvando(true);
    const res = await fetch('/api/perfil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ renda_mensal: renda }),
    });
    setSalvando(false);
    if (res.ok) {
      const json = await res.json();
      setPerfil(json.perfil);
      setEditando(null);
      showToast('Renda atualizada! ✅');
    } else { showToast('Erro ao salvar.', 'erro'); }
  }

  async function salvarSenha() {
    if (!editSenhaNova || editSenhaNova.length < 8) { showToast('Senha deve ter pelo menos 8 caracteres.', 'erro'); return; }
    setSalvando(true);
    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email: user.email, password: editSenhaAtual,
    });
    if (loginErr) { setSalvando(false); showToast('Senha atual incorreta.', 'erro'); return; }
    const { error } = await supabase.auth.updateUser({ password: editSenhaNova });
    setSalvando(false);
    if (error) { showToast('Erro ao atualizar senha.', 'erro'); return; }
    setEditando(null);
    setEditSenhaAtual('');
    setEditSenhaNova('');
    showToast('Senha atualizada! ✅');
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
  const renda = parseFloat(perfil?.renda_mensal) || 0;

  return (
    <div className="app-container">
      {showLGPD && <LGPDModal onConfirm={() => setShowLGPD(false)} onClose={() => setShowLGPD(false)} />}
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFotoChange}
      />

      <div style={{ overflowY: 'auto', flex: 1 }}>
        {/* Header */}
        <div style={{ background: 'linear-gradient(170deg, #0d2847 0%, #0f3460 60%, #112c55 100%)', padding: '40px 20px 40px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(16,217,168,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, position: 'relative' }}>

            {/* Avatar com botão de editar */}
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: avatarUrl ? 'transparent' : 'linear-gradient(135deg, #10D9A8, #0DC499)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 28, fontWeight: 800, color: '#0C2340',
                  boxShadow: '0 8px 24px rgba(16,217,168,0.35)',
                  overflow: 'hidden',
                  opacity: uploadandoFoto ? 0.6 : 1,
                  transition: 'opacity 0.2s',
                }}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Foto de perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  uploadandoFoto ? (
                    <div className="spinner" style={{ width: 24, height: 24, borderTopColor: '#0C2340' }} />
                  ) : initials
                )}
              </div>

              {/* Botão câmera */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadandoFoto}
                style={{
                  position: 'absolute', bottom: 0, right: 0,
                  width: 26, height: 26, borderRadius: '50%',
                  background: 'var(--teal)', border: '2px solid #0f3460',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0C2340" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              </button>
            </div>

            {/* Link remover foto */}
            {avatarUrl && !uploadandoFoto && (
              <button
                onClick={removerFoto}
                style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 11, cursor: 'pointer', marginTop: -6 }}
              >
                Remover foto
              </button>
            )}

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

          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 10 }}>Minha conta</div>

          {/* Editar Nome */}
          <div className="card" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Nome</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{nome}</div>
              </div>
              <button onClick={() => { setEditNome(nome); setEditando('nome'); }}
                style={{ background: 'var(--bg-alt)', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', cursor: 'pointer' }}>
                Editar
              </button>
            </div>
            {editando === 'nome' && (
              <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div className="input-group" style={{ marginBottom: 10 }}>
                  <label>Novo nome</label>
                  <div className="input-wrap">
                    <input value={editNome} onChange={e => setEditNome(filterName(e.target.value))} placeholder="Seu nome completo" autoFocus />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" disabled={!editNome.trim() || salvando} onClick={salvarNome} style={{ flex: 1, padding: '12px' }}>
                    {salvando ? 'Salvando...' : 'Salvar'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => setEditando(null)} style={{ flex: 1, padding: '12px' }}>Cancelar</button>
                </div>
              </div>
            )}
          </div>

          {/* Editar Telefone */}
          <div className="card" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Telefone</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{perfil?.telefone || '—'}</div>
              </div>
              <button onClick={() => { setEditTelefone(perfil?.telefone || ''); setEditando('telefone'); }}
                style={{ background: 'var(--bg-alt)', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', cursor: 'pointer' }}>
                Editar
              </button>
            </div>
            {editando === 'telefone' && (
              <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div className="input-group" style={{ marginBottom: 10 }}>
                  <label>Telefone</label>
                  <div className="input-wrap">
                    <input value={editTelefone} onChange={e => setEditTelefone(maskPhone(e.target.value))} placeholder="(11) 99999-9999" autoFocus />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" disabled={salvando} onClick={salvarTelefone} style={{ flex: 1, padding: '12px' }}>
                    {salvando ? 'Salvando...' : 'Salvar'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => setEditando(null)} style={{ flex: 1, padding: '12px' }}>Cancelar</button>
                </div>
              </div>
            )}
          </div>

          {/* Editar Renda */}
          <div className="card" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Renda mensal</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>
                  {renda > 0 ? `R$ ${renda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'Não informada'}
                </div>
                {renda > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--teal)', marginTop: 2 }}>
                    Recomendado/mês: R$ {(renda * 0.3).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                )}
              </div>
              <button onClick={() => { setEditRenda(renda > 0 ? renda.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''); setEditando('renda'); }}
                style={{ background: 'var(--bg-alt)', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', cursor: 'pointer' }}>
                Editar
              </button>
            </div>
            {editando === 'renda' && (
              <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <button
                    onClick={() => setEditRenda(SALARIO_MINIMO_2026.toLocaleString('pt-BR', { minimumFractionDigits: 2 }))}
                    style={{ flex: 1, padding: '10px 8px', borderRadius: 10, border: '1.5px solid var(--border)', background: 'var(--bg-alt)', fontWeight: 700, fontSize: 12, color: 'var(--text-sub)', cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight:6}}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                    Salário mínimo<br /><span style={{ color: 'var(--teal)' }}>R$ {SALARIO_MINIMO_2026.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </button>
                </div>
                <div className="input-group" style={{ marginBottom: 10 }}>
                  <label>Ou digite sua renda</label>
                  <div className="input-wrap">
                    <span className="prefix">R$</span>
                    <input className="has-prefix" value={editRenda} onChange={e => setEditRenda(maskCurrency(e.target.value))} placeholder="0,00" inputMode="numeric" autoFocus />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" disabled={!editRenda || salvando} onClick={salvarRenda} style={{ flex: 1, padding: '12px' }}>
                    {salvando ? 'Salvando...' : 'Salvar'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => setEditando(null)} style={{ flex: 1, padding: '12px' }}>Cancelar</button>
                </div>
              </div>
            )}
          </div>

          {/* Alterar Senha */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>Senha</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>••••••••</div>
              </div>
              <button onClick={() => setEditando('senha')}
                style={{ background: 'var(--bg-alt)', border: 'none', borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', cursor: 'pointer' }}>
                Alterar
              </button>
            </div>
            {editando === 'senha' && (
              <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div className="input-group" style={{ marginBottom: 10 }}>
                  <label>Senha atual</label>
                  <div className="input-wrap">
                    <input type="password" value={editSenhaAtual} onChange={e => setEditSenhaAtual(e.target.value)} placeholder="Sua senha atual" autoFocus />
                  </div>
                </div>
                <div className="input-group" style={{ marginBottom: 10 }}>
                  <label>Nova senha</label>
                  <div className="input-wrap">
                    <input type="password" value={editSenhaNova} onChange={e => setEditSenhaNova(e.target.value)} placeholder="Mínimo 8 caracteres" />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" disabled={!editSenhaAtual || !editSenhaNova || salvando} onClick={salvarSenha} style={{ flex: 1, padding: '12px' }}>
                    {salvando ? 'Salvando...' : 'Atualizar'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => setEditando(null)} style={{ flex: 1, padding: '12px' }}>Cancelar</button>
                </div>
              </div>
            )}
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 10 }}>Dados e privacidade</div>

          <button className="profile-item" onClick={() => setShowLGPD(true)} style={{ width: '100%' }}>
            <div className="profile-item-icon" style={{ background: 'rgba(16,217,168,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </div>
            <div className="profile-item-text">
              <div className="profile-item-title">Política de privacidade</div>
              <div className="profile-item-sub">LGPD e seus direitos</div>
            </div>
            <span className="profile-item-arrow">›</span>
          </button>

          <button className="profile-item" onClick={exportarDados} style={{ width: '100%' }}>
            <div className="profile-item-icon" style={{ background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </div>
            <div className="profile-item-text">
              <div className="profile-item-title">Exportar meus dados</div>
              <div className="profile-item-sub">Download JSON (LGPD)</div>
            </div>
            <span className="profile-item-arrow">↓</span>
          </button>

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
