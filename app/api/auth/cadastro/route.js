// app/api/auth/cadastro/route.js
import { supabaseAdmin } from '@/lib/supabase';
import { validarCPF, validarEmail, validarSenha, sanitizar } from '@/lib/validations';
import { criptografarCPF } from '@/lib/crypto';
import { checarRateLimit, getClientIP } from '@/lib/rateLimit';
import { NextResponse } from 'next/server';

const LIMITS = {
  nome: 120,
  email: 254,
  telefone: 20,
  credor: 100,
  maxDividas: 50,
  maxValor: 100_000_000,
  maxRenda: 10_000_000,
};

function validarNumero(val, maximo = LIMITS.maxValor) {
  const n = parseFloat(val);
  if (isNaN(n) || !isFinite(n) || n < 0) return null;
  if (n > maximo) return null;
  return n;
}

export async function POST(request) {
  try {
    const ip = getClientIP(request);
    const bloqueado = await checarRateLimit(`cadastro:${ip}`, 5, 60000);
    if (bloqueado) {
      return NextResponse.json({ error: 'Muitas tentativas. Aguarde um minuto.' }, { status: 429 });
    }

    const body = await request.json();
    const {
      nome, cpf, email, senha, telefone,
      plano_quitacao = 'avalanche',
      dividas = [],
      renda_mensal,
    } = body;

    if (!nome?.trim() || nome.length > LIMITS.nome)
      return NextResponse.json({ error: 'Nome inválido.' }, { status: 400 });
    if (!email || email.length > LIMITS.email)
      return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
    if (!Array.isArray(dividas) || dividas.length > LIMITS.maxDividas)
      return NextResponse.json({ error: `Máximo de ${LIMITS.maxDividas} dívidas.` }, { status: 400 });
    if (!['avalanche', 'boladeneve'].includes(plano_quitacao))
      return NextResponse.json({ error: 'Plano inválido.' }, { status: 400 });
    if (!validarCPF(cpf))
      return NextResponse.json({ error: 'CPF inválido.' }, { status: 400 });
    if (!validarEmail(email))
      return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
    if (!validarSenha(senha))
      return NextResponse.json({ error: 'Senha fraca — use maiúscula, número e especial.' }, { status: 400 });

    // Renda mensal é OBRIGATÓRIA agora
    const rendaValidada = validarNumero(renda_mensal, LIMITS.maxRenda);
    if (rendaValidada === null || rendaValidada <= 0)
      return NextResponse.json({ error: 'Renda mensal inválida.' }, { status: 400 });

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: sanitizar(email).toLowerCase(),
      password: senha,
      email_confirm: true,
      user_metadata: { nome: sanitizar(nome) },
    });

    if (error) {
      // Mensagem genérica — não revelar detalhes internos
      return NextResponse.json({ error: 'Não foi possível criar a conta. Tente novamente.' }, { status: 400 });
    }

    const userId = data.user.id;
    const cpfCriptografado = criptografarCPF(cpf.replace(/\D/g, ''));

    await supabaseAdmin.from('profiles').insert({
      id: userId,
      nome: sanitizar(nome),
      cpf: cpfCriptografado,
      email: email.toLowerCase(),
      telefone: sanitizar((telefone || '').slice(0, LIMITS.telefone)),
      plano_quitacao,
      renda_mensal: rendaValidada,
      lgpd_aceito: true,
    });

    if (dividas.length > 0) {
      const rows = dividas
        .filter(d => d.credor && d.valor)
        .map(d => {
          const valor = validarNumero(d.valor);
          const juros = d.juros ? validarNumero(d.juros) : null;
          if (valor === null) return null;
          return {
            user_id: userId,
            credor: sanitizar(String(d.credor).slice(0, LIMITS.credor)),
            valor,
            juros,
            vencimento: d.vencimento ? converterDataParaISO(d.vencimento) : null,
            pago: 0,
            status: 'ativa',
          };
        })
        .filter(Boolean);

      if (rows.length > 0) {
        await supabaseAdmin.from('dividas').insert(rows);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[cadastro] erro interno');
    return NextResponse.json({ error: 'Erro interno. Tente novamente.' }, { status: 500 });
  }
}

function converterDataParaISO(data) {
  if (!data) return null;
  const partes = data.split('/');
  if (partes.length !== 3) return null;
  const [dd, mm, aaaa] = partes;
  if (!dd || !mm || !aaaa || aaaa.length !== 4) return null;
  const d = new Date(`${aaaa}-${mm}-${dd}`);
  if (isNaN(d.getTime())) return null;
  return `${aaaa}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
}
