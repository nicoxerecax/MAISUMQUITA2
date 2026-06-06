'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency, maskDate } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import Navbar from '../../components/Navbar';

const COLORS = ['#10D9A8','#3B82F6','#F59E0B','#8B5CF6','#EC4899','#EF4444','#14B8A6','#F97316'];

export default function Dividas() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [modalEditar, setModalEditar] = useState(null); // null | debt object
  const [editForm, setEditForm] = useState({});
  const [mostrarQuitadas, setMostrarQuitadas] = useState(false);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  const loadDebts = useCallback(async (uid) => {
    const res = await fetch(`/api/dividas`);
    const json = await res.json();
    if (json.dividas) {
      setDebts(json.dividas.map(d => ({
        ...d,
        valor: parseFloat(d.valor),
        pago: parseFloat(d.pago || 0),
        juros: parseFloat(d.juros || 0),
      })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      loadDebts(session.user.id);
    });
  }, [router, loadDebts]);

  function abrirEditar(d) {
    setEditForm({
      credor: d.credor,
      valor: d.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
      juros: d.juros ? String(d.juros) : '',
      vencimento: d.vencimento
        ? new Date(d.vencimento + 'T00:00').toLocaleDateString('pt-BR')
        : '',
      pago: d.pago ? d.pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '',
    });
    setModalEditar(d);
  }

  async function salvarEditar() {
    if (!modalEditar || !user) return;
    const valor = parseCurrency(editForm.valor);
    const pago = parseCurrency(editForm.pago || '0');
    if (valor <= 0) { showToast('Valor inválido.', 'erro'); return; }

    const res = await fetch('/api/dividas', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: modalEditar.id,
        userId: user.id,
        credor: editForm.credor,
        valor,
        juros: editForm.juros || null,
        vencimento: editForm.vencimento || null,
        pago,
        status: pago >= valor ? 'quitada' : 'ativa',
      }),
    });
    if (!res.ok) { showToast('Erro ao salvar.', 'erro'); return; }
    await loadDebts(user.id);
    setModalEditar(null);
    showToast('Dívida atualizada! ✅');
  }

  async function quitarDivida(d) {
    if (!confirm(`Marcar "${d.credor}" como quitada?`)) return;
    const res = await fetch('/api/dividas', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: d.id, userId: user.id, pago: d.valor, status: 'quitada' }),
    });
    if (!res.ok) { showToast('Erro ao quitar.', 'erro'); return; }
    await loadDebts(user.id);
    showToast('Dívida quitada! 🎉');
  }

  async function deletarDivida(d) {
    if (!confirm(`Deletar "${d.credor}" permanentemente?`)) return;
    const res = await fetch('/api/dividas', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: d.id, userId: user.id }),
    });
    if (!res.ok) { showToast('Erro ao deletar.', 'erro'); return; }
    await loadDebts(user.id);
    showToast('Dívida removida.');
  }

  const ativas = debts.filter(d => d.status !== 'quitada');
  const quitadas = debts.filter(d => d.status === 'quitada');

  if (!user) return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
    </div>
  );

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      {/* Modal Editar */}
      <div className={`modal-overlay${modalEditar ? ' open' : ''}`} onClick={e => e.target === e.currentTarget && setModalEditar(null)}>
        <div className="modal-box">
          <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
          <div className="modal-header">
            <h3>Editar dívida</h3>
            <button className="modal-close" onClick={() => setModalEditar(null)}>✕</button>
          </div>

          <div className="input-group">
            <label>Credor</label>
            <div className="input-wrap">
              <input value={editForm.credor || ''} onChange={e => setEditForm(p => ({ ...p, credor: e.target.value }))} placeholder="Ex.: Cartão Nubank" />
            </div>
          </div>
          <div className="input-group">
            <label>Valor total</label>
            <div className="input-wrap">
              <span className="prefix">R$</span>
              <input className="has-prefix" value={editForm.valor || ''} onChange={e => setEditForm(p => ({ ...p, valor: maskCurrency(e.target.value) }))} placeholder="0,00" />
            </div>
          </div>
          <div className="input-group">
            <label>Já pago</label>
            <div className="input-wrap">
              <span className="prefix">R$</span>
              <input className="has-prefix" value={editForm.pago || ''} onChange={e => setEditForm(p => ({ ...p, pago: maskCurrency(e.target.value) }))} placeholder="0,00" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group">
              <label>Juros % a.m.</label>
              <div className="input-wrap">
                <input value={editForm.juros || ''} onChange={e => setEditForm(p => ({ ...p, juros: e.target.value }))} placeholder="Ex.: 3.5" />
              </div>
            </div>
            <div className="input-group">
              <label>Vencimento</label>
              <div className="input-wrap">
                <input value={editForm.vencimento || ''} onChange={e => setEditForm(p => ({ ...p, vencimento: maskDate(e.target.value) }))} placeholder="DD/MM/AAAA" />
              </div>
            </div>
          </div>
          <button className="btn btn-primary" disabled={!editForm.credor?.trim() || !editForm.valor} onClick={salvarEditar}>
            Salvar alterações
          </button>
        </div>
      </div>

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Minhas dívidas
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>
            {ativas.length} ativa{ativas.length !== 1 ? 's' : ''} · {quitadas.length} quitada{quitadas.length !== 1 ? 's' : ''}
          </p>
        </div>

        {loading ? (
          [1,2,3].map(i => (
            <div key={i} style={{ borderRadius: 20, padding: 18, marginBottom: 12, border: '1px solid var(--border)' }}>
              <div className="skeleton" style={{ height: 16, width: '55%', marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 12, width: '35%', marginBottom: 14 }} />
              <div className="skeleton" style={{ height: 6, width: '100%' }} />
            </div>
          ))
        ) : ativas.length === 0 && quitadas.length === 0 ? (
          <div className="tip-card">
            <span style={{ fontSize: 28 }}>🎉</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Nenhuma dívida!</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>Adicione dívidas no dashboard para começar.</p>
            </div>
          </div>
        ) : (
          <>
            {ativas.map((d, i) => {
              const pct = d.valor > 0 ? Math.round((d.pago / d.valor) * 100) : 0;
              const color = COLORS[i % COLORS.length];
              const hoje = new Date();
              const vencimento = d.vencimento ? new Date(d.vencimento + 'T00:00') : null;
              const diasVenc = vencimento ? Math.ceil((vencimento - hoje) / 86400000) : null;
              const atrasada = diasVenc !== null && diasVenc < 0;
              const proxima = diasVenc !== null && diasVenc >= 0 && diasVenc <= 7;

              return (
                <div key={d.id} className={`debt-list-item${atrasada ? ' atrasada' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>{d.credor}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {d.juros > 0 && (
                          <span className="status-badge" style={{ background: 'var(--red-bg)', color: 'var(--red)' }}>
                            {d.juros}% a.m.
                          </span>
                        )}
                        {atrasada && <span className="status-badge status-atrasada">Atrasada</span>}
                        {proxima && !atrasada && <span className="status-badge" style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--orange)' }}>Vence em {diasVenc}d</span>}
                        {vencimento && !atrasada && !proxima && (
                          <span className="status-badge" style={{ background: 'var(--bg-alt)', color: 'var(--text-muted)' }}>
                            {vencimento.toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>
                        R$ {d.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                      {d.pago > 0 && (
                        <div style={{ fontSize: 11, color: 'var(--teal)', marginTop: 2 }}>
                          Pago: R$ {d.pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="progress-bar" style={{ marginBottom: 14 }}>
                    <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => abrirEditar(d)}
                      style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: '1.5px solid var(--border)', background: 'transparent', fontWeight: 700, fontSize: 13, color: 'var(--text-sub)', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight:6}}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      Editar
                    </button>
                    <button
                      onClick={() => quitarDivida(d)}
                      style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: '1.5px solid rgba(16,217,168,0.3)', background: 'var(--teal-bg)', fontWeight: 700, fontSize: 13, color: 'var(--teal)', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{marginRight:6}}><polyline points="20 6 9 17 4 12"/></svg>
                      Quitar
                    </button>
                    <button
                      onClick={() => deletarDivida(d)}
                      style={{ width: 40, borderRadius: 10, border: '1.5px solid rgba(231,76,95,0.25)', background: 'var(--red-bg)', fontWeight: 700, fontSize: 16, color: 'var(--red)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                    </button>
                  </div>
                </div>
              );
            })}

            {quitadas.length > 0 && (
              <>
                <button
                  onClick={() => setMostrarQuitadas(v => !v)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', margin: '20px 0 12px', background: 'none', border: 'none',
                    padding: 0, cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Quitadas 🎉 ({quitadas.length})
                  </span>
                  <span style={{ fontSize: 18, color: 'var(--text-muted)', transition: 'transform 0.2s', display: 'inline-block', transform: mostrarQuitadas ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    ›
                  </span>
                </button>
                {mostrarQuitadas && quitadas.map(d => (
                  <div key={d.id} className="debt-list-item" style={{ opacity: 0.6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', textDecoration: 'line-through' }}>{d.credor}</div>
                        <span className="status-badge status-quitada">Quitada ✓</span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>
                        R$ {d.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="progress-bar" style={{ marginTop: 12 }}>
                      <div className="progress-bar-fill" style={{ width: '100%', background: 'var(--teal)' }} />
                    </div>
                    <button onClick={() => deletarDivida(d)} style={{ marginTop: 10, background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                      Remover registro
                    </button>
                  </div>
                ))}
              </>
            )}
          </>
        )}

        <div style={{ height: 20 }} />
      </div>
      <Navbar />
    </div>
  );
}
