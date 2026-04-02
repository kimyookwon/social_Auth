// @TASK P1-T8 - 뷰 라우트 정의 (/, /login, /logout)
// @SPEC docs/planning/02-trd.md#세션-관리

import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { UserRepository } from '../repositories/user.repository';
import { ConfigService } from '../services/config.service';

/**
 * 뷰 라우터 팩토리
 * 의존성 주입: UserRepository, ConfigService를 외부에서 주입
 */
export function createViewsRouter(
  userRepository: UserRepository,
  configService: ConfigService
): Router {
  const router = Router();
  const controller = new UserController(userRepository, configService);

  // GET / - 홈 페이지
  router.get('/', controller.getHome);

  // GET /login - 소셜 로그인 페이지
  router.get('/login', controller.getLogin);

  // GET /logout - 로그아웃 (세션 삭제 + 홈 리다이렉트)
  router.get('/logout', controller.logout);

  return router;
}
