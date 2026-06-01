// lib/transacoesFake.js
// Lista de transações fictícias para a simulação didática de Open Finance
// (projeto acadêmico — dados estáticos pré-definidos no código).

export const TRANSACOES_FAKE = [
  {
    id: 1,
    descricao: 'Cartão de Crédito · Mercado',
    valor: 200.00,
    data: '25/05/2026',
    categoria: 'Alimentação',
    icon: '🛒',
    banco: 'Nubank',
  },
  {
    id: 2,
    descricao: 'Mensalidade Academia',
    valor: 50.00,
    data: '20/05/2026',
    categoria: 'Saúde',
    icon: '🏋️',
    banco: 'Itaú',
  },
  {
    id: 3,
    descricao: 'Streaming · Netflix',
    valor: 55.90,
    data: '15/05/2026',
    categoria: 'Lazer',
    icon: '🎬',
    banco: 'Itaú',
  },
  {
    id: 4,
    descricao: 'iFood · Almoço',
    valor: 42.50,
    data: '12/05/2026',
    categoria: 'Alimentação',
    icon: '🍔',
    banco: 'Nubank',
  },
  {
    id: 5,
    descricao: 'Uber · Corrida',
    valor: 28.00,
    data: '10/05/2026',
    categoria: 'Transporte',
    icon: '🚗',
    banco: 'Nubank',
  },
  {
    id: 6,
    descricao: 'Farmácia · Remédios',
    valor: 87.30,
    data: '08/05/2026',
    categoria: 'Saúde',
    icon: '💊',
    banco: 'Bradesco',
  },
  {
    id: 7,
    descricao: 'Mercado · Compra do mês',
    valor: 320.00,
    data: '05/05/2026',
    categoria: 'Alimentação',
    icon: '🛒',
    banco: 'Itaú',
  },
  {
    id: 8,
    descricao: 'Conta de luz',
    valor: 145.80,
    data: '03/05/2026',
    categoria: 'Casa',
    icon: '💡',
    banco: 'Bradesco',
  },
];

// Soma total de gastos das transações fictícias (R$).
export const TOTAL_GASTOS_FAKE = TRANSACOES_FAKE.reduce((s, t) => s + t.valor, 0);

/**
 * Calcula o "impacto" dos gastos do Open Finance no plano de quitação:
 * dado o valor recomendado por mês (30% da renda), os gastos
 * descobertos reduzem o que sobra pra pagar dívidas.
 *
 * @param {number} valorMensalDisponivel - valor recomendado (renda * 0.3)
 * @param {number} totalGastos - total de gastos extras detectados (R$)
 * @returns {{ disponivelEfetivo: number, comprometido: boolean, percentual: number }}
 */
export function impactoOpenFinance(valorMensalDisponivel, totalGastos = TOTAL_GASTOS_FAKE) {
  const disponivel = parseFloat(valorMensalDisponivel) || 0;
  const gastos = parseFloat(totalGastos) || 0;
  const disponivelEfetivo = Math.max(0, disponivel - gastos);
  const percentual = disponivel > 0 ? Math.min(100, Math.round((gastos / disponivel) * 100)) : 0;
  return {
    disponivelEfetivo,
    comprometido: gastos > disponivel * 0.5, // alerta se compromete mais que metade
    percentual,
  };
}
