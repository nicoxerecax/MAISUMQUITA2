'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import { compararPlanos, formatarPrazo, valorRecomendado } from '../../lib/calculadora';
import Navbar from '../../components/Navbar';

const COLORS = ['#10D9A8','#3B82F6','#F59E0B','#8B5CF6','#EC4899','#EF4444'];
const LIMITE_TROCAS = 10;
const JANELA_DIAS = 30;
const STORAGE_EXTRA = 'quita_extra_mensal';

function getTrocasLocalStorage() {
  try { return JSON.parse(localStorage.getItem('quita_trocas_plano') || '[]'); }
  catch { return []; }
}
function registrarTroca() {
  const t = getTrocasLocalStorage();
  t.push(Date.now());
  localStorage.setItem('quita_trocas_plano', JSON.stringify(t));
}
function getTrocasRecentes() {
  const limite = Date.now() - JANELA_DIAS * 86400000;
  return getTrocasLocalStorage().filter(t => t > limite);
}

// Modal interno (sem confirm() do navegador)
function ModalConfirm({ titulo, msg, labelOk, labelCancel, onOk, onCancel }) {
  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal-box">
        <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
          {titulo && <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>{titulo}</h3>}
          <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.6 }}>{msg}</p>
        </div>
        <button className="btn btn-primary" onClick={onOk} style={{ marginBottom: 10 }}>{labelOk}</button>
        <button className="btn btn-outline" onClick={onCancel}>{labelCancel}</button>
      </div>
    </div>
  );
}

export default function Plano() {
  const router = useRouter();
  const [debts, setDebts] = useState([]);
  const [perfil, setPerfil] = useState(null);
  const [tab, setTab] = useState('avalanche');
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [pagamentoExtra, setPagamentoExtra] = useState('');
  const [extraSalvo, setExtraSalvo] = useState(''); // valor salvo no localStorage
  const [planoSalvo, setPlanoSalvo] = useState('avalanche');
  const [trocasRecentes, setTrocasRecentes] = useState([]);
  const [toast, setToast] = useState(null);
  const [modalAlerta, setModalAlerta] = useState(null);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3500);
  }

  useEffect(() => {
    // Carregar extra salvo
    const savedExtra = localStorage.getItem(STORAGE_EXTRA) || '';
    setPagamentoExtra(savedExtra);
    setExtraSalvo(savedExtra);
    setTrocasRecentes(getTrocasRecentes());

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      const [dividasRes, perfilRes] = await Promise.all([
        fetch('/api/dividas'),
        fetch('/api/perfil'),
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
  const recomendado = valorRecomendado(renda);
  const extraNum = parseCurrency(pagamentoExtra);
  // Total = recomendado + extra digitado
  const pagamentoMensalTotal = recomendado + extraNum;

  const comparativo = useMemo(() => {
    if (debts.length === 0) return null;
    return compararPlanos(debts, pagamentoMensalTotal);
  }, [debts, pagamentoMensalTotal]);

  const planoAtual = comparativo?.[tab];
  const sorted = planoAtual?.ordem || [];

  const trocasUsadas = trocasRecentes.length;
  const podeTrocar = trocasUsadas < LIMITE_TROCAS;
  const proximaTroca = trocasRecentes.length >= LIMITE_TROCAS
    ? new Date(Math.min(...trocasRecentes) + JANELA_DIAS * 86400000)
    : null;

  // Verificar alerta: total (recomendado + extra) > 30% da renda
  const totalExcedeRenda = renda > 0 && (recomendado + extraNum) > renda * 0.3;

  function handleExtraChange(val) {
    setPagamentoExtra(val);
  }

  function salvarExtra() {
    // Verificar se total excede 30%
    if (totalExcedeRenda) {
      setModalAlerta({
        titulo: 'Valor acima do recomendado',
        msg: `O total mensal ficaria R$ ${pagamentoMensalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}, que excede 30% da sua renda (R$ ${(renda * 0.3).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}). Comprometer mais pode dificultar gastos essenciais.`,
        labelOk: 'Salvar mesmo assim',
        labelCancel: 'Ajustar',
        onOk: () => { confirmarSalvarExtra(); setModalAlerta(null); },
        onCancel: () => setModalAlerta(null),
      });
      return;
    }
    confirmarSalvarExtra();
  }

  function confirmarSalvarExtra() {
    localStorage.setItem(STORAGE_EXTRA, pagamentoExtra);
    setExtraSalvo(pagamentoExtra);
    showToast('Valor extra salvo! ✅');
  }

  function removerExtra() {
    localStorage.removeItem(STORAGE_EXTRA);
    setPagamentoExtra('');
    setExtraSalvo('');
    showToast('Valor extra removido.');
  }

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
      showToast(`Plano alterado para ${novoPlano === 'avalanche' ? 'Avalanche' : 'Bola de neve'}!`);
    } else {
      showToast('Erro ao salvar plano.', 'erro');
    }
  }

  if (loading) return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
    </div>
  );

  const extraSalvoNum = parseCurrency(extraSalvo);

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}
      {modalAlerta && <ModalConfirm {...modalAlerta} />}

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>

        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Plano de quitação
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>
            Método ativo: <strong>{planoSalvo === 'avalanche' ? 'Avalanche' : 'Bola de neve'}</strong>
            {tab !== planoSalvo && <span style={{ color: 'var(--teal)', marginLeft: 6 }}>(visualizando {tab === 'avalanche' ? 'Avalanche' : 'Bola de neve'})</span>}
          </p>
        </div>

        {/* Tabs */}
        <div className="plan-tabs" style={{ marginBottom: 4 }}>
          <button className={`plan-tab${tab === 'avalanche' ? ' active' : ''}`} onClick={() => trocarPlano('avalanche')} disabled={salvando}>
            Avalanche
          </button>
          <button className={`plan-tab${tab === 'boladeneve' ? ' active' : ''}`} onClick={() => trocarPlano('boladeneve')} disabled={salvando}>
            Bola de neve
          </button>
        </div>

        {/* Descrição do método ativo */}
        <div style={{ background: 'var(--bg-alt)', borderRadius: 12, padding: '12px 14px', marginBottom: 12, fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.5 }}>
          {tab === 'avalanche'
            ? '⚡ Paga a dívida com maior juros primeiro. Economiza mais dinheiro no longo prazo.'
            : '❄️ Paga a menor dívida primeiro. Gera vitórias rápidas e mantém a motivação.'}
        </div>

        {/* Limite de trocas */}
        {!podeTrocar ? (
          <div style={{ fontSize: 12, color: 'var(--red)', background: 'var(--red-bg)', padding: '8px 12px', borderRadius: 10, marginBottom: 14, fontWeight: 600 }}>
            Limite de {LIMITE_TROCAS} trocas/mês atingido. Libera em {proximaTroca?.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}.
          </div>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
            {LIMITE_TROCAS - trocasUsadas} troca{LIMITE_TROCAS - trocasUsadas !== 1 ? 's' : ''} disponível{LIMITE_TROCAS - trocasUsadas !== 1 ? 'eis' : ''} nos próximos {JANELA_DIAS} dias
          </div>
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
                    <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "'DM Sans', sans-serif" }}>{formatarPrazo(planoAtual.mesesTotal)}</p>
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
                  {planoAtual.economiaVsSemPlano > 1 && (
                    <div style={{ gridColumn: '1/-1', background: 'rgba(16,217,168,0.15)', borderRadius: 10, padding: '10px 14px' }}>
                      <p style={{ fontSize: 13, color: 'var(--teal)', fontWeight: 700 }}>
                        Economiza R$ {planoAtual.economiaVsSemPlano.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} vs. o outro método
                      </p>
                    </div>
                  )}
                  {planoAtual.economiaVsSemPlano <= 1 && planoAtual.economiaVsSemPlano >= 0 && (
                    <div style={{ gridColumn: '1/-1', background: 'var(--bg-alt)', borderRadius: 10, padding: '10px 14px' }}>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                        Os dois métodos têm resultado similar com suas dívidas atuais. A diferença real aparece com dívidas de juros mais distintos.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Simulador extra */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>
                Simular pagamento extra mensal
              </div>

              {renda > 0 ? (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Recomendado: <strong style={{ color: 'var(--teal)' }}>R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>/mês (30% da renda).
                  {' '}Digite um valor extra além desse para simular:
                </p>
              ) : (
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, marginBottom: 12 }}>
                  Cadastre sua renda no perfil para ver o valor recomendado. Por enquanto, digite quanto consegue pagar por mês:
                </p>
              )}

              <div className="input-group" style={{ marginBottom: 10 }}>
                <label>Valor extra por mês (além do recomendado)</label>
                <div className="input-wrap">
                  <span className="prefix">R$</span>
                  <input className="has-prefix" value={pagamentoExtra}
                    onChange={e => handleExtraChange(maskCurrency(e.target.value))}
                    placeholder="Ex.: 300,00" inputMode="numeric" />
                </div>
              </div>

              {/* Alerta se total > 30% da renda */}
              {totalExcedeRenda && (
                <div style={{ background: 'rgba(245,166,35,0.08)', border: '1px solid rgba(245,166,35,0.3)', borderRadius: 10, padding: '10px 12px', marginBottom: 10 }}>
                  <p style={{ fontSize: 12, color: 'var(--orange)', fontWeight: 700, marginBottom: 2 }}>
                    Valor acima do recomendado
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                    Total mensal ficaria R$ {pagamentoMensalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} — acima de 30% da renda.
                  </p>
                </div>
              )}

              {/* Total mensal */}
              {pagamentoMensalTotal > 0 && (
                <div style={{ background: 'var(--teal-bg)', border: '1px solid rgba(16,217,168,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 12, fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                  Total/mês: <strong style={{ color: 'var(--teal)' }}>R$ {pagamentoMensalTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                  {extraNum > 0 && recomendado > 0 && (
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500, fontSize: 11 }}>
                      {' '}(R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} rec. + R$ {extraNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} extra)
                    </span>
                  )}
                </div>
              )}

              {/* Botões salvar/remover extra */}
              <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
                <button
                  className="btn btn-secondary"
                  disabled={!pagamentoExtra || pagamentoExtra === extraSalvo}
                  onClick={salvarExtra}
                  style={{ flex: 1, width: 'auto', padding: '10px', minWidth: 0 }}
                >
                  Salvar valor extra
                </button>
                {extraSalvoNum > 0 && (
                  <button
                    className="btn btn-danger"
                    onClick={removerExtra}
                    style={{ flexShrink: 0, width: 'auto', padding: '10px 16px', whiteSpace: 'nowrap' }}
                  >
                    Remover
                  </button>
                )}
              </div>
              {extraSalvoNum > 0 && (
                <p style={{ fontSize: 11, color: 'var(--teal)', marginTop: 6, fontWeight: 600 }}>
                  Valor extra atual: R$ {extraSalvoNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês salvo
                </p>
              )}
            </div>

            {/* Ordem de prioridade */}
            <div className="section-header">
              <span className="section-title">Ordem de prioridade</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {tab === 'avalanche' ? 'maior juros primeiro' : 'menor saldo primeiro'}
              </span>
            </div>

            {sorted.filter(item => {
              const debt = debts.find(d => d.id === item.id);
              if (!debt) return false;
              const pctPago = debt.valor > 0 ? Math.round((debt.pago / debt.valor) * 100) : 0;
              return pctPago < 100;
            }).map((item, i) => {
              const debt = debts.find(d => d.id === item.id);
              if (!debt) return null;
              const pctPago = debt.valor > 0 ? Math.round((debt.pago / debt.valor) * 100) : 0;
              const color = COLORS[i % COLORS.length];
              return (
                <div key={item.id} className="card" style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color, flexShrink: 0 }}>
                      {i + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{debt.credor}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        ~{formatarPrazo(item.meses)} · juros: R$ {item.jurosPagos.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>R$ {debt.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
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