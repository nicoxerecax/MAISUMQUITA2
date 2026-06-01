'use client';

const COLORS = ['#8A2BE2','#E74C5F','#F5A623','#2ECC71','#3B82F6','#EC4899'];
const ICONS  = ['💳','🏦','🚗','🏠','📄','💰'];

export default function DebtCard({ debt, index }) {
  const pct = debt.valor > 0 ? Math.round(((debt.pago || 0) / debt.valor) * 100) : 0;
  const color = COLORS[index % COLORS.length];
  const icon  = ICONS[index % ICONS.length];
  const restam = debt.valor - (debt.pago || 0);

  return (
    <div className="dash-card">
      <div className="dash-card-row">
        <div className="dash-icon-wrap" style={{ background: `${color}15` }}>{icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{debt.credor}</div>
          <div style={{ fontSize: 13, color: 'var(--text-sub)' }}>
            Restam R$ {restam.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <span style={{ fontWeight: 700, fontSize: 15, color }}>{pct}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}
