// app/api/dividas/route.js
import { supabaseAdmin } from '../../../lib/supabase';
import { getUserIdFromRequest } from '../../../lib/auth';
import { sanitizar } from '../../../lib/validations';
import { NextResponse } from 'next/server';

const MAX_VALOR = 100_000_000;
const MAX_STR = 100;

function sanitizarNumero(val) {
  if (val === undefined || val === null) return undefined;
  const n = parseFloat(val);
  if (isNaN(n) || !isFinite(n) || n < 0 || n > MAX_VALOR) return null;
  return n;
}


function converterDataParaISO(data) {
  if (!data) return null;
  if (data.includes('-') && data.length === 10) return data;
  const partes = data.split('/');
  if (partes.length !== 3) return null;
  const [dd, mm, aaaa] = partes;
  if (!dd || !mm || !aaaa || aaaa.length !== 4) return null;
  return `${aaaa}-${mm.padStart(2,'0')}-${dd.padStart(2,'0')}`;
}

function unauthorized() {
  return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
}

// GET /api/dividas
export async function GET(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    const { data, error } = await supabaseAdmin
      .from('dividas')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ dividas: data });
  } catch (err) {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
// POST /api/dividas
export async function POST(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { credor, valor, juros, vencimento } = await request.json();
    if (!credor?.trim() || credor.length > MAX_STR)
      return NextResponse.json({ error: 'Credor inválido.' }, { status: 400 });
    const valorNum = sanitizarNumero(valor);
    if (valorNum === null || valorNum <= 0)
      return NextResponse.json({ error: 'Valor inválido.' }, { status: 400 });

    const { data, error } = await supabaseAdmin.from('dividas').insert({
      user_id: userId,
      credor: sanitizar(credor),
      valor: sanitizarNumero(valor),
      juros: juros ? sanitizarNumero(juros) : null,
      vencimento: converterDataParaISO(vencimento),
      pago: 0,
      status: 'ativa',
    }).select().single();

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ divida: data });
  } catch (err) {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

// PUT /api/dividas
export async function PUT(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { id, credor, valor, juros, vencimento, pago, status } = await request.json();
    if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

    const updates = {};
    if (credor    !== undefined) updates.credor    = sanitizar(credor);
    if (valor !== undefined) { const v = sanitizarNumero(valor); if (v === null || v <= 0) return NextResponse.json({ error: 'Valor inválido.' }, { status: 400 }); updates.valor = v; }
    if (juros !== undefined) updates.juros = juros ? sanitizarNumero(juros) : null;
    if (vencimento!== undefined) updates.vencimento= converterDataParaISO(vencimento);
    if (pago !== undefined) { const p = sanitizarNumero(pago); if (p === null) return NextResponse.json({ error: 'Pago inválido.' }, { status: 400 }); updates.pago = p; }
    if (status !== undefined) {
      const STATUS_VALIDOS = ['ativa', 'quitada', 'pausada'];
      if (!STATUS_VALIDOS.includes(status))
        return NextResponse.json({ error: 'Status inválido.' }, { status: 400 });
      updates.status = status;
    }

    // user_id no WHERE garante que só o dono edita
    const { data, error } = await supabaseAdmin
      .from('dividas')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select().single();

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ divida: data });
  } catch (err) {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

// DELETE /api/dividas
export async function DELETE(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

    const { error } = await supabaseAdmin
      .from('dividas')
      .delete()
      .eq('id', id)
      .eq('user_id', userId); // garante que só o dono deleta

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
