// app/api/auth/login/route.js
// REMOVIDO: rota que confirmava existência de e-mail sem autenticação (user enumeration).
// O login é feito diretamente no cliente via supabase.auth.signInWithPassword().
// O Supabase já retorna mensagem genérica "Invalid login credentials" para ambos os casos
// (email não existe OU senha errada), prevenindo user enumeration nativamente.

import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ error: 'Use o cliente Supabase diretamente.' }, { status: 410 });
}
