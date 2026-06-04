'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import Navbar from '../../components/Navbar';

// Modal interno — sem confirm() do navegador
function ModalAlerta({ msg, onConfirmar, onCancelar, labelConfirmar = 'Confirmar assim mesmo', labelCancelar = 'Cancelar' }) {
  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onCancelar()}>
      <div className="modal-box">
        <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.6 }}>{msg}</p>
        </div>
        <button className="btn btn-primary" onClick={onConfirmar} style={{ marginBottom: 10 }}>
          {labelConfirmar}
        </button>
        <button className="btn btn-outline" onClick={onCancelar}>{labelCancelar}</button>
      </div>
    </div>
  );
}

export default function Pagamento() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [debts, setDebts] = useState([]);
  const [dividaSel, setDividaSel] = useState('');
  const [valorPlanejado, setValorPlanejado] = useState(''); // quanto planeja pagar nessa dívida
  const [valorExtra, setValorExtra] = useState('');          // pagamento extra além do planejado
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showAlerta, setShowAlerta] = useState(false);
  const [alertaMsg, setAlertaMsg] = useState('');

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3500);
  }

  const loadDebts = useCallback(async () => {
    const res = await fetch('/api/dividas');
    const json = await res.json();
    if (json.dividas) {
      setDebts(json.dividas
        .filter(d => d.status !== 'quitada')
        .map(d => ({ ...d, valor: parseFloat(d.valor), pago: parseFloat(d.pago || 0) }))
      );
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      const [_, perfilRes] = await Promise.all([
        loadDebts(),
        fetch('/api/perfil', { headers: { 'Content-Type': 'application/json' } }),
      ]);
      if (perfilRes.ok) {
        const j = await perfilRes.json();
        setPerfil(j.perfil || null);
      }
    });
  }, [router, loadDebts]);

  const renda = parseFloat(perfil?.renda_mensal) || 0;
  const limiteRecomendado = renda * 0.3;

  const debtSel = debts.find(d => d.id === dividaSel);
  const restante = debtSel ? debtSel.valor - debtSel.pago : 0;

  const valorPlanejadoNum = parseCurrency(valorPlanejado);
  const valorExtraNum = parseCurrency(valorExtra);
  const totalPagamento = valorPlanejadoNum + valorExtraNum;

  const canSubmit = dividaSel && totalPagamento > 0 && totalPagamento <= restante + 0.01 && !loading;

  function tentarRegistrar() {
    if (!canSubmit) return;

    // Verificar se total > 30% da renda
    if (renda > 0 && totalPagamento > limiteRecomendado) {
      setAlertaMsg(
        `Você planeja pagar R$ ${totalPagamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} nessa dívida, mas o valor recomendado por mês é de R$ ${limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (30% da renda). Comprometer mais pode dificultar gastos essenciais.`
      );
      setShowAlerta(true);
      return;
    }
    registrarPagamento();
  }

  async function registrarPagamento() {
    setShowAlerta(false);
    setLoading(true);
    try {
      const novoPago = Math.min(debtSel.pago + totalPagamento, debtSel.valor);
      const quitada = novoPago >= debtSel.valor - 0.01;

      const resDiv = await fetch('/api/dividas', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: debtSel.id,
          pago: novoPago,
          status: quitada ? 'quitada' : 'ativa',
        }),
      });

      if (!resDiv.ok) { showToast('Erro ao registrar.', 'erro'); setLoading(false); return; }

      await fetch('/api/pagamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dividaId: debtSel.id,
          valor: totalPagamento,
          dataPagamento: new Date().toISOString().split('T')[0],
        }),
      });

      await loadDebts();
      setValorPlanejado('');
      setValorExtra('');
      setDividaSel('');

      if (quitada) {
        showToast('🎉 Dívida quitada! Parabéns!');
      } else {
        showToast(`Pagamento de R$ ${totalPagamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} registrado! ✅`);
      }
    } catch {
      showToast('Erro de conexão.', 'erro');
    }
    setLoading(false);
  }

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      {showAlerta && (
        <ModalAlerta
          msg={alertaMsg}
          labelConfirmar="Entendi, registrar mesmo assim"
          labelCancelar="Cancelar"
          onConfirmar={registrarPagamento}
          onCancelar={() => setShowAlerta(false)}
        />
      )}

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Registrar pagamento
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>
            Registre um pagamento para atualizar seu progresso.
          </p>
        </div>

        {/* Recomendação do mês */}
        {renda > 0 && (
          <div style={{
            background: 'var(--teal-bg)', border: '1px solid rgba(16,217,168,0.2)',
            borderRadius: 14, padding: '12px 16px', marginBottom: 20,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <span style={{ fontSize: 22 }}>💡</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--teal)' }}>
                Recomendado este mês
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                Até <strong>R$ {limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong> em pagamentos (30% da renda)
              </div>
            </div>
          </div>
        )}

        {debts.length === 0 ? (
          <div className="tip-card">
            <span style={{ fontSize: 28 }}>💡</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Nenhuma dívida ativa</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>Adicione dívidas no dashboard primeiro.</p>
            </div>
          </div>
        ) : (
          <>
            {/* Seleção da dívida */}
            <div className="input-group">
              <label>Selecione a dívida</label>
              <div className="input-wrap">
                <select value={dividaSel} onChange={e => { setDividaSel(e.target.value); setValorPlanejado(''); setValorExtra(''); }}>
                  <option value="">Escolha uma dívida...</option>
                  {debts.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.credor} — R$ {(d.valor - d.pago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} restante
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Card resumo da dívida selecionada */}
            {debtSel && (
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-sub)', fontWeight: 600 }}>Total da dívida</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>
                    R$ {debtSel.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-sub)', fontWeight: 600 }}>Já pago</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--teal)' }}>
                    R$ {debtSel.pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-sub)', fontWeight: 600 }}>Restante</span>
                  <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--red)' }}>
                    R$ {restante.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${Math.round((debtSel.pago / debtSel.valor) * 100)}%`, background: 'var(--teal)' }} />
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                  {Math.round((debtSel.pago / debtSel.valor) * 100)}% quitado
                </div>
              </div>
            )}

            {/* Campo 1: valor que planeja pagar */}
            <div className="input-group">
              <label>Valor que planejo pagar</label>
              <div className="input-wrap">
                <span className="prefix">R$</span>
                <input
                  className="has-prefix"
                  value={valorPlanejado}
                  onChange={e => setValorPlanejado(maskCurrency(e.target.value))}
                  placeholder="0,00"
                  disabled={!dividaSel}
                  inputMode="numeric"
                />
              </div>
            </div>

            {/* Atalhos rápidos */}
            {debtSel && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, marginTop: -8 }}>
                {[0.25, 0.5, 1].map(frac => (
                  <button key={frac} onClick={() => setValorPlanejado((restante * frac).toLocaleString('pt-BR', { minimumFractionDigits: 2 }))}
                    style={{ flex: 1, padding: '8px 0', borderRadius: 10, border: '1.5px solid var(--border)', background: 'transparent', fontWeight: 700, fontSize: 12, color: 'var(--text-sub)', cursor: 'pointer' }}>
                    {frac === 1 ? 'Tudo' : `${frac * 100}%`}
                  </button>
                ))}
              </div>
            )}

            {/* Campo 2: valor extra além do planejado */}
            <div className="input-group">
              <label>Valor extra (opcional)</label>
              <div className="input-wrap">
                <span className="prefix">R$</span>
                <input
                  className="has-prefix"
                  value={valorExtra}
                  onChange={e => setValorExtra(maskCurrency(e.target.value))}
                  placeholder="0,00 — pagamento adicional"
                  disabled={!dividaSel}
                  inputMode="numeric"
                />
              </div>
            </div>

            {/* Total */}
            {(valorPlanejadoNum > 0 || valorExtraNum > 0) && (
              <div style={{
                background: totalPagamento > limiteRecomendado && renda > 0 ? 'rgba(245,166,35,0.08)' : 'var(--teal-bg)',
                border: `1px solid ${totalPagamento > limiteRecomendado && renda > 0 ? 'rgba(245,166,35,0.3)' : 'rgba(16,217,168,0.2)'}`,
                borderRadius: 12, padding: '12px 16px', marginBottom: 16,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Total do pagamento</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: totalPagamento > limiteRecomendado && renda > 0 ? 'var(--orange)' : 'var(--teal)' }}>
                    R$ {totalPagamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {valorExtraNum > 0 && valorPlanejadoNum > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    R$ {valorPlanejadoNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} planejado + R$ {valorExtraNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} extra
                  </div>
                )}
                {totalPagamento > limiteRecomendado && renda > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--orange)', marginTop: 6, fontWeight: 600 }}>
                    ⚠️ Acima do recomendado (R$ {limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                  </div>
                )}
                {totalPagamento > restante + 0.01 && (
                  <div style={{ fontSize: 12, color: 'var(--red)', marginTop: 6, fontWeight: 600 }}>
                    ❌ Valor maior que o saldo restante da dívida
                  </div>
                )}
              </div>
            )}

            <button className="btn btn-primary" disabled={!canSubmit} onClick={tentarRegistrar}>
              {loading ? <><span className="spinner" />Registrando...</> : 'Registrar pagamento'}
            </button>
          </>
        )}
        <div style={{ height: 20 }} />
      </div>
      <Navbar />
    </div>
  );
}
