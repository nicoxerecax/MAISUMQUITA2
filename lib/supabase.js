// lib/supabase.js
// ⚠️  Uso EXCLUSIVO em API Routes (server-side).
// Nunca importar em componentes 'use client'.
// Usa a SERVICE_ROLE_KEY que bypassa RLS — nunca expor no cliente.

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    'Variáveis obrigatórias faltando: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY'
  );
}

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
