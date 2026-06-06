// lib/calculadora.js — Algoritmo de quitação (sem IA, sem API)

/**
 * Calcula o plano de quitação mês a mês com juros compostos reais.
 * O pagamento mínimo é proporcional ao saldo — sem o piso fixo de R$50
 * que mascarava diferenças entre métodos em dívidas de valores baixos.
 */
export function calcularPlano(dividas, pagamentoMensalExtra = 0, metodo = 'avalanche') {
  if (!dividas || dividas.length === 0) {
    return { ordem: [], mesesTotal: 0, jurosTotal: 0, dataQuitacao: null, economiaVsSemPlano: 0 };
  }

  let saldos = dividas.map(d => ({
    id: d.id,
    credor: d.credor,
    saldo: parseFloat(d.valor) - parseFloat(d.pago || 0),
    juros: parseFloat(d.juros || 0) / 100,
    quitadaEm: null,
    jurosPagos: 0,
  })).filter(d => d.saldo > 0.01);

  if (saldos.length === 0) {
    return { ordem: [], mesesTotal: 0, jurosTotal: 0, dataQuitacao: null, economiaVsSemPlano: 0 };
  }

  // Pagamento mínimo: 3% do saldo (sem piso fixo — afeta diferença entre métodos)
  const minimo = (saldo) => saldo * 0.03;

  function reordenar(lista) {
    return [...lista].sort((a, b) =>
      metodo === 'avalanche'
        ? b.juros - a.juros   // maior juros primeiro
        : a.saldo - b.saldo   // menor saldo primeiro
    );
  }

  let mes = 0;
  const MAX_MESES = 600;

  while (saldos.some(d => d.saldo > 0.01) && mes < MAX_MESES) {
    mes++;
    let extraDisponivel = pagamentoMensalExtra;
    const ordenados = reordenar(saldos.filter(d => d.saldo > 0.01));

    // Aplicar juros e pagar mínimo de cada dívida
    for (const divida of saldos) {
      if (divida.saldo <= 0.01) continue;
      const jurosMes = divida.saldo * divida.juros;
      divida.saldo += jurosMes;
      divida.jurosPagos += jurosMes;
      const pagMin = Math.min(minimo(divida.saldo), divida.saldo);
      divida.saldo -= pagMin;
    }

    // Aplicar extra seguindo a ordem do método
    for (const alvo of ordenados) {
      if (extraDisponivel <= 0.01) break;
      const divida = saldos.find(d => d.id === alvo.id);
      if (!divida || divida.saldo <= 0.01) continue;
      const pagar = Math.min(extraDisponivel, divida.saldo);
      divida.saldo -= pagar;
      extraDisponivel -= pagar;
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
  const hoje = new Date();
  const dataQuitacao = new Date(hoje.getFullYear(), hoje.getMonth() + mesesTotal, 1);
  const ordem = [...saldos]
    .sort((a, b) => (a.quitadaEm || 9999) - (b.quitadaEm || 9999))
    .map(d => ({ id: d.id, credor: d.credor, meses: d.quitadaEm || mesesTotal, jurosPagos: d.jurosPagos }));

  return { ordem, mesesTotal, jurosTotal, dataQuitacao, economiaVsSemPlano: 0 };
}

export function compararPlanos(dividas, pagamentoMensalExtra = 0) {
  const avalanche = calcularPlano(dividas, pagamentoMensalExtra, 'avalanche');
  const boladeneve = calcularPlano(dividas, pagamentoMensalExtra, 'boladeneve');
  avalanche.economiaVsSemPlano = Math.max(0, boladeneve.jurosTotal - avalanche.jurosTotal);
  boladeneve.economiaVsSemPlano = Math.max(0, avalanche.jurosTotal - boladeneve.jurosTotal);
  const recomendado = avalanche.jurosTotal <= boladeneve.jurosTotal ? 'avalanche' : 'boladeneve';
  return { avalanche, boladeneve, recomendado };
}

export function formatarPrazo(meses) {
  if (!meses || meses <= 0) return '—';
  const anos = Math.floor(meses / 12);
  const m = meses % 12;
  if (anos === 0) return `${m} ${m === 1 ? 'mês' : 'meses'}`;
  if (m === 0) return `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  return `${anos} ${anos === 1 ? 'ano' : 'anos'} e ${m} ${m === 1 ? 'mês' : 'meses'}`;
}

export const SALARIO_MINIMO_2026 = 1621.00;
export const PCT_RECOMENDADO = 0.30;

export function valorRecomendado(rendaMensal) {
  const r = parseFloat(rendaMensal) || 0;
  return r > 0 ? r * PCT_RECOMENDADO : 0;
}

export function prazoEstimadoSimples(saldoRestante, valorMensal) {
  const s = parseFloat(saldoRestante) || 0;
  const v = parseFloat(valorMensal) || 0;
  if (s <= 0 || v <= 0) return 0;
  return Math.ceil(s / v);
}
