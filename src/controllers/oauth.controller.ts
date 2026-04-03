// @TASK P1-T5, P1-T6, P1-T7 - OAuth 컨트롤러 (Google / Kakao / Naver)
// @SPEC docs/planning/02-trd.md#OAuth-플로우

import { Request, Response, NextFunction } from 'express';
import { OAuthService } from '../services/oauth.service';
import { KakaoOAuthService } from '../services/kakao.oauth.service';
import { NaverOAuthService } from '../services/naver.oauth.service';

type Provider = 'google' | 'kakao' | 'naver';
const SUPPORTED_PROVIDERS: Provider[] = ['google', 'kakao', 'naver'];

export class OAuthController {
  constructor(
    private readonly oauthService: OAuthService,
    private readonly kakaoOAuthService: KakaoOAuthService,
    private readonly naverOAuthService: NaverOAuthService
  ) {}

  /**
   * GET /oauth/auth/:provider
   * 소셜 OAuth 인증 URL로 리다이렉트
   */
  authorize = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { provider } = req.params;

      if (!SUPPORTED_PROVIDERS.includes(provider as Provider)) {
        res.status(400).json({ error: `지원하지 않는 provider: ${provider}` });
        return;
      }

      let authUrl: string;
      if (provider === 'google') {
        authUrl = await this.oauthService.getGoogleAuthUrl(req);
      } else if (provider === 'kakao') {
        authUrl = await this.kakaoOAuthService.getKakaoAuthUrl(req);
      } else {
        authUrl = await this.naverOAuthService.getNaverAuthUrl(req);
      }

      // 콜백에서 어떤 provider인지 식별하기 위해 세션에 저장 (Express 5 params 타입 캐스팅)
      req.session.pendingProvider = provider as string;
      res.redirect(authUrl);
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /oauth/callback?code=...&state=...
   * OAuth 콜백 처리 → 세션 저장 → / 리다이렉트
   */
  callback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code, state } = req.query;

      if (!code || typeof code !== 'string') {
        res.status(400).json({ error: 'code 파라미터가 필요합니다' });
        return;
      }
      if (!state || typeof state !== 'string') {
        res.status(400).json({ error: 'state 파라미터가 필요합니다' });
        return;
      }

      const pendingProvider = req.session.pendingProvider;
      if (!pendingProvider) {
        res.status(400).json({ error: '인증 세션이 없습니다. 다시 로그인해주세요' });
        return;
      }

      if (pendingProvider === 'google') {
        const user = await this.oauthService.handleGoogleCallback(code, state, req);
        req.session.userId = user.id;
        req.session.provider = 'google';
      } else if (pendingProvider === 'kakao') {
        const user = await this.kakaoOAuthService.handleKakaoCallback(code, state, req);
        req.session.userId = user.id;
        req.session.provider = 'kakao';
      } else {
        const user = await this.naverOAuthService.handleNaverCallback(code, state, req);
        req.session.userId = user.id;
        req.session.provider = 'naver';
      }

      // 사용한 임시 세션 데이터 정리
      delete req.session.pendingProvider;
      delete req.session.codeVerifier;
      delete req.session.state;

      res.redirect('/');
    } catch (err) {
      next(err);
    }
  };
}
