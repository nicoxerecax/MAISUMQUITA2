// lib/rateLimit.js
// Rate limiter via Supabase (persistente entre cold starts do Vercel).
// O Map() em memória reseta a cada deploy/cold start — inútil em serverless.
// Esta versão usa a tabela rate_limits no Supabase para persistir contagens.
//
// SQL para criar a tabela (rodar no Supabase SQL Editor):
// create table if not exists rate_limits (
//   key text primary key,
//   count int default 0,
//   reset_at timestamptz not null
// );
// alter table rate_limits enable row level security;
// -- Sem policies: apenas service role acessa

import { supabaseAdmin } from './supabase';

/**
 * Verifica rate limit por chave (ex: "cadastro:IP" ou "login:IP").
 * @param {string} key - identificador único (ação + IP)
 * @param {number} maxRequests - máximo de requisições
 * @param {number} windowMs - janela em ms
 * @returns {boolean} true = bloqueado
 */
export async function checarRateLimit(key, maxRequests = 10, windowMs = 60000) {
  try {
    const agora = new Date();
    const resetAt = new Date(agora.getTime() + windowMs);

    // Upsert atômico: incrementa ou cria
    const { data, error } = await supabaseAdmin.rpc('incrementar_rate_limit', {
      p_key: key,
      p_reset_at: resetAt.toISOString(),
      p_window_ms: windowMs,
    });

    if (error) {
      // Se a função RPC não existir, usa fallback permissivo (não bloqueia)
      console.warn('[rateLimit] RPC não disponível, pulando rate limit:', error.message);
      return false;
    }

    return (data || 0) > maxRequests;
  } catch (err) {
    console.warn('[rateLimit] erro, pulando:', err.message);
    return false; // fail open — não bloquear por erro interno
  }
}

/**
 * Extrai IP real da request, resistente a spoofing básico.
 * No Vercel, x-forwarded-for pode ser forjado pelo usuário.
 * Usa o último IP da cadeia (adicionado pelo Vercel, não pelo cliente).
 */
export function getClientIP(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  if (forwarded) {
    // O Vercel appenda o IP real como ÚLTIMO da lista
    const ips = forwarded.split(',').map(ip => ip.trim());
    return ips[ips.length - 1] || 'unknown';
  }
  return request.headers.get('x-real-ip') || 'unknown';
}
