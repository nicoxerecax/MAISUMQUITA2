// app/api/pluggy/connect-token/route.js
// Gera um connect token para o widget Pluggy (Open Finance sandbox)
import { NextResponse } from 'next/server';
import { getUserIdFromRequest } from '../../../../lib/auth';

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
  if (!res.ok) throw new Error(data.message || 'Erro ao autenticar no Pluggy');
  return data.apiKey;
}

export async function POST(request) {
  try {
    // Requer autenticação — evita que estranhos gastem créditos Pluggy
    const userId = await getUserIdFromRequest(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    if (!process.env.PLUGGY_CLIENT_ID || !process.env.PLUGGY_CLIENT_SECRET) {
      return NextResponse.json({ error: 'Pluggy não configurado. Adicione PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET no .env.local' }, { status: 503 });
    }

    const apiKey = await getPluggyApiKey();

    const res = await fetch(`${PLUGGY_API}/connect_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': apiKey,
      },
      body: JSON.stringify({}),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Erro ao gerar connect token');

    return NextResponse.json({ connectToken: data.accessToken });
  } catch (err) {
    console.error('[pluggy/connect-token]', err);
    return NextResponse.json({ error: 'Erro ao conectar com Open Finance.' }, { status: 500 });
  }
}
