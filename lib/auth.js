// lib/auth.js
// Helper server-side para verificar sessão e extrair userId do token JWT.
// Usado em todas as API routes para prevenir IDOR.

import { createClient } from '@supabase/supabase-js';

/**
 * Extrai o userId do token de sessão do Supabase presente nos headers.
 * Retorna null se não houver sessão válida.
 * 
 * Isso previne IDOR: o userId sempre vem do token, nunca do body da request.
 */
export async function getUserIdFromRequest(request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) return null;

  // Pegar token do header Authorization ou cookie
  const authHeader = request.headers.get('authorization') || '';
  const cookieHeader = request.headers.get('cookie') || '';

  let accessToken = null;

  // Tentar Authorization: Bearer <token>
  if (authHeader.startsWith('Bearer ')) {
    accessToken = authHeader.replace('Bearer ', '').trim();
  }

  // Tentar cookie do Supabase (formato: sb-<project>-auth-token)
  if (!accessToken && cookieHeader) {
    const cookies = Object.fromEntries(
      cookieHeader.split(';').map(c => {
        const [k, ...v] = c.trim().split('=');
        return [k.trim(), v.join('=')];
      })
    );
    // Procurar cookie de auth do Supabase
    const authCookieKey = Object.keys(cookies).find(k =>
      k.includes('auth-token') && !k.includes('code-verifier')
    );
    if (authCookieKey) {
      try {
        const parsed = JSON.parse(decodeURIComponent(cookies[authCookieKey]));
        accessToken = parsed?.access_token || null;
      } catch {
        accessToken = cookies[authCookieKey];
      }
    }
  }

  if (!accessToken) return null;

  // Validar token com Supabase
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user) return null;

  return user.id;
}
