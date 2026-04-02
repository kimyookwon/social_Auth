import type { Config } from 'drizzle-kit';

// @TASK P0-T2 - Drizzle ORM 설정
// @SPEC docs/planning/04-database-design.md#drizzle-configuration

export default {
  schema: './db/schema.ts',
  out: './db/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? './local.db',
  },
} satisfies Config;
