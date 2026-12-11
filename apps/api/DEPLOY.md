# BilikLab API — Cloudflare Production Deployment Guide

Production deployment checklist for `@biliklab/api` (Cloudflare Workers + D1 + KV + R2) and `@biliklab/web` (Cloudflare Pages).

## 1. Prerequisites

- Authenticated Wrangler CLI (`npx wrangler login`)
- Node.js 20+ & `pnpm` workspace built (`@biliklab/shared`)

## 2. Provision Cloudflare Resources

Run from `apps/api`:

```bash
# 1. Create D1 database
npx wrangler d1 create biliklab-db

# 2. Create KV namespace (for AI response caching & rate limits)
npx wrangler kv namespace create KV

# 3. Create R2 bucket (for question media & audio passages)
npx wrangler r2 bucket create biliklab-media
```

Update `apps/api/wrangler.toml` with the returned `database_id` and KV `id` under `[env.production]`.

For local development, copy `.dev.vars.example` to `.dev.vars` inside `apps/api` and fill in your local secrets (`.dev.vars` is gitignored).

## 3. Run D1 Migrations & Seed Data

```bash
# Apply schema & migrations to remote production D1
npx wrangler d1 execute biliklab-db --remote --file=./drizzle/0000_init.sql
npx wrangler d1 execute biliklab-db --remote --file=./drizzle/0001_promo_redemptions.sql
npx wrangler d1 execute biliklab-db --remote --file=./drizzle/0002_user_gender_birth_year.sql
npx wrangler d1 execute biliklab-db --remote --file=./drizzle/0003_tusi_memory.sql
npx wrangler d1 execute biliklab-db --remote --file=./drizzle/0004_knowledge_and_auth_security.sql
npx wrangler d1 execute biliklab-db --remote --env production --file=./drizzle/0005_tusi_settings.sql
npx wrangler d1 execute biliklab-db --remote --env production --file=./drizzle/0006_tusi_runtime_settings.sql
npx wrangler d1 execute biliklab-db --remote --env production --file=./drizzle/0007_google_profile_setup.sql
npx wrangler d1 execute biliklab-db --remote --env production --file=./drizzle/0008_mistake_diagnoses.sql
npx wrangler d1 execute biliklab-db --remote --env production --file=./drizzle/0009_ai_coach_quota.sql

# Seed initial curriculum, demo student & mock exams (idempotent)
npx wrangler d1 execute biliklab-db --remote --file=./src/db/seed.sql
npx wrangler d1 execute biliklab-db --remote --file=./src/db/seed_expansion.sql
```

Create an admin account without hardcoding passwords in SQL files:

```bash
# Generate SQL using PBKDF2-SHA256 from ADMIN_EMAIL and ADMIN_PASSWORD env vars
ADMIN_EMAIL="admin@example.az" ADMIN_PASSWORD="<strong-unique-password>" node ./scripts/create-admin.mjs > admin.sql
npx wrangler d1 execute biliklab-db --remote --file=./admin.sql
rm admin.sql

# Or execute directly against local D1:
ADMIN_EMAIL="admin@example.az" ADMIN_PASSWORD="<strong-unique-password>" node ./scripts/create-admin.mjs --local
```

## 4. Configure Production Secrets & Variables

Set non-secret environment variables in `apps/api/wrangler.toml` (`[env.production.vars]`):

- `ENVIRONMENT = "production"`
- `APP_URL = "https://biliklab.az"`
- `WHATSAPP_BOT_NUMBER = "994XXXXXXXXX"`
- `EXAM_DATE = "YYYY-MM-DD"` (optional, enables exam countdown on `/dashboard/today`)
- `AI_MODEL` / `AI_FALLBACK_MODEL` (optional)
- `MISTRAL_RESEARCH_API_KEY` (secret): enables both admin chat and research with the Mistral Conversations API and web search. `MISTRAL_RESEARCH_MODEL` optionally overrides `mistral-large-4`. The student tutor uses a separate gateway. Web search may incur provider charges.
- `ADMIN_CODE_MODEL` (optional): selects a model available on the existing AI gateway for admin code proposals. The student tutor uses its own model setting.
- `CODE_WORKER_GITHUB_TOKEN` (optional secret): enables the admin-only button that starts the private BilikLab code workflow. Use a fine-grained token for only `aqilmuraudov/biliklab` with repository Actions write permission. GitHub's workflow stores its Mistral model key separately.

Set encrypted secrets via Wrangler (`--env production`):

```bash
npx wrangler secret put JWT_SECRET --env production
npx wrangler secret put WHATSAPP_APP_SECRET --env production
npx wrangler secret put WHATSAPP_VERIFY_TOKEN --env production
# Optional: enable live LLM hints via OpenAI-compatible / Cloudflare AI Gateway
npx wrangler secret put AI_GATEWAY_URL --env production
npx wrangler secret put AI_API_KEY --env production
```

> If `AI_GATEWAY_URL` / `AI_API_KEY` are omitted, `/api/v1/ai/tutor` falls back to Workers AI or the deterministic Azerbaijani pedagogical guide without caching or consuming daily quota.

## 5. Deploy Worker API

```bash
# Typecheck first
pnpm -r typecheck

# Deploy Worker + Cron trigger ("0 16 * * SUN")
npx wrangler deploy --env production
```

Verify deployment:

```bash
curl https://<your-worker-domain>/health
```

## 6. Deploy Web & Parent Portal (`apps/web` to Cloudflare Pages)

From `apps/web`:

```bash
# Set VITE_API_URL in Cloudflare Pages environment variables to your Worker URL
pnpm --filter @biliklab/web build
npx wrangler pages deploy dist --project-name=biliklab-web
```
