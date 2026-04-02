// @TASK P0-T3 - Zod 기반 환경 변수 검증
// @SPEC docs/planning/02-trd.md#환경변수

import dotenv from 'dotenv';
import { z } from 'zod';

// 환경 변수 로드 (다른 모듈에서 env를 import할 때 자동 실행)
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000'),
  SESSION_SECRET: z.string().min(32, '세션 시크릿은 32자 이상이어야 합니다'),
  DATABASE_URL: z.string().default('./local.db'),
});

export type Env = z.infer<typeof envSchema>;

const parseEnv = (): Env => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('환경 변수 검증 실패:', result.error.format());
    process.exit(1);
  }
  return result.data;
};

export const env = parseEnv();
