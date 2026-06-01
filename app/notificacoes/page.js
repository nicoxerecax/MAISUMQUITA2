'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import Navbar from '../../components/Navbar';

export default function Notificacoes() {
  const router = useRouter();
  const [notifs, setNotifs] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return; }
      const res = await fetch(`/api/dividas?userId=${session.user.id}`);
      const json = await res.json();
      if (!json.dividas) return;

      const hoje = new Date();
      const lista = [];
      json.dividas.forEach(d => {
        if (!d.vencimento) return;
        const [dd, mm, aaaa] = d.vencimento.split('/');
        if (!dd || !mm || !aaaa) return;
        const venc = new Date(+aaaa, +mm - 1, +dd);
        const diff = Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24));
        if (diff < 0) {
          lista.push({ icon: '🔴', msg: `Dívida ${d.credor} está vencida há ${Math.abs(diff)} dia(s).`, urgente: true });
        } else if (diff <= 7) {
          lista.push({ icon: '🟡', msg: `Dívida ${d.credor} vence em ${diff} dia(s) (${d.vencimento}).`, urgente: false });
        }
      });
      setNotifs(lista);
    });
  }, [router]);

  return (
    <div className="app-container">
      <div style={{ padding: '24px 24px 0', overflowY: 'auto', flex: 1 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', marginBottom: 20 }}>Notificações</h2>

        {notifs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔔</div>
            <p style={{ color: 'var(--text-sub)' }}>Nenhuma notificação no momento.</p>
          </div>
        ) : notifs.map((n, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 16, background: 'var(--bg-card)', borderRadius: 14, marginBottom: 10, border: `1px solid ${n.urgente ? 'rgba(231,76,95,.3)' : 'var(--border)'}`, boxShadow: 'var(--shadow)' }}>
            <span style={{ fontSize: 24 }}>{n.icon}</span>
            <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.5 }}>{n.msg}</p>
          </div>
        ))}

        <div style={{ height: 16 }} />
      </div>
      <Navbar />
    </div>
  );
}
