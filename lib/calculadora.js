// lib/calculadora.js
// Algoritmo puro de cálculo dos planos de quitação (sem IA, sem API)

/**
 * Calcula o resultado de um plano de quitação de dívidas.
 * @param {Array} dividas - Array de { id, credor, valor, juros (% a.m.), pago }
 * @param {number} pagamentoMensalExtra - Valor extra por mês disponível para quitar dívidas
 * @param {'avalanche'|'boladeneve'} metodo
 * @returns {Object} Resultado detalhado do plano
 */
export function calcularPlano(dividas, pagamentoMensalExtra = 0, metodo = 'avalanche') {
  if (!dividas || dividas.length === 0) {
    return { ordem: [], mesesTotal: 0, jurosTotal: 0, dataQuitacao: null, economiaVsSemPlano: 0 };
  }

  // Clonar dívidas e calcular saldo restante
  let saldos = dividas.map(d => ({
    id: d.id,
    credor: d.credor,
    saldo: parseFloat(d.valor) - parseFloat(d.pago || 0),
    juros: parseFloat(d.juros || 0) / 100, // converter % para decimal
    quitadaEm: null, // mês em que foi quitada
    jurosPagos: 0,
  })).filter(d => d.saldo > 0);

  if (saldos.length === 0) {
    return { ordem: [], mesesTotal: 0, jurosTotal: 0, dataQuitacao: null, economiaVsSemPlano: 0 };
  }

  // Ordenar conforme o método
  function reordenar(lista) {
    return [...lista].sort((a, b) =>
      metodo === 'avalanche'
        ? b.juros - a.juros          // maior juros primeiro
        : a.saldo - b.saldo          // menor saldo primeiro
    );
  }

  // Pagamento mínimo estimado: 2% do saldo ou R$50, o que for maior
  const minimoBase = (saldo) => Math.max(saldo * 0.02, 50);

  let mes = 0;
  const MAX_MESES = 600; // proteção contra loop infinito (50 anos)

  while (saldos.some(d => d.saldo > 0.01) && mes < MAX_MESES) {
    mes++;
    let extraDisponivel = pagamentoMensalExtra;

    // Ordenar para definir quem recebe o extra
    const ordenados = reordenar(saldos.filter(d => d.saldo > 0.01));

    for (const divida of saldos) {
      if (divida.saldo <= 0.01) continue;

      // Juros do mês
      const jurosMes = divida.saldo * divida.juros;
      divida.saldo += jurosMes;
      divida.jurosPagos += jurosMes;

      // Pagar mínimo
      const minimo = Math.min(minimoBase(divida.saldo), divida.saldo);
      divida.saldo -= minimo;
    }

    // Aplicar extra na primeira dívida da ordem
    for (const alvo of ordenados) {
      const divida = saldos.find(d => d.id === alvo.id);
      if (!divida || divida.saldo <= 0.01) continue;
      const pagar = Math.min(extraDisponivel, divida.saldo);
      divida.saldo -= pagar;
      extraDisponivel -= pagar;
      if (extraDisponivel <= 0) break;
    }

    // Marcar quitadas
    for (const divida of saldos) {
      if (divida.saldo <= 0.01 && divida.quitadaEm === null) {
        divida.saldo = 0;
        divida.quitadaEm = mes;
      }
    }
  }

  const jurosTotal = saldos.reduce((s, d) => s + d.jurosPagos, 0);
  const mesesTotal = mes;

  // Data estimada de quitação
  const hoje = new Date();
  const dataQuitacao = new Date(hoje.getFullYear(), hoje.getMonth() + mesesTotal, 1);

  // Calcular ordem de quitação
  const ordem = [...saldos]
    .sort((a, b) => (a.quitadaEm || 9999) - (b.quitadaEm || 9999))
    .map(d => ({
      id: d.id,
      credor: d.credor,
      meses: d.quitadaEm || mesesTotal,
      jurosPagos: d.jurosPagos,
    }));

  return { ordem, mesesTotal, jurosTotal, dataQuitacao, economiaVsSemPlano: 0 };
}

/**
 * Compara os dois métodos e retorna qual é mais vantajoso.
 * @param {Array} dividas
 * @param {number} pagamentoMensalExtra
 * @returns {{ avalanche, boladeneve, recomendado }}
 */
export function compararPlanos(dividas, pagamentoMensalExtra = 0) {
  const avalanche = calcularPlano(dividas, pagamentoMensalExtra, 'avalanche');
  const boladeneve = calcularPlano(dividas, pagamentoMensalExtra, 'boladeneve');

  // Economia do avalanche em relação ao bola de neve
  avalanche.economiaVsSemPlano = Math.max(0, boladeneve.jurosTotal - avalanche.jurosTotal);
  boladeneve.economiaVsSemPlano = Math.max(0, avalanche.jurosTotal - boladeneve.jurosTotal);

  const recomendado = avalanche.jurosTotal <= boladeneve.jurosTotal ? 'avalanche' : 'boladeneve';

  return { avalanche, boladeneve, recomendado };
}

/**
 * Formata número de meses em string legível por extenso.
 * Exemplos:
 *   formatarPrazo(0)  -> '—'
 *   formatarPrazo(1)  -> '1 mês'
 *   formatarPrazo(11) -> '11 meses'
 *   formatarPrazo(12) -> '1 ano'
 *   formatarPrazo(24) -> '2 anos'
 *   formatarPrazo(13) -> '1 ano e 1 mês'
 *   formatarPrazo(25) -> '2 anos e 1 mês'
 *   formatarPrazo(337) -> '28 anos e 1 mês'
 */
export function formatarPrazo(meses) {
  if (!meses || meses <= 0) return '—';
  const anos = Math.floor(meses / 12);
  const m = meses % 12;

  if (anos === 0) return `${m} ${m === 1 ? 'mês' : 'meses'}`;
  if (m === 0) return `${anos} ${anos === 1 ? 'ano' : 'anos'}`;

  const parteAno = `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  const parteMes = `${m} ${m === 1 ? 'mês' : 'meses'}`;
  return `${parteAno} e ${parteMes}`;
}

/* ============================================================
   RECOMENDAÇÃO DE PAGAMENTO BASEADA EM RENDA (regra dos 30%)
   ============================================================ */

// Salário mínimo nacional do Brasil em 2026 (Decreto nº 12.797/2025).
export const SALARIO_MINIMO_2026 = 1621.00;

// Percentual saudável da renda que recomendamos reservar para dívidas.
export const PCT_RECOMENDADO = 0.30;

/**
 * Calcula o valor mensal recomendado para pagar dívidas (30% da renda).
 * @param {number} rendaMensal
 * @returns {number}
 */
export function valorRecomendado(rendaMensal) {
  const r = parseFloat(rendaMensal) || 0;
  if (r <= 0) return 0;
  return r * PCT_RECOMENDADO;
}

/**
 * Calcula o prazo em meses para quitar todo o saldo restante usando
 * o valor recomendado mensal (cálculo simples — não considera juros compostos
 * mês a mês, serve como referência rápida na Dashboard).
 *
 * @param {number} saldoRestante - soma das dívidas ativas (já descontando pagos)
 * @param {number} valorMensal   - valor recomendado por mês
 * @returns {number} meses (arredondado pra cima); 0 se sem dado.
 */
export function prazoEstimadoSimples(saldoRestante, valorMensal) {
  const s = parseFloat(saldoRestante) || 0;
  const v = parseFloat(valorMensal) || 0;
  if (s <= 0 || v <= 0) return 0;
  return Math.ceil(s / v);
}
