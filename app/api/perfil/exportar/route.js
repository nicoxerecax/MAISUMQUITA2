// app/api/perfil/exportar/route.js
import { supabaseAdmin } from '../../../../lib/supabase';
import { getUserIdFromRequest } from '../../../../lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const [{ data: perfil }, { data: dividas }, { data: pagamentos }] = await Promise.all([
      supabaseAdmin.from('profiles').select('nome, email, created_at').eq('id', userId).single(),
      supabaseAdmin.from('dividas').select('credor, valor, juros, vencimento, status, created_at').eq('user_id', userId),
      supabaseAdmin.from('pagamentos').select('valor, data_pagamento, created_at').eq('user_id', userId),
    ]);

    const exportacao = {
      exportado_em: new Date().toISOString(),
      titular: perfil,
      dividas: dividas || [],
      pagamentos: pagamentos || [],
    };

    return new NextResponse(JSON.stringify(exportacao, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="meus-dados-quita.json"',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
