// app/api/pluggy/import/route.js
import { supabaseAdmin } from '../../../../lib/supabase';
import { getUserIdFromRequest } from '../../../../lib/auth';
import { NextResponse } from 'next/server';

const PLUGGY_API = 'https://api.pluggy.ai';

async function getPluggyApiKey() {
  const res = await fetch(`${PLUGGY_API}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clientId: process.env.PLUGGY_CLIENT_ID,
      clientSecret: process.env.PLUGGY_CLIENT_SECRET,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error('Erro ao autenticar no Pluggy');
  return data.apiKey;
}

export async function POST(request) {
  try {
    // userId do TOKEN — nunca do body
    const userId = await getUserIdFromRequest(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const { itemId } = await request.json();
    if (!itemId || typeof itemId !== 'string' || itemId.length > 100)
      return NextResponse.json({ error: 'itemId inválido.' }, { status: 400 });

    if (!process.env.PLUGGY_CLIENT_ID || !process.env.PLUGGY_CLIENT_SECRET)
      return NextResponse.json({ error: 'Pluggy não configurado.' }, { status: 503 });

    const apiKey = await getPluggyApiKey();

    const contasRes = await fetch(`${PLUGGY_API}/accounts?itemId=${encodeURIComponent(itemId)}`, {
      headers: { 'X-API-KEY': apiKey },
    });
    const contasData = await contasRes.json();
    const contas = contasData.results || [];

    const MAX_VALOR = 100_000_000;
    const dividasParaImportar = contas
      .filter(c => c.type === 'CREDIT')
      .map(c => ({
        user_id: userId,
        credor: String(c.name || 'Cartão de Crédito').slice(0, 100),
        valor: Math.min(Math.abs(parseFloat(c.balance) || 0), MAX_VALOR),
        juros: null, vencimento: null, pago: 0, status: 'ativa',
      }))
      .filter(d => d.valor > 0);

    if (dividasParaImportar.length > 0) {
      await supabaseAdmin.from('dividas').insert(dividasParaImportar);
    }

    return NextResponse.json({ importadas: dividasParaImportar.length });
  } catch (err) {
    console.error('[pluggy/import] erro interno');
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
