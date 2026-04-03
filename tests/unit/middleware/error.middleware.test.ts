// @TASK P2-T1 - 에러 처리 미들웨어 단위 테스트
// @TEST tests/unit/middleware/error.middleware.test.ts

import { Request, Response, NextFunction } from 'express';
import { errorMiddleware } from '../../../src/middleware/error.middleware';
import { AppError, ValidationError, OAuthError, DatabaseError } from '../../../src/utils/errors.util';

// 테스트용 모의 req/res/next
function makeRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

const req = {} as Request;
const next = jest.fn() as NextFunction;

describe('errorMiddleware', () => {
  let res: Response;

  beforeEach(() => {
    res = makeRes();
    jest.clearAllMocks();
    process.env['NODE_ENV'] = 'test';
  });

  // ===========================================================================
  // ValidationError
  // ===========================================================================
  describe('ValidationError', () => {
    it('400 상태코드 반환', () => {
      const err = new ValidationError('잘못된 입력');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('error 필드에 ValidationError 포함', () => {
      const err = new ValidationError('검증 실패');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'ValidationError' })
      );
    });

    it('details 필드 포함 (필드별 에러)', () => {
      const err = new ValidationError('검증 실패', { provider: ['필수 값'] });
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ details: { provider: ['필수 값'] } })
      );
    });

    it('details 없으면 빈 객체', () => {
      const err = new ValidationError('검증 실패');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ details: {} })
      );
    });
  });

  // ===========================================================================
  // OAuthError
  // ===========================================================================
  describe('OAuthError', () => {
    it('401 상태코드 반환', () => {
      const err = new OAuthError('토큰 교환 실패');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('error 필드에 OAuthError 포함', () => {
      const err = new OAuthError('인증 실패');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'OAuthError' })
      );
    });

    it('message 필드 포함', () => {
      const err = new OAuthError('구글 토큰 실패');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.any(String) })
      );
    });
  });

  // ===========================================================================
  // DatabaseError
  // ===========================================================================
  describe('DatabaseError', () => {
    it('500 상태코드 반환', () => {
      const err = new DatabaseError('DB 연결 실패');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('error 필드에 DatabaseError 포함', () => {
      const err = new DatabaseError('DB 오류');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'DatabaseError' })
      );
    });
  });

  // ===========================================================================
  // AppError (기본)
  // ===========================================================================
  describe('AppError', () => {
    it('지정된 statusCode 사용', () => {
      const err = new AppError('not found', 404, 'NotFoundError');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('커스텀 code 포함', () => {
      const err = new AppError('없음', 404, 'NotFoundError');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'NotFoundError' })
      );
    });
  });

  // ===========================================================================
  // Invalid state (일반 Error)
  // ===========================================================================
  describe('Invalid state 에러 (일반 Error)', () => {
    it('Invalid state 메시지 포함 시 400 반환', () => {
      const err = new Error('Invalid state');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('ValidationError 코드 반환', () => {
      const err = new Error('Invalid state: CSRF 감지');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'ValidationError' })
      );
    });
  });

  // ===========================================================================
  // 일반 Error (예상치 못한 에러)
  // ===========================================================================
  describe('일반 Error', () => {
    it('500 상태코드 반환', () => {
      const err = new Error('예상치 못한 에러');
      errorMiddleware(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('InternalServerError 코드 반환', () => {
      const err = new Error('crash');
      errorMiddleware(err, req, res, next);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ error: 'InternalServerError' })
      );
    });
  });
});

// ===========================================================================
// 프로덕션 환경에서 메시지 마스킹
// ===========================================================================
describe('프로덕션 환경 메시지 마스킹', () => {
  let prodRes: Response;

  beforeEach(() => {
    prodRes = makeRes();
    jest.clearAllMocks();
    process.env['NODE_ENV'] = 'production';
  });

  afterEach(() => {
    process.env['NODE_ENV'] = 'test';
  });

  it('AppError — production에서 메시지 마스킹', () => {
    const err = new AppError('민감한 내부 정보', 503, 'ServiceError');
    errorMiddleware(err, req, prodRes, next);
    expect(prodRes.status).toHaveBeenCalledWith(503);
    expect(prodRes.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: '서버 오류가 발생했습니다' })
    );
  });

  it('일반 Error — production에서 메시지 마스킹', () => {
    const err = new Error('민감한 스택 정보');
    errorMiddleware(err, req, prodRes, next);
    expect(prodRes.status).toHaveBeenCalledWith(500);
    expect(prodRes.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: '서버 오류가 발생했습니다' })
    );
  });
});

// ===========================================================================
// AppError / ValidationError / OAuthError / DatabaseError 클래스 자체 테스트
// ===========================================================================
describe('커스텀 에러 클래스', () => {
  describe('AppError', () => {
    it('기본 statusCode는 500', () => {
      const err = new AppError('에러');
      expect(err.statusCode).toBe(500);
    });

    it('메시지가 올바르게 설정됨', () => {
      const err = new AppError('테스트 메시지');
      expect(err.message).toBe('테스트 메시지');
    });

    it('Error 인스턴스', () => {
      expect(new AppError('에러')).toBeInstanceOf(Error);
    });
  });

  describe('ValidationError', () => {
    it('statusCode 400', () => {
      expect(new ValidationError('에러').statusCode).toBe(400);
    });

    it('code는 ValidationError', () => {
      expect(new ValidationError('에러').code).toBe('ValidationError');
    });

    it('AppError 인스턴스', () => {
      expect(new ValidationError('에러')).toBeInstanceOf(AppError);
    });
  });

  describe('OAuthError', () => {
    it('statusCode 401', () => {
      expect(new OAuthError('에러').statusCode).toBe(401);
    });

    it('code는 OAuthError', () => {
      expect(new OAuthError('에러').code).toBe('OAuthError');
    });
  });

  describe('DatabaseError', () => {
    it('statusCode 500', () => {
      expect(new DatabaseError('에러').statusCode).toBe(500);
    });

    it('code는 DatabaseError', () => {
      expect(new DatabaseError('에러').code).toBe('DatabaseError');
    });
  });
});
