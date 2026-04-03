// @TASK P0-T3, P3-T2 - Zod 기반 환경 변수 검증
// @SPEC docs/planning/02-trd.md#환경변수

import dotenv from 'dotenv';
import { z } from 'zod';

// 환경 변수 로드 (다른 모듈에서 env를 import할 때 자동 실행)
dotenv.config();

const envSchema = z.object({
  // ─── 필수 변수 ─────────────────────────────────────────────────────────────
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000'),

  /** 세션 서명 키 (최소 32자, 운영 환경에서는 반드시 교체) */
  SESSION_SECRET: z.string().min(32, '세션 시크릿은 32자 이상이어야 합니다'),

  /** SQLite DB 파일 경로 */
  DATABASE_URL: z.string().default('./local.db'),

  /** 관리자 API 키 (최소 16자, /admin/* 엔드포인트 접근 시 x-admin-api-key 헤더에 전달) */
  ADMIN_API_KEY: z.string().min(16, '관리자 API 키는 16자 이상이어야 합니다'),

  // ─── 선택 변수 (OAuth 설정은 관리자 UI에서도 등록 가능) ────────────────────
  /** Google OAuth 클라이언트 ID (선택 — DB 관리자 설정 우선) */
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),

  /** Kakao OAuth 클라이언트 ID (선택 — DB 관리자 설정 우선) */
  KAKAO_CLIENT_ID: z.string().optional(),
  KAKAO_CLIENT_SECRET: z.string().optional(),
  KAKAO_REDIRECT_URI: z.string().url().optional(),

  /** Naver OAuth 클라이언트 ID (선택 — DB 관리자 설정 우선) */
  NAVER_CLIENT_ID: z.string().optional(),
  NAVER_CLIENT_SECRET: z.string().optional(),
  NAVER_REDIRECT_URI: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

const parseEnv = (): Env => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const missing = Object.entries(result.error.format())
      .filter(([key]) => key !== '_errors')
      .map(([key, val]) => {
        const msgs = (val as { _errors: string[] })._errors;
        return `  - ${key}: ${msgs.join(', ')}`;
      })
      .join('\n');
    console.error(`환경 변수 검증 실패:\n${missing}`);
    console.error('\n.env.example 파일을 참고해 .env 파일을 생성하세요.');
    process.exit(1);
  }
  return result.data;
};

export const env = parseEnv();
