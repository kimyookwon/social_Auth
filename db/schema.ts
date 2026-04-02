import {
  sqliteTable,
  integer,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// @TASK P0-T2 - 소셜 로그인 설정 테이블 정의
// @SPEC docs/planning/04-database-design.md#social-configs-table
export const socialConfigs = sqliteTable(
  'social_configs',
  {
    // 프라이머리 키
    id: integer('id').primaryKey({ autoIncrement: true }),

    // 소셜 제공자 (google, kakao, naver)
    provider: text('provider').unique().notNull(),

    // OAuth 클라이언트 ID
    clientId: text('client_id').notNull(),

    // OAuth 클라이언트 시크릿
    clientSecret: text('client_secret').notNull(),

    // OAuth 리다이렉트 URI
    redirectUri: text('redirect_uri').notNull(),

    // 활성화 여부 (0 = false, 1 = true)
    isActive: integer('is_active', { mode: 'boolean' }).default(true).notNull(),

    // 생성 시간
    createdAt: text('created_at')
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),

    // 수정 시간
    updatedAt: text('updated_at')
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => ({
    // provider로 빠른 조회
    providerIdx: uniqueIndex('idx_social_configs_provider').on(
      table.provider
    ),
  })
);

// @TASK P0-T2 - 사용자 테이블 정의
// @SPEC docs/planning/04-database-design.md#users-table
export const users = sqliteTable(
  'users',
  {
    // 프라이머리 키
    id: integer('id').primaryKey({ autoIncrement: true }),

    // 소셜 제공자 (google, kakao, naver)
    provider: text('provider').notNull(),

    // 제공자의 사용자 ID
    providerId: text('provider_id').notNull(),

    // 사용자 이메일
    email: text('email'),

    // 사용자 이름
    name: text('name'),

    // 생성 시간
    createdAt: text('created_at')
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => ({
    // provider와 providerId의 복합 유니크 인덱스
    providerUserIdUnique: uniqueIndex('idx_users_provider_id').on(
      table.provider,
      table.providerId
    ),

    // 이메일로 빠른 조회
    emailIdx: uniqueIndex('idx_users_email').on(table.email),
  })
);

// 타입 정의
export type SocialConfig = typeof socialConfigs.$inferSelect;
export type NewSocialConfig = typeof socialConfigs.$inferInsert;

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
