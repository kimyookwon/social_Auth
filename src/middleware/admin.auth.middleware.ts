// @TASK Code Review Fix - 관리자 API 키 인증 미들웨어
// @SPEC docs/planning/03-features.md#F2.1 — 관리자 인증 필수

import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';

/**
 * 관리자 API 키 인증 미들웨어 팩토리
 * x-admin-api-key 헤더로 인증 검증
 * timingSafeEqual 사용으로 timing attack 방지
 */
export function createAdminAuthMiddleware(apiKey: string) {
  const apiKeyBuf = Buffer.from(apiKey);

  return (_req: Request, res: Response, next: NextFunction): void => {
    const key = _req.headers['x-admin-api-key'];

    // 타입 및 길이 검증 (timingSafeEqual은 동일 길이 버퍼만 비교 가능)
    if (typeof key !== 'string' || key.length !== apiKey.length) {
      res.status(401).json({
        error: 'Unauthorized',
        message: '관리자 인증이 필요합니다. x-admin-api-key 헤더를 확인하세요',
      });
      return;
    }

    // 상수 시간 비교 (timing attack 방지)
    const keyBuf = Buffer.from(key);
    if (!crypto.timingSafeEqual(keyBuf, apiKeyBuf)) {
      res.status(401).json({
        error: 'Unauthorized',
        message: '관리자 인증이 필요합니다. x-admin-api-key 헤더를 확인하세요',
      });
      return;
    }

    next();
  };
}
