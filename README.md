# Achadinhos Pro Affiliate Store

Loja PWA em React + Supabase para produtos de afiliado, começando por Mercado
Livre. O app inclui vitrine pública, categorias, filtros, swipers, página de
produto, admin com Supabase Auth, importação manual por link, schedulers de busca,
refresh de produto e controle de qualidade.

## Rodar localmente

```bash
npm install
npm run dev -- --port 5175 --strictPort
```

A loja abre em `http://127.0.0.1:5175/`. Sem `.env`, ela usa dados demo para a
vitrine e bloqueia o admin real.

## Ambiente

Copie `.env.example` para `.env` e preencha:

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
MERCADO_LIVRE_AFFILIATE_ID=
MERCADO_LIVRE_AFFILIATE_TOOL_ID=
MERCADO_LIVRE_AFFILIATE_URL_PATTERN=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SCHEDULER_SECRET=
```

`MERCADO_LIVRE_AFFILIATE_URL_PATTERN` aceita `{url}`, `{encodedUrl}`, `{itemId}`,
`{affiliateId}` e `{toolId}`. Se estiver vazio, o import mantém o link original e
marca o produto para revisão, para não publicar tráfego com um formato de afiliado
chutado.

## Supabase

Arquivos principais:

- `supabase/migrations/20260514000000_initial_schema.sql`
- `supabase/functions/import-product`
- `supabase/functions/run-scheduler`
- `supabase/functions/refresh-product`
- `supabase/functions/quality-check`

Depois de criar ou escolher um projeto Supabase:

```bash
supabase link --project-ref <project-ref>
supabase db push
supabase functions deploy import-product
supabase functions deploy run-scheduler
supabase functions deploy refresh-product
supabase functions deploy quality-check
supabase secrets set --env-file .env
```

Crie o primeiro usuário no Supabase Auth e promova para admin:

```sql
update public.profiles
set is_admin = true
where email = 'seu-email@example.com';
```

## Cron

Use um cron global chamando `run-scheduler` a cada 15 minutos. A própria função
respeita `scheduler_configs.next_run_at`, então cada scheduler mantém o intervalo
definido no admin.

Use `x-scheduler-secret: <SCHEDULER_SECRET>` no request do cron para permitir a
execução sem sessão de admin.

## Verificação local

```bash
npm run build
```

O build validado gera `dist/` e pode emitir apenas aviso de chunk acima de 500 kB.
