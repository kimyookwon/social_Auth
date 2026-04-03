// @TASK P1-T2 - 관리자 라우트 정의
// @SPEC docs/planning/02-trd.md#관리자-설정-API

import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { ConfigService } from '../services/config.service';
import { IConfigRepository } from '../types/config.types';
import { createAdminAuthMiddleware } from '../middleware/admin.auth.middleware';

/**
 * 관리자 라우터 팩토리
 * 의존성 역전: Repository 인터페이스를 외부에서 주입
 * @param repository - 설정 Repository
 * @param adminApiKey - 관리자 API 키 (x-admin-api-key 헤더 검증용)
 */
export function createAdminRouter(repository: IConfigRepository, adminApiKey: string): Router {
  const router = Router();
  // 모든 /admin/* 엔드포인트에 인증 미들웨어 적용
  router.use(createAdminAuthMiddleware(adminApiKey));

  const configService = new ConfigService(repository);
  const controller = new AdminController(configService);

  // API 엔드포인트
  router.get('/config', controller.getConfigs);
  router.post('/config', controller.updateConfig);

  // 페이지 렌더링
  router.get('/config/page', controller.renderConfigPage);

  return router;
}
