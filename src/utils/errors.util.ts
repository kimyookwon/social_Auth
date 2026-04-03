// @TASK P2-T1 - 커스텀 에러 클래스 정의
// @SPEC docs/planning/02-trd.md#에러-처리

/** 모든 앱 에러의 기본 클래스 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'AppError'
  ) {
    super(message);
    this.name = this.constructor.name;
    // V8 스택 트레이스 최적화
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/** Zod 검증 실패 에러 (400) */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly details?: Record<string, string[]>
  ) {
    super(message, 400, 'ValidationError');
  }
}

/** OAuth 플로우 오류 (401) */
export class OAuthError extends AppError {
  constructor(message: string) {
    super(message, 401, 'OAuthError');
  }
}

/** DB 쿼리 오류 (500) */
export class DatabaseError extends AppError {
  constructor(message: string) {
    super(message, 500, 'DatabaseError');
  }
}
