# Quita — Setup de Deploy A

## Pré-requisitos FODASE
- Conta no [Vercel](https://vercel.com)
- Projeto no [Supabase](https://supabase.com)
- Node.js >= 18

## 1. Supabase — configurar banco

No **SQL Editor** do Supabase, execute o arquivo `SETUP_SUPABASE.sql` da raiz do projeto.

Isso cria:
- Tabelas `profiles`, `dividas`, `pagamentos`, `rate_limits`
- Função RPC `incrementar_rate_limit`
- Políticas RLS para cada tabela

## 2. Variáveis de ambiente no Vercel

No painel do Vercel → Settings → Environment Variables, adicione:

| Variável | Onde pegar | Escopo |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL | All |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon key | All |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role key | All |
| `CRYPTO_KEY` | Gerar: `openssl rand -base64 32` | All |
| `PLUGGY_CLIENT_ID` | dashboard.pluggy.ai (opcional) | All |
| `PLUGGY_CLIENT_SECRET` | dashboard.pluggy.ai (opcional) | All |

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` nunca deve aparecer no frontend. Está protegida pois só é usada em API Routes (server-side).

## 3. Deploy

```bash
# Conecte o repositório no Vercel e faça push
git add .
git commit -m "feat: deploy inicial"
git push
```

O Vercel detecta Next.js automaticamente e faz o build.

## 4. Verificar

Após o deploy:
1. Acesse a URL do Vercel
2. Crie uma conta no app
3. Verifique se o perfil aparece na tabela `profiles` do Supabase
4. Verifique se as dívidas aparecem na tabela `dividas`

## Segurança implementada

- ✅ IDOR bloqueado — userId sempre extraído do JWT, nunca do body
- ✅ Rate limiting persistente via Supabase RPC
- ✅ AES-256-CBC com IV aleatório por operação para CPF
- ✅ CSRF bloqueado via Origin check + Content-Type validation
- ✅ Status/plano com whitelist explícita
- ✅ Inputs com limite de tamanho e sanitização
- ✅ Overpayment validado server-side
- ✅ Security headers: HSTS, CSP, X-Frame-Options, etc.
- ✅ .env nunca vai para o git (.gitignore configurado)
