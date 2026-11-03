import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Configuração usada pela CLI do Prisma (migrações, studio, seed).
 *
 * Migração precisa de conexão DIRETA ao Postgres — o pooler do Neon não aceita
 * os comandos que criam tabelas. A aplicação, no dia a dia, usa a DATABASE_URL
 * (com pooler); aqui procuramos a direta, nesta ordem:
 *
 *  1. DIRECT_URL — o nome que este projeto documenta.
 *  2. DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING — os nomes que a
 *     integração Neon da Vercel cria sozinha.
 *  3. A própria DATABASE_URL sem o "-pooler" no host — no Neon, a conexão direta
 *     é exatamente isso. Assim basta configurar uma variável.
 *
 * `||` em vez de `??`: variável vazia (como vem no .env.example) conta como
 * ausente. Com `??`, o Prisma recebia "" e recusava a configuração.
 */
function urlParaMigracoes(): string | undefined {
  const direta =
    process.env["DIRECT_URL"] ||
    process.env["DATABASE_URL_UNPOOLED"] ||
    process.env["POSTGRES_URL_NON_POOLING"];
  if (direta) return direta;

  return process.env["DATABASE_URL"]?.replace("-pooler.", ".") || undefined;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: urlParaMigracoes(),
    // Só é necessária para criar novas migrações (`npm run db:migrar`), num
    // banco descartável. Aplicar migrações prontas — inclusive no deploy — não
    // usa isto.
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"] || undefined,
  },
});
