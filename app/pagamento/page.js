'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { maskCurrency } from '../../lib/masks';
import { parseCurrency } from '../../lib/validations';
import Navbar from '../../components/Navbar';

export default function Pagamento() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [debts, setDebts] = useState([]);
  const [dividaSel, setDividaSel] = useState('');
  const [valor, setValor] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg, tipo = 'sucesso') {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }

  const loadDebts = useCallback(async (uid) => {
    const res = await fetch(`/api/dividas`);
    const json = await res.json();
    if (json.dividas) {
      setDebts(json.dividas
        .filter(d => d.status !== 'quitada')
        .map(d => ({ ...d, valor: parseFloat(d.valor), pago: parseFloat(d.pago || 0) }))
      );
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      loadDebts(session.user.id);
    });
  }, [router, loadDebts]);

  const debtSel = debts.find(d => d.id === dividaSel);
  const restante = debtSel ? debtSel.valor - debtSel.pago : 0;
  const valorNum = parseCurrency(valor);
  const canSubmit = dividaSel && valorNum > 0 && valorNum <= restante + 0.01 && !loading;

  async function registrarPagamento() {
    if (!canSubmit) return;
    setLoading(true);

    try {
      const novoPago = Math.min(debtSel.pago + valorNum, debtSel.valor);
      const quitada = novoPago >= debtSel.valor - 0.01;

      // Atualizar saldo da dívida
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

      // Registrar no histórico de pagamentos
      await fetch('/api/pagamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dividaId: debtSel.id,
          valor: valorNum,
          dataPagamento: new Date().toISOString().split('T')[0],
        }),
      });

      await loadDebts(user.id);
      setValor('');
      setDividaSel('');

      if (quitada) {
        showToast('🎉 Dívida quitada! Parabéns!');
      } else {
        showToast(`Pagamento de R$ ${valorNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} registrado! ✅`);
      }
    } catch {
      showToast('Erro de conexão.', 'erro');
    }
    setLoading(false);
  }

  return (
    <div className="app-container">
      {toast && <div className={`toast toast-${toast.tipo}`}>{toast.msg}</div>}

      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Registrar pagamento
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>
            Registre um pagamento para atualizar seu progresso.
          </p>
        </div>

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
            <div className="input-group">
              <label>Selecione a dívida</label>
              <div className="input-wrap">
                <select value={dividaSel} onChange={e => setDividaSel(e.target.value)}>
                  <option value="">Escolha uma dívida...</option>
                  {debts.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.credor} — R$ {(d.valor - d.pago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} restante
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {debtSel && (
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-sub)', fontWeight: 600 }}>Total da dívida</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>
                    R$ {debtSel.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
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
                  <div className="progress-bar-fill" style={{
                    width: `${Math.round((debtSel.pago / debtSel.valor) * 100)}%`,
                    background: 'var(--teal)',
                  }} />
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                  {Math.round((debtSel.pago / debtSel.valor) * 100)}% quitado
                </div>
              </div>
            )}

            <div className="input-group">
              <label>Valor do pagamento</label>
              <div className="input-wrap">
                <span className="prefix">R$</span>
                <input
                  className="has-prefix"
                  value={valor}
                  onChange={e => setValor(maskCurrency(e.target.value))}
                  placeholder="0,00"
                  disabled={!dividaSel}
                />
              </div>
              {debtSel && valorNum > restante + 0.01 && (
                <div className="input-error-msg visible">Valor maior que o restante da dívida</div>
              )}
            </div>

            {debtSel && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                {[0.25, 0.5, 1].map(frac => (
                  <button
                    key={frac}
                    onClick={() => setValor((restante * frac).toLocaleString('pt-BR', { minimumFractionDigits: 2 }))}
                    style={{
                      flex: 1, padding: '8px 0', borderRadius: 10,
                      border: '1.5px solid var(--border)', background: 'transparent',
                      fontWeight: 700, fontSize: 12, color: 'var(--text-sub)', cursor: 'pointer',
                    }}
                  >
                    {frac === 1 ? 'Tudo' : `${frac * 100}%`}
                  </button>
                ))}
              </div>
            )}

            <button className="btn btn-primary" disabled={!canSubmit} onClick={registrarPagamento}>
              {loading ? <><span className="spinner" />Registrando...</> : 'Registrar pagamento'}
            </button>
          </>
        )}
      </div>
      <Navbar />
    </div>
  );
}
