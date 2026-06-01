import { NextResponse } from 'next/server';

// Simplificado: se o matcher já filtra, o middleware só roda onde precisa de proteção
export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // API routes — bloquear CSRF de outros domínios
  if (pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin') || '';
    const host = request.headers.get('host') || '';
    const origemPermitida =
      !origin ||
      origin.includes(host) ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1');

    if (!origemPermitida) {
      return NextResponse.json({ error: 'Origem não permitida.' }, { status: 403 });
    }
    return NextResponse.next();
  }

  // Páginas protegidas (Filtradas pelo matcher abaixo)
  const cookieHeader = request.headers.get('cookie') || '';
  
  // Procura de forma mais abrangente por qualquer indício de cookie do Supabase ou token de acesso
  const temSessaoSupabase = 
    cookieHeader.includes('sb-') || 
    cookieHeader.includes('supabase') || 
    cookieHeader.includes('token') ||
    cookieHeader.includes('session');

  if (!temSessaoSupabase) {
    // Armazena a página que o usuário tentou acessar para redirecionar depois do login, se quiser
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/perfil/:path*',
    '/dividas/:path*',
    '/plano/:path*',
    '/pagamento/:path*',
    '/relatorios/:path*',
    '/notificacoes/:path*',
    '/configuracoes/:path*',
    // API protegidas
    '/api/dividas/:path*',
    '/api/perfil/:path*',
    '/api/pagamentos/:path*',
    '/api/pluggy/:path*',
  ],
};
