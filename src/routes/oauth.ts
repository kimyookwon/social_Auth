// @TASK P1-T5, P1-T6, P1-T7 - OAuth 라우트 정의
// @SPEC docs/planning/02-trd.md#OAuth-플로우

import { Router } from 'express';
import { OAuthService } from '../services/oauth.service';
import { KakaoOAuthService } from '../services/kakao.oauth.service';
import { NaverOAuthService } from '../services/naver.oauth.service';
import { OAuthController } from '../controllers/oauth.controller';

/**
 * OAuth 라우터 팩토리
 * 3개 소셜 서비스를 외부에서 주입
 */
export function createOAuthRouter(
  oauthService: OAuthService,
  kakaoOAuthService: KakaoOAuthService,
  naverOAuthService: NaverOAuthService
): Router {
  const router = Router();
  const controller = new OAuthController(oauthService, kakaoOAuthService, naverOAuthService);

  // GET /oauth/auth/:provider - 인증 URL로 리다이렉트 (google|kakao|naver)
  router.get('/auth/:provider', controller.authorize);

  // GET /oauth/callback - 콜백 처리
  router.get('/callback', controller.callback);

  return router;
}
