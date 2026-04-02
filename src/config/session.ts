// @TASK P0-T3 - express-session 설정
// @SPEC docs/planning/02-trd.md#세션-관리

import session from 'express-session';
import { env } from './environment';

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
