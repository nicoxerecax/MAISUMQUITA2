// app/api/perfil/route.js
import { supabaseAdmin } from '../../../lib/supabase';
import { getUserIdFromRequest } from '../../../lib/auth';
import { NextResponse } from 'next/server';

function unauthorized() {
  return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
}

// GET /api/perfil
export async function GET(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const { data: perfil, error } = await supabaseAdmin
      .from('profiles')
      .select('nome, email, telefone, plano_quitacao, renda_mensal, lgpd_aceito, created_at')
      .eq('id', userId)
      .single();

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ perfil });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

// PATCH /api/perfil
export async function PATCH(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    // Rejeitar Content-Type não-JSON (bloqueia CSRF via HTML form)
    if (!(request.headers.get('content-type') || '').includes('application/json'))
      return NextResponse.json({ error: 'Content-Type inválido.' }, { status: 415 });

    const campos = await request.json();
    const updates = {};

    // Whitelist + validação individual por campo
    if (campos.nome !== undefined) {
      if (typeof campos.nome !== 'string' || campos.nome.length > 120)
        return NextResponse.json({ error: 'Nome inválido.' }, { status: 400 });
      updates.nome = campos.nome.trim().slice(0, 120);
    }
    if (campos.telefone !== undefined) {
      if (typeof campos.telefone !== 'string' || campos.telefone.length > 20)
        return NextResponse.json({ error: 'Telefone inválido.' }, { status: 400 });
      updates.telefone = campos.telefone.replace(/[^0-9()+\- ]/g, '').slice(0, 20);
    }
    if (campos.plano_quitacao !== undefined) {
      if (!['avalanche', 'boladeneve'].includes(campos.plano_quitacao))
        return NextResponse.json({ error: 'Plano inválido.' }, { status: 400 });
      updates.plano_quitacao = campos.plano_quitacao;
    }
    if (campos.renda_mensal !== undefined) {
      const r = parseFloat(campos.renda_mensal);
      if (isNaN(r) || !isFinite(r) || r < 0 || r > 100_000_000)
        return NextResponse.json({ error: 'Renda inválida.' }, { status: 400 });
      updates.renda_mensal = r;
    }

    if (Object.keys(updates).length === 0)
      return NextResponse.json({ error: 'Nenhum campo válido para atualizar.' }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select().single();

    if (error) return NextResponse.json({ error: 'Operação não permitida.' }, { status: 400 });
    return NextResponse.json({ perfil: data });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}

// DELETE /api/perfil
export async function DELETE(request) {
  try {
    const userId = await getUserIdFromRequest(request);
    if (!userId) return unauthorized();

    await supabaseAdmin.from('pagamentos').delete().eq('user_id', userId);
    await supabaseAdmin.from('dividas').delete().eq('user_id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    await supabaseAdmin.auth.admin.deleteUser(userId);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 });
  }
}
