'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import { compararPlanos, formatarPrazo, valorRecomendado } from '../../lib/calculadora';
import Navbar from '../../components/Navbar';

const COLORS = ['#10D9A8','#3B82F6','#F59E0B','#8B5CF6','#EC4899','#EF4444'];

// Limite: 2 trocas por janela de 30 dias
const LIMITE_TROCAS = 2;
const JANELA_DIAS = 30;

function getTrocasLocalStorage() {
  try {
    const raw = localStorage.getItem('quita_trocas_plano');
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function registrarTroca() {
  const trocas = getTrocasLocalStorage();
  trocas.push(Date.now());
  localStorage.setItem('quita_trocas_plano', JSON.stringify(trocas));
}

function getTrocasRecentes() {
  const limite = Date.now() - JANELA_DIAS * 24 * 60 * 60 * 1000;
  return getTrocasLocalStorage().filter(t => t > limite);
}

export default function Plano() {
  const router = useRouter();
  const [debts, setDebts] = useState([]);
  const [perfil, setPerfil] = useState(null);
  const [tab, setTab] = useState('avalanche');
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [pagamentoExtra, setPagamentoExtra] = useState('');
  const [planoSalvo, setPlanoSalvo] = useState('avalanche');
  const [trocasRecentes, setTrocasRecentes] = useState([]);
  const [toast, setToast] = useState(null);
  const [showAlertaExtra, setShowAlertaExtra] = useState(false);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    setTrocasRecentes(getTrocasRecentes());
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      const [dividasRes, perfilRes] = await Promise.all([
        fetch('/api/dividas'),
        fetch('/api/perfil', { headers: { 'Content-Type': 'application/json' } }),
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

  const renda = parseFloat(perfil?.renda_mensal) || 0;
  const recomendado = useMemo(() => valorRecomendado(renda), [renda]);
  const extra = useMemo(() => parseCurrency(pagamentoExtra), [pagamentoExtra]);
  const pagamentoMensalTotal = recomendado + extra;

  const comparativo = useMemo(() => {
    if (debts.length === 0) return null;
    return compararPlanos(debts, pagamentoMensalTotal);
  }, [debts, pagamentoMensalTotal]);

  const planoAtual = comparativo?.[tab];
  const sorted = planoAtual?.ordem || [];

  // Limite de trocas
  const trocasUsadas = trocasRecentes.length;
  const podeTrocar = trocasUsadas < LIMITE_TROCAS;
  const proximaTroca = trocasRecentes.length > 0
    ? new Date(Math.min(...trocasRecentes) + JANELA_DIAS * 86400000)
    : null;

  async function trocarPlano(novoPlano) {
    if (novoPlano === planoSalvo) { setTab(novoPlano); return; }
    if (!podeTrocar) {
      showToast(`Limite de ${LIMITE_TROCAS} trocas por ${JANELA_DIAS} dias atingido.`, 'erro');
      return;
    }
    setSalvando(true);
    const res = await fetch('/api/perfil', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plano_quitacao: novoPlano }),
    });
    setSalvando(false);
    if (res.ok) {
      registrarTroca();
      setTrocasRecentes(getTrocasRecentes());
      setPlanoSalvo(novoPlano);
      setTab(novoPlano);
      showToast(`Plano alterado para ${novoPlano === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'}!`);
    } else {
      showToast('Erro ao salvar plano.', 'erro');
    }
  }

  function tentarAplicarExtra(val) {
    setPagamentoExtra(val);
    const num = parseCurrency(val);
    if (renda > 0 && num > renda * 0.3) {
      setShowAlertaExtra(true);
    } else {
      setShowAlertaExtra(false);
    }
  }

  if (loading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Plano de quitação
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6 }}>
            {planoSalvo === tab
              ? `Seu método: ${tab === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'}`
              : 'Visualizando outro método'}
          </p>
        </div>

        {/* Tabs com limite de troca */}
        <div className="plan-tabs" style={{ marginBottom: 4 }}>
          <button
            className={`plan-tab${tab === 'avalanche' ? ' active' : ''}`}
            onClick={() => trocarPlano('avalanche')}
            disabled={salvando}
          >
            ⚡ Avalanche
          </button>
          <button
            className={`plan-tab${tab === 'boladeneve' ? ' active' : ''}`}
            onClick={() => trocarPlano('boladeneve')}
            disabled={salvando}
          >
            ⛄ Bola de neve
          </button>
        </div>

        {/* Aviso de limite de trocas */}
        {!podeTrocar ? (
          <div style={{ fontSize: 12, color: 'var(--red)', background: 'var(--red-bg)', padding: '8px 12px', borderRadius: 10, marginBottom: 14, fontWeight: 600 }}>
            🔒 Limite de trocas atingido. Disponível novamente em{' '}
            {proximaTroca?.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}.
          </div>
        ) : trocasUsadas > 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
            {LIMITE_TROCAS - trocasUsadas} troca{LIMITE_TROCAS - trocasUsadas !== 1 ? 's' : ''} restante{LIMITE_TROCAS - trocasUsadas !== 1 ? 's' : ''} nos próximos {JANELA_DIAS} dias
          </div>
        ) : (
          <div style={{ height: 14 }} />
        )}

        {debts.length === 0 ? (
          <div className="tip-card">
            <span style={{ fontSize: 28 }}>📊</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Nenhuma dívida cadastrada</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>Adicione suas dívidas para ver o plano.</p>
            </div>
          </div>
        ) : (
          <>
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

            {/* Simulador extra */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>
                💸 Simular pagamento extra mensal
              </div>
              {renda > 0 ? (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Recomendado: <strong style={{ color: 'var(--teal)' }}>R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>/mês (30% da renda).
                  Digite um valor extra além desse para simular:
                </p>
              ) : (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Cadastre sua renda no perfil para ver o valor recomendado.
                </p>
              )}

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label>Valor extra por mês (além do recomendado)</label>
                <div className="input-wrap">
                  <span className="prefix">R$</span>
                  <input
                    className="has-prefix"
                    value={pagamentoExtra}
                    onChange={e => tentarAplicarExtra(maskCurrency(e.target.value))}
                    placeholder="Ex.: 300,00"
                    inputMode="numeric"
                  />
                </div>
              </div>

              {/* Alerta extra excessivo */}
              {showAlertaExtra && (
                <div style={{ marginTop: 10, background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.3)', borderRadius: 10, padding: '10px 12px' }}>
                  <p style={{ fontSize: 12, color: 'var(--orange)', fontWeight: 700, marginBottom: 4 }}>
                    ⚠️ Valor acima do recomendado
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                    Comprometer mais de 30% da renda pode dificultar gastos essenciais. A simulação vai rodar assim mesmo — só uma observação.
                  </p>
                </div>
              )}

              {pagamentoMensalTotal > 0 && (
                <div style={{ marginTop: 12, background: 'var(--teal-bg)', border: '1px solid rgba(16,217,168,0.25)', borderRadius: 10, padding: '10px 14px', fontSize: 12.5, color: 'var(--text)', fontWeight: 600 }}>
                  Total/mês: <strong style={{ color: 'var(--teal)' }}>R$ {pagamentoMensalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                  {extra > 0 && recomendado > 0 && (
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                      {' '}(R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} rec. + R$ {extra.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} extra)
                    </span>
                  )}
                </div>
              )}
            </div>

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
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color, flexShrink: 0 }}>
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
