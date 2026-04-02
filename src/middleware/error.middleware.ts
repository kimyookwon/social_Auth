// @TASK P0-T3 - 글로벌 에러 처리 미들웨어
// @SPEC docs/planning/02-trd.md#에러-처리

import { Request, Response, NextFunction } from 'express';

export const errorMiddleware = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('서버 에러:', err.stack);
  res.status(500).json({
    error: 'InternalServerError',
    message: process.env.NODE_ENV === 'development' ? err.message : '서버 오류가 발생했습니다',
  });
};
