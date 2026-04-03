// @TASK P0-T3 - express-session 설정 및 세션 타입 확장
// @SPEC docs/planning/02-trd.md#세션-관리

import session from 'express-session';
import { env } from './environment';

// 세션 데이터 타입 확장 (express-session module augmentation)
declare module 'express-session' {
  interface SessionData {
    userId?: number;
    provider?: string;
    codeVerifier?: string;
    state?: string;
    pendingProvider?: string;
  }
}

export const sessionConfig = session({
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,        // XSS 방지
    sameSite: 'lax',       // CSRF 방지
    secure: env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24, // 24시간
  },
});
