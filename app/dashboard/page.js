'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency, maskDate } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import { valorRecomendado, prazoEstimadoSimples, formatarPrazo } from '../../lib/calculadora';
import { TOTAL_GASTOS_FAKE, impactoOpenFinance } from '../../lib/transacoesFake';
import Navbar from '../../components/Navbar';
import ThemeToggle from '../../components/ThemeToggle';

const DEBT_COLORS = ['#10D9A8','#3B82F6','#F59E0B','#8B5CF6','#EC4899','#EF4444','#14B8A6','#F97316'];

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.tipo}`}>
      {toast.msg}
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [debts, setDebts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modal, setModal] = useState({ credor: '', valor: '', juros: '', vencimento: '' });
  const [toast, setToast] = useState(null);
  const [carregando, setCarregando] = useState(true);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

 const loadDebts = useCallback(async (uid) => {
    // CORREÇÃO: Adicionado o ?userId=${uid} para a API saber de quem buscar as dívidas
    const res = await fetch(`/api/dividas?userId=${uid}`);
    const json = await res.json();
    if (json.dividas) {
      setDebts(json.dividas.map(d => ({
        ...d,
        valor: parseFloat(d.valor),
        pago: parseFloat(d.pago || 0),
      })));
    }
    setCarregando(false);
  }, []);

  const loadPerfil = useCallback(async () => {
    try {
      const res = await fetch('/api/perfil', {
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        const json = await res.json();
        setPerfil(json.perfil || null);
      }
    } catch { /* silencioso */ }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      loadDebts(session.user.id);
      loadPerfil();
    });
  }, [router, loadDebts, loadPerfil]);

  // ---- Cálculos ----
  const totalDebt = debts.reduce((s, d) => s + d.valor, 0);
  const totalPago = debts.reduce((s, d) => s + (d.pago || 0), 0);
  const pct = totalDebt > 0 ? Math.round((totalPago / totalDebt) * 100) : 0;
  const restante = totalDebt - totalPago;
  const nome = user?.user_metadata?.nome || user?.email?.split('@')[0] || '';

  // Recomendação baseada em renda
  const renda = parseFloat(perfil?.renda_mensal) || 0;
  const recomendado = useMemo(() => valorRecomendado(renda), [renda]);
  const prazoRecomendado = useMemo(
    () => prazoEstimadoSimples(restante, recomendado),
    [restante, recomendado]
  );

  // Impacto Open Finance: gastos extras reduzem o efetivo disponível
  const impacto = useMemo(
    () => impactoOpenFinance(recomendado, TOTAL_GASTOS_FAKE),
    [recomendado]
  );
  const prazoSemGastos = prazoRecomendado;
  const prazoComGastos = useMemo(
    () => prazoEstimadoSimples(restante, impacto.disponivelEfetivo),
    [restante, impacto.disponivelEfetivo]
  );
  const mesesAtrasados = prazoComGastos > prazoSemGastos ? (prazoComGastos - prazoSemGastos) : 0;

  // Dívidas próximas do vencimento (até 7 dias)
  const hoje = new Date();
  const proximasVencer = debts.filter(d => {
    if (!d.vencimento) return false;
    const venc = new Date(d.vencimento);
    const diff = (venc - hoje) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  });

  // ---- Adicionar dívida ----
  async function addDebtFromDash() {
    if (!modal.credor.trim() || !modal.valor) return;
    const valor = parseCurrency(modal.valor);
    if (valor <= 0) { showToast('Valor inválido.', 'erro'); return; }

    const res = await fetch('/api/dividas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        credor: modal.credor,
        valor,
        juros: modal.juros || null,
        vencimento: modal.vencimento || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) { showToast(json.error || 'Erro ao salvar dívida.', 'erro'); return; }
    await loadDebts(user.id);
    setShowModal(false);
    setModal({ credor: '', valor: '', juros: '', vencimento: '' });
    showToast('Dívida adicionada! ✅');
  }

  if (!user) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
      </div>
    );
  }

  return (
    <div className="app-container">
      <Toast toast={toast} />

      {/* Modal Nova Dívida */}
      <div className={`modal-overlay${showModal ? ' open' : ''}`} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
        <div className="modal-box">
          <div className="modal-handle" style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
          <div className="modal-header">
            <h3>Nova dívida</h3>
            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
          </div>
          <div className="input-group">
            <label>Credor</label>
            <div className="input-wrap">
              <input value={modal.credor} onChange={e => setModal(p => ({ ...p, credor: e.target.value }))} placeholder="Ex.: Cartão Nubank" autoFocus />
            </div>
          </div>
          <div className="input-group">
            <label>Valor total</label>
            <div className="input-wrap">
              <span className="prefix">R$</span>
              <input className="has-prefix" value={modal.valor} onChange={e => setModal(p => ({ ...p, valor: maskCurrency(e.target.value) }))} placeholder="0,00" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group">
              <label>Juros % a.m.</label>
              <div className="input-wrap">
                <input value={modal.juros} onChange={e => setModal(p => ({ ...p, juros: e.target.value }))} placeholder="Ex.: 3.5" />
              </div>
            </div>
            <div className="input-group">
              <label>Vencimento</label>
              <div className="input-wrap">
                <input value={modal.vencimento} onChange={e => setModal(p => ({ ...p, vencimento: maskDate(e.target.value) }))} placeholder="DD/MM/AAAA" />
              </div>
            </div>
          </div>
          <button className="btn btn-primary" disabled={!modal.credor.trim() || !modal.valor} onClick={addDebtFromDash}>
            Adicionar dívida
          </button>
        </div>
      </div>

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' }}>Olá,</p>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>{nome} 👋</h2>
          </div>
          <ThemeToggle />
        </div>

        {/* ===== CARD DE RECOMENDAÇÃO PREMIUM ===== */}
        {renda > 0 && restante > 0 && (
          <div className="rec-card anim-fade-up">
            <div className="rec-icon">💡</div>
            <div className="rec-label">Recomendação personalizada</div>
            <p className="rec-text">
              Com base em sua renda, recomendamos reservar até{' '}
              <span className="rec-highlight">
                R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>{' '}
              por mês para suas dívidas. Seguindo este ritmo, você quitará tudo em{' '}
              <span className="rec-highlight">{formatarPrazo(prazoRecomendado)}</span>!
            </p>
          </div>
        )}

        {/* ===== ALERTA DE IMPACTO OPEN FINANCE ===== */}
        {renda > 0 && restante > 0 && mesesAtrasados > 0 && (
          <div
            onClick={() => router.push('/transacoes')}
            style={{
              background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.3)',
              borderRadius: 14, padding: '12px 16px', marginBottom: 16,
              display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: 22 }}>⚠️</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)' }}>
                Open Finance: gastos extras detectados
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.45 }}>
                R$ {TOTAL_GASTOS_FAKE.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em transações no mês —
                isso pode atrasar seu plano em até <strong>{formatarPrazo(mesesAtrasados)}</strong>. Toque para ver.
              </div>
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: 20 }}>›</span>
          </div>
        )}

        {/* Alerta de vencimento próximo */}
        {proximasVencer.length > 0 && (
          <div style={{
            background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.3)',
            borderRadius: 14, padding: '12px 16px', marginBottom: 16,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: 20 }}>⏰</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orange)' }}>Vencimento próximo</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                {proximasVencer[0].credor} vence em breve
                {proximasVencer.length > 1 ? ` e +${proximasVencer.length - 1}` : ''}
              </div>
            </div>
          </div>
        )}

        {/* Card principal navy */}
        <div className="card-navy-soft anim-fade-up">
          <p style={{ fontSize: 12, opacity: 0.6, marginBottom: 6, fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' }}>Total restante</p>
          <div style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 26, fontWeight: 600, marginBottom: 4, letterSpacing: '-0.3px', opacity: 0.95 }}>
            R$ {restante.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <p style={{ fontSize: 12, opacity: 0.5, marginBottom: 20 }}>
            de R$ {totalDebt.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} total
          </p>
          <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 4, height: 8, overflow: 'hidden', marginBottom: 10 }}>
            <div style={{ height: '100%', borderRadius: 4, background: 'var(--teal)', width: `${pct}%`, transition: 'width 0.9s cubic-bezier(0.34,1.56,0.64,1)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, opacity: 0.7 }}>
            <span>💰 Pago: R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            <span>{pct}% quitado</span>
          </div>
        </div>

        {/* Quick actions */}
        <div className="quick-actions anim-fade-up-delay-1" style={{ marginBottom: 20 }}>
          <button className="quick-btn" onClick={() => setShowModal(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span className="q-label">Nova dívida</span>
          </button>
          <button className="quick-btn" onClick={() => router.push('/pagamento')}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
            </svg>
            <span className="q-label">Registrar pagamento</span>
          </button>
          <button className="quick-btn" onClick={() => router.push('/plano')}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
            <span className="q-label">Ver plano</span>
          </button>
        </div>

        {/* Lista de dívidas */}
        <div className="section-header anim-fade-up-delay-2">
          <span className="section-title">Suas dívidas</span>
          {debts.length > 0 && (
            <button className="section-link" onClick={() => router.push('/dividas')}>Ver todas</button>
          )}
        </div>

        {carregando ? (
          <>
            {[1, 2].map(i => (
              <div key={i} style={{ borderRadius: 16, padding: 18, marginBottom: 12, border: '1px solid var(--border)' }}>
                <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 12, width: '40%' }} />
              </div>
            ))}
          </>
        ) : debts.length === 0 ? (
          <div className="tip-card anim-fade-up-delay-3">
            <span style={{ fontSize: 28 }}>💡</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Comece adicionando uma dívida</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4, lineHeight: 1.5 }}>
                Toque em "+ Nova dívida" para iniciar seu plano de quitação.
              </p>
            </div>
          </div>
        ) : (
          debts.filter(d => {
            const pct = d.valor > 0 ? Math.round((d.pago / d.valor) * 100) : 0;
            return pct < 100;
          }).slice(0, 4).map((d, i) => {
            const pct = d.valor > 0 ? Math.round((d.pago / d.valor) * 100) : 0;
            const color = DEBT_COLORS[i % DEBT_COLORS.length];
            return (
              <div
                key={d.id}
                className="debt-list-item anim-fade-up"
                style={{ animationDelay: `${i * 0.06}s`, cursor: 'pointer' }}
                onClick={() => router.push('/dividas')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.credor}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {d.juros ? `${d.juros}% a.m.` : 'Sem juros'}
                      {d.vencimento ? ` · vence ${new Date(d.vencimento + 'T00:00').toLocaleDateString('pt-BR')}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>
                      R$ {d.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{pct}% quitado</div>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })
        )}

        {debts.filter(d => d.valor > 0 ? Math.round((d.pago / d.valor) * 100) < 100 : true).length > 4 && (
          <button
            className="btn btn-outline"
            onClick={() => router.push('/dividas')}
            style={{ marginTop: 4 }}
          >
            Ver todas as {debts.length} dívidas
          </button>
        )}

        <div style={{ height: 20 }} />
      </div>

      <Navbar />
    </div>
  );
}
