// app/api/pagamentos/route.js
import { supabaseAdmin } from '../../../lib/supabase';
import { getUserIdFromRequest } from '../../../lib/auth';
import { NextResponse } from 'next/server';

function unauthorized() {
  return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
}

export async function GET(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { data, error } = await supabaseAdmin
      .from('pagamentos')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ pagamentos: data });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { dividaId, valor, dataPagamento } = await request.json();
    if (!dividaId) return NextResponse.json({ error: 'dividaId obrigatório.' }, { status: 400 });
    const MAX_VALOR = 100_000_000;
    const valorNum = parseFloat(valor);
    if (!valor || isNaN(valorNum) || !isFinite(valorNum) || valorNum <= 0 || valorNum > MAX_VALOR)
      return NextResponse.json({ error: 'Valor inválido.' }, { status: 400 });

    // Verificar que a dívida pertence ao usuário E calcular limite server-side
    const { data: divida } = await supabaseAdmin
      .from('dividas').select('id, valor, pago, user_id, status').eq('id', dividaId).single();
    if (!divida || divida.user_id !== userId)
      return NextResponse.json({ error: 'Dívida não encontrada.' }, { status: 404 });
    if (divida.status === 'quitada')
      return NextResponse.json({ error: 'Dívida já quitada.' }, { status: 400 });
    const restante = parseFloat(divida.valor) - parseFloat(divida.pago || 0);
    if (valorNum > restante + 0.01)
      return NextResponse.json({ error: 'Valor excede o saldo devedor.' }, { status: 400 });

    // Validar data de pagamento
    let dataNormalizada = null;
    if (dataPagamento) {
      const d = new Date(dataPagamento);
      if (isNaN(d.getTime())) return NextResponse.json({ error: 'Data inválida.' }, { status: 400 });
      // Não aceitar datas futuras > 1 dia (tolerância de fuso)
      if (d > new Date(Date.now() + 86400000)) return NextResponse.json({ error: 'Data não pode ser futura.' }, { status: 400 });
      dataNormalizada = d.toISOString().split('T')[0];
    }

    await supabaseAdmin.from('pagamentos').insert({
      user_id: userId,
      divida_id: dividaId,
      valor: valorNum,
      data_pagamento: dataNormalizada,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
