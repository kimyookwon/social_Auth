// @TASK P0-T3, P2-T1 - 글로벌 에러 처리 미들웨어 (에러 타입별 응답 포맷팅)
// @SPEC docs/planning/02-trd.md#에러-처리

import { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError, OAuthError } from '../utils/errors.util';

export const errorMiddleware = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // 스택 트레이스 로깅 (응답에는 미포함)
  console.error('서버 에러:', err.stack);

  // ValidationError: 400 Bad Request (Zod 검증 실패 또는 잘못된 state 등)
  if (err instanceof ValidationError) {
    res.status(400).json({
      error: err.code,
      message: err.message,
      details: err.details ?? {},
    });
    return;
  }

  // OAuthError: 401 Unauthorized (OAuth 플로우 오류)
  if (err instanceof OAuthError) {
    res.status(401).json({
      error: err.code,
      message: err.message,
    });
    return;
  }

  // AppError (DatabaseError 포함): 상태코드에 따라 응답
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.code,
      message: process.env.NODE_ENV === 'development' ? err.message : '서버 오류가 발생했습니다',
    });
    return;
  }

  // 예상치 못한 에러: 500 Internal Server Error
  // Invalid state 오류는 OAuthError로 처리 (아직 변환 안 된 경우 대비)
  if (err.message?.toLowerCase().includes('invalid state')) {
    res.status(400).json({
      error: 'ValidationError',
      message: err.message,
      details: {},
    });
    return;
  }

  res.status(500).json({
    error: 'InternalServerError',
    message: process.env.NODE_ENV === 'development' ? err.message : '서버 오류가 발생했습니다',
  });
};
