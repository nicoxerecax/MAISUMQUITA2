'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import Navbar from '../../components/Navbar';

export default function Relatorios() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [pagamentos, setPagamentos] = useState([]);
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (uid) => {
    const [pagRes, divRes] = await Promise.all([
      fetch(`/api/pagamentos`),
      fetch(`/api/dividas`),
    ]);
    const pagJson = await pagRes.json();
    const divJson = await divRes.json();
    if (pagJson.pagamentos) setPagamentos(pagJson.pagamentos);
    if (divJson.dividas) setDebts(divJson.dividas);
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);
      loadData(session.user.id);
    });
  }, [router, loadData]);

  const totalPago = pagamentos.reduce((s, p) => s + parseFloat(p.valor || 0), 0);
  const totalDividas = debts.reduce((s, d) => s + parseFloat(d.valor || 0), 0);
  const quitadas = debts.filter(d => d.status === 'quitada').length;

  function getNomeCredor(dividaId) {
    const d = debts.find(d => d.id === dividaId);
    return d?.credor || '—';
  }

  return (
    <div className="app-container">
      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Relatórios
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 4 }}>Histórico completo de pagamentos.</p>
        </div>

        {/* Cards de resumo */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total pago', valor: `R$ ${totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, icon: '💰', cor: 'var(--teal)' },
            { label: 'Dívidas quitadas', valor: `${quitadas} de ${debts.length}`, icon: '✅', cor: '#3B82F6' },
            { label: 'Pagamentos', valor: `${pagamentos.length}`, icon: '📝', cor: '#8B5CF6' },
            { label: 'Progresso geral', valor: totalDividas > 0 ? `${Math.round((totalPago / totalDividas) * 100)}%` : '0%', icon: '📊', cor: 'var(--orange)' },
          ].map(({ label, valor, icon, cor }) => (
            <div key={label} className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>{icon}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: cor }}>{valor}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.3px' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Histórico */}
        <div className="section-header">
          <span className="section-title">Histórico de pagamentos</span>
        </div>

        {loading ? (
          [1,2,3].map(i => (
            <div key={i} style={{ borderRadius: 14, padding: 16, marginBottom: 10, border: '1px solid var(--border)' }}>
              <div className="skeleton" style={{ height: 14, width: '50%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 11, width: '30%' }} />
            </div>
          ))
        ) : pagamentos.length === 0 ? (
          <div className="tip-card">
            <span style={{ fontSize: 28 }}>📋</span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Nenhum pagamento ainda</p>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>Registre pagamentos na tela de pagamentos.</p>
            </div>
          </div>
        ) : (
          [...pagamentos]
            .sort((a, b) => new Date(b.data_pagamento) - new Date(a.data_pagamento))
            .map(p => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px 16px', marginBottom: 8,
                background: 'var(--bg-card)', borderRadius: 14,
                border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)',
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12,
                  background: 'rgba(16,217,168,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, flexShrink: 0,
                }}>💸</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {getNomeCredor(p.divida_id)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {p.data_pagamento ? new Date(p.data_pagamento + 'T00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </div>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--teal)', flexShrink: 0 }}>
                  + R$ {parseFloat(p.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
              </div>
            ))
        )}

        <div style={{ height: 20 }} />
      </div>
      <Navbar />
    </div>
  );
}
