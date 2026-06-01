'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { TRANSACOES_FAKE, TOTAL_GASTOS_FAKE, impactoOpenFinance } from '../../lib/transacoesFake';
import {
  valorRecomendado, prazoEstimadoSimples, formatarPrazo,
} from '../../lib/calculadora';
import Navbar from '../../components/Navbar';

export default function Transacoes() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      setUser(session.user);

      // Carrega perfil (renda) e dívidas em paralelo
      const [perfilRes, dividasRes] = await Promise.all([
        fetch('/api/perfil', { headers: { 'Content-Type': 'application/json' } }),
        fetch(`/api/dividas?userId=${session.user.id}`),
      ]);

      if (perfilRes.ok) {
        const j = await perfilRes.json();
        setPerfil(j.perfil || null);
      }
      if (dividasRes.ok) {
        const j = await dividasRes.json();
        if (j.dividas) {
          setDebts(j.dividas.map(d => ({
            ...d,
            valor: parseFloat(d.valor),
            pago: parseFloat(d.pago || 0),
          })));
        }
      }
      setLoading(false);
    });
  }, [router]);

  // Cálculos do impacto
  const renda = parseFloat(perfil?.renda_mensal) || 0;
  const recomendado = useMemo(() => valorRecomendado(renda), [renda]);
  const restante = useMemo(
    () => debts.reduce((s, d) => s + (d.valor - (d.pago || 0)), 0),
    [debts]
  );
  const impacto = useMemo(
    () => impactoOpenFinance(recomendado, TOTAL_GASTOS_FAKE),
    [recomendado]
  );
  const prazoSem = useMemo(
    () => prazoEstimadoSimples(restante, recomendado),
    [restante, recomendado]
  );
  const prazoCom = useMemo(
    () => prazoEstimadoSimples(restante, impacto.disponivelEfetivo),
    [restante, impacto.disponivelEfetivo]
  );
  const mesesAtrasados = prazoCom > prazoSem ? prazoCom - prazoSem : 0;

  if (loading || !user) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32, borderTopColor: 'var(--teal)' }} />
      </div>
    );
  }

  return (
    <div className="app-container">
      <div style={{ padding: '24px 20px 0', overflowY: 'auto', flex: 1 }}>

        {/* Cabeçalho */}
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.5px' }}>
            Open Finance 🏦
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
            Transações importadas dos seus bancos (simulação didática). No app real,
            esses dados viriam direto das instituições financeiras via Open Finance, com
            seu consentimento.
          </p>
        </div>

        {/* Card de impacto no plano */}
        <div className="card-navy-soft" style={{ marginBottom: 16 }}>
          <p style={{ fontSize: 11, opacity: 0.6, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 6 }}>
            Total de gastos detectados (mês)
          </p>
          <div style={{ fontSize: 26, fontWeight: 800, marginBottom: 14, letterSpacing: '-0.3px' }}>
            R$ {TOTAL_GASTOS_FAKE.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>

          {renda > 0 && recomendado > 0 ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10.5, opacity: 0.6, fontWeight: 700, marginBottom: 3, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                    Recomendado/mês
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800 }}>
                    R$ {recomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10.5, opacity: 0.6, fontWeight: 700, marginBottom: 3, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                    Sobra efetiva
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: impacto.disponivelEfetivo > 0 ? '#7CE0BD' : '#FF8FA3' }}>
                    R$ {impacto.disponivelEfetivo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {mesesAtrasados > 0 && (
                <div style={{ marginTop: 14, background: 'rgba(231,76,95,0.15)', border: '1px solid rgba(231,76,95,0.25)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#FF8FA3', marginBottom: 4 }}>
                    ⚠️ Esses gastos podem atrasar seu plano
                  </div>
                  <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', lineHeight: 1.5 }}>
                    Mantendo esse padrão de gastos, a quitação pode demorar mais{' '}
                    <strong>{formatarPrazo(mesesAtrasados)}</strong> do que o previsto.
                  </div>
                </div>
              )}

              {mesesAtrasados === 0 && impacto.disponivelEfetivo > 0 && (
                <div style={{ marginTop: 14, background: 'rgba(16,217,168,0.15)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12.5, color: '#7CE0BD', fontWeight: 600, lineHeight: 1.5 }}>
                    ✅ Seus gastos estão dentro do limite. O plano segue no ritmo previsto.
                  </div>
                </div>
              )}
            </>
          ) : (
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5, marginTop: 6 }}>
              Cadastre sua renda para ver o impacto no plano de quitação.
            </p>
          )}
        </div>

        {/* Lista de transações */}
        <div className="section-header">
          <span className="section-title">Transações do mês</span>
        </div>

        {TRANSACOES_FAKE.map((t, i) => (
          <div
            key={t.id}
            className="debt-list-item anim-fade-up"
            style={{ animationDelay: `${i * 0.04}s` }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12,
                background: 'var(--bg-alt)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, flexShrink: 0,
              }}>
                {t.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>
                  {t.descricao}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span>{t.data}</span>
                  <span>·</span>
                  <span>{t.categoria}</span>
                  <span>·</span>
                  <span>{t.banco}</span>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--red)' }}>
                  − R$ {t.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Rodapé didático */}
        <div className="tip-card" style={{ marginTop: 16 }}>
          <span style={{ fontSize: 24 }}>ℹ️</span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
              O que é Open Finance?
            </p>
            <p style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 4, lineHeight: 1.5 }}>
              É um sistema brasileiro que permite o compartilhamento seguro de dados
              financeiros entre instituições, autorizado pelo cliente.
              Aqui mostramos apenas dados <strong>fictícios</strong> para fins
              didáticos do projeto.
            </p>
          </div>
        </div>

        <div style={{ height: 20 }} />
      </div>
      <Navbar />
    </div>
  );
}
