'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import { compararPlanos, formatarPrazo, valorRecomendado } from '../../lib/calculadora';
import Navbar from '../../components/Navbar';

const COLORS = ['#10D9A8','#3B82F6','#F59E0B','#8B5CF6','#EC4899','#EF4444'];

export default function Plano() {
  const router = useRouter();
  const [debts, setDebts] = useState([]);
  const [perfil, setPerfil] = useState(null);
  const [tab, setTab] = useState('avalanche');
  const [loading, setLoading] = useState(true);
  const [pagamentoExtra, setPagamentoExtra] = useState('');
  const [planoSalvo, setPlanoSalvo] = useState('avalanche');

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }

      // Buscar dívidas e plano salvo
      const [dividasRes, perfilRes] = await Promise.all([
        fetch(`/api/dividas`),
        fetch(`/api/perfil`, { headers: { 'Content-Type': 'application/json' } }),
      ]);
      const dividasJson = await dividasRes.json();
      if (dividasJson.dividas) {
        setDebts(dividasJson.dividas.map(d => ({
          ...d,
          valor: parseFloat(d.valor),
          pago: parseFloat(d.pago || 0),
          juros: parseFloat(d.juros || 0),
        })));
      }
      if (perfilRes.ok) {
        const perfilJson = await perfilRes.json();
        setPerfil(perfilJson.perfil || null);
        const plano = perfilJson.perfil?.plano_quitacao || 'avalanche';
        setTab(plano);
        setPlanoSalvo(plano);
      }
      setLoading(false);
    });
  }, [router]);

  // Renda e valor recomendado (30%)
  const renda = parseFloat(perfil?.renda_mensal) || 0;
  const recomendado = useMemo(() => valorRecomendado(renda), [renda]);

  // Valor extra digitado pelo usuário (ALÉM do recomendado)
  const extra = useMemo(() => parseCurrency(pagamentoExtra), [pagamentoExtra]);

  // Total mensal aplicado ao plano = recomendado (30% renda) + extra digitado
  const pagamentoMensalTotal = recomendado + extra;

  const comparativo = useMemo(() => {
    if (debts.length === 0) return null;
    return compararPlanos(debts, pagamentoMensalTotal);
  }, [debts, pagamentoMensalTotal]);

  const planoAtual = comparativo?.[tab];
  const sorted = planoAtual?.ordem || [];

  if (loading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
      </div>
    );
  }

  return (
    <div className="app-container">
      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>

        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Plano de quitação
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6 }}>
            {planoSalvo === tab ? `Seu método escolhido: ${tab === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'}` : 'Compare os métodos'}
          </p>
        </div>

        {/* Tabs */}
        <div className="plan-tabs">
          <button className={`plan-tab${tab === 'avalanche' ? ' active' : ''}`} onClick={() => setTab('avalanche')}>
            ⚡ Avalanche
          </button>
          <button className={`plan-tab${tab === 'boladeneve' ? ' active' : ''}`} onClick={() => setTab('boladeneve')}>
            ⛄ Bola de neve
          </button>
        </div>

        {debts.length === 0 ? (
          <div className="tip-card">
            <span style={{ fontSize: 28 }}>📊</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Nenhuma dívida cadastrada</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>Adicione suas dívidas para ver o plano de quitação.</p>
            </div>
          </div>
        ) : (
          <>
            {/* Resumo do plano */}
            {planoAtual && (
              <div className="card-navy-soft" style={{ marginBottom: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <p style={{ fontSize: 11, opacity: 0.6, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 4 }}>Prazo total</p>
                    <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.3px' }}>
                      {formatarPrazo(planoAtual.mesesTotal)}
                    </p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, opacity: 0.6, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 4 }}>Juros totais</p>
                    <p style={{ fontSize: 20, fontWeight: 800, color: '#FF8FA3' }}>
                      R$ {planoAtual.jurosTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </p>
                  </div>
                  {planoAtual.dataQuitacao && (
                    <div style={{ gridColumn: '1/-1' }}>
                      <p style={{ fontSize: 11, opacity: 0.6, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 4 }}>Quitação estimada</p>
                      <p style={{ fontSize: 15, fontWeight: 700 }}>
                        {planoAtual.dataQuitacao.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} 🏁
                      </p>
                    </div>
                  )}
                  {planoAtual.economiaVsSemPlano > 0 && (
                    <div style={{ gridColumn: '1/-1', background: 'rgba(16,217,168,0.15)', borderRadius: 10, padding: '10px 14px' }}>
                      <p style={{ fontSize: 13, color: 'var(--teal)', fontWeight: 700 }}>
                        💰 Economiza R$ {planoAtual.economiaVsSemPlano.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} vs. o outro método
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== PAGAMENTO EXTRA — sempre visível, agora atrelado à recomendação ===== */}
            <div className="card" style={{ marginBottom: 16, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>
                💸 Simular pagamento extra mensal
              </div>

              {renda > 0 ? (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Seu valor recomendado é <strong style={{ color: 'var(--teal)' }}>
                  R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>{' '}
                  por mês (30% da renda) — esse valor já garante a quitação segura.
                  Se quiser <strong>acelerar</strong>, digite abaixo um valor <strong>extra</strong> por mês,
                  por sua conta e risco:
                </p>
              ) : (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Cadastre sua renda nas configurações para ver o valor recomendado.
                  Por enquanto, digite quanto a mais consegue pagar por mês:
                </p>
              )}

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label>Valor extra por mês (além do recomendado)</label>
                <div className="input-wrap">
                  <span className="prefix">R$</span>
                  <input
                    className="has-prefix"
                    value={pagamentoExtra}
                    onChange={e => setPagamentoExtra(maskCurrency(e.target.value))}
                    placeholder="Ex.: 300,00"
                    inputMode="numeric"
                  />
                </div>
              </div>

              {(recomendado > 0 || extra > 0) && (
                <div style={{
                  marginTop: 12,
                  background: 'var(--teal-bg)',
                  border: '1px solid rgba(16,217,168,0.25)',
                  borderRadius: 10,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: 'var(--text)',
                  fontWeight: 600,
                  lineHeight: 1.5,
                }}>
                  Total aplicado por mês:{' '}
                  <strong style={{ color: 'var(--teal)' }}>
                    R$ {pagamentoMensalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </strong>
                  {extra > 0 && recomendado > 0 && (
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                      {' '}(R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} recomendado
                      {' + '}R$ {extra.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} extra)
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Ordem das dívidas */}
            <div className="section-header">
              <span className="section-title">Ordem de prioridade</span>
            </div>

            {sorted.map((item, i) => {
              const debt = debts.find(d => d.id === item.id);
              if (!debt) return null;
              const pctPago = debt.valor > 0 ? Math.round((debt.pago / debt.valor) * 100) : 0;
              const color = COLORS[i % COLORS.length];
              return (
                <div key={item.id} className="card" style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: `${color}20`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 14, color, flexShrink: 0,
                    }}>
                      {i + 1}º
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {debt.credor}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        Quitar em ~{formatarPrazo(item.meses)} · Juros: R$ {item.jurosPagos.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>
                        R$ {debt.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{pctPago}% pago</div>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${pctPago}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </>
        )}

        <div style={{ height: 20 }} />
      </div>
      <Navbar />
    </div>
  );
}
