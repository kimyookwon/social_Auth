// @TASK Code Review Fix - 관리자 API 키 인증 미들웨어
// @SPEC docs/planning/03-features.md#F2.1 — 관리자 인증 필수

import { Request, Response, NextFunction } from 'express';

/**
 * 관리자 API 키 인증 미들웨어 팩토리
 * x-admin-api-key 헤더로 인증 검증
 */
export function createAdminAuthMiddleware(apiKey: string) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const key = _req.headers['x-admin-api-key'];
    if (key !== apiKey) {
      res.status(401).json({
        error: 'Unauthorized',
        message: '관리자 인증이 필요합니다. x-admin-api-key 헤더를 확인하세요',
      });
      return;
    }
    next();
  };
}
