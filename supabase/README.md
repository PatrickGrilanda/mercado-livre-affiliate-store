# Supabase setup

This project keeps all database and Edge Function code under `supabase/`.

## First admin

After creating the first Supabase Auth user, promote it manually:

```sql
update public.profiles
set is_admin = true
where email = 'you@example.com';
```

## Scheduled scraping

Create one platform Cron job that calls `run-scheduler` every 15 minutes. The
function reads `scheduler_configs.next_run_at`, so each scheduler can keep its
own interval without creating one database cron row per search.

Use Supabase Vault for the project URL and anon/service token before scheduling
HTTP function calls from `pg_cron`/`pg_net`.

## Affiliate URL pattern

Set `MERCADO_LIVRE_AFFILIATE_URL_PATTERN` to the current Mercado Livre affiliate
format used by your account. Supported placeholders:

- `{url}`: source product URL
- `{encodedUrl}`: URL encoded source product URL
- `{itemId}`: Mercado Livre item id
- `{affiliateId}`: `MERCADO_LIVRE_AFFILIATE_ID`
- `{toolId}`: `MERCADO_LIVRE_AFFILIATE_TOOL_ID`

If the pattern is empty, imports keep the original Mercado Livre URL and flag the
product for review so public traffic does not use a guessed affiliate format.
