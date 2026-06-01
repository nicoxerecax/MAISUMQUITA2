'use client';

import { useState } from 'react';

export default function LGPDModal({ onConfirm, onClose }) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal-box" style={{ maxHeight: '85vh' }}>
        <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
        <div className="modal-header">
          <h3>🔐 Privacidade e LGPD</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.6, marginBottom: 16 }}>
          O Quita coleta e trata seus dados em conformidade com a LGPD (Lei nº 13.709/2018). Seus dados são usados exclusivamente para:
        </p>

        {[
          ['📊', 'Gestão de dívidas', 'Armazenar e organizar suas dívidas para gerar o plano de quitação.'],
          ['🔐', 'Autenticação', 'Garantir acesso seguro à sua conta.'],
          ['📩', 'Notificações', 'Alertas de vencimento para auxiliar seus pagamentos.'],
          ['📦', 'Portabilidade', 'Você pode exportar ou deletar seus dados a qualquer momento.'],
        ].map(([icon, titulo, desc]) => (
          <div key={titulo} style={{ display: 'flex', gap: 12, marginBottom: 12, padding: '12px 14px', background: 'var(--bg-alt)', borderRadius: 12 }}>
            <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 2 }}>{titulo}</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>{desc}</div>
            </div>
          </div>
        ))}

        <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 20, marginTop: 4 }}>
          Seus dados <strong>nunca</strong> são vendidos ou compartilhados com terceiros para fins comerciais. O CPF é armazenado criptografado.
        </p>

        <label className="checkbox-wrap">
          <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} />
          <span>Li e concordo com a Política de Privacidade e o tratamento dos meus dados.</span>
        </label>

        <button className="btn btn-primary" disabled={!checked} onClick={onConfirm}>
          Confirmar e continuar
        </button>
        <button className="btn btn-ghost" onClick={onClose} style={{ marginTop: 8 }}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
