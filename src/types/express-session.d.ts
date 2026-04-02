// @TASK P1-T5 - Express 세션 타입 확장
// @SPEC docs/planning/02-trd.md#세션-관리

import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: number;
    provider?: string;
    codeVerifier?: string;
    state?: string;
    pendingProvider?: string;
  }
}
