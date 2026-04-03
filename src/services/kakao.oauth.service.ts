// @TASK P1-T6 - Kakao OAuth 플로우 서비스
// @SPEC docs/planning/02-trd.md#Kakao-OAuth
// @TEST tests/integration/oauth.kakao.test.ts

import axios from 'axios';
import { generateCodeVerifier, generateCodeChallenge, generateState } from '../utils/crypto.util';
import { ConfigService } from './config.service';
import { UserRepository } from '../repositories/user.repository';
import type { Request } from 'express';
import type { User } from '../../db/schema';
import { AppError } from '../utils/errors.util';

/**
 * Kakao OAuth 서비스
 * - PKCE (S256) 기반 인증 코드 흐름
 * - DB에서 OAuth 키 조회 (하드코딩 금지)
 * - 세션 기반 state/codeVerifier 관리
 */
export class KakaoOAuthService {
  constructor(
    private configService: ConfigService,
    private userRepository: UserRepository
  ) {}

  /**
   * Kakao OAuth 인증 URL 생성
   * 1. DB에서 Kakao 설정 조회
   * 2. PKCE code_verifier/code_challenge 생성
   * 3. CSRF 방지용 state 생성
   * 4. 세션에 codeVerifier, state 저장
   */
  async getKakaoAuthUrl(req: Request): Promise<string> {
    const config = await this.configService.getConfig('kakao');
    if (!config || !config.isActive) {
      throw new AppError('Kakao OAuth 설정이 없거나 비활성화됨', 400, 'ConfigError');
    }

    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);
    const state = generateState();

    // 세션에 PKCE, state 저장
    req.session.codeVerifier = codeVerifier;
    req.session.state = state;

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return `https://kauth.kakao.com/oauth/authorize?${params.toString()}`;
  }

  /**
   * Kakao OAuth 콜백 처리
   * 1. state 검증 (CSRF 방지)
   * 2. authorization code → access token 교환
   * 3. access token으로 사용자 정보 조회
   * 4. DB에 사용자 findOrCreate
   */
  async handleKakaoCallback(code: string, state: string, req: Request): Promise<User> {
    // state 검증
    if (req.session.state !== state) {
      throw new Error('Invalid state');
    }

    const config = await this.configService.getConfig('kakao');
    if (!config) {
      throw new Error('Kakao OAuth 설정 없음');
    }

    // 토큰 교환
    const tokenResponse = await axios.post(
      'https://kauth.kakao.com/oauth/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        code,
        code_verifier: req.session.codeVerifier ?? '',
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    // 사용자 정보 조회
    const userInfoResponse = await axios.get('https://kapi.kakao.com/v2/user/me', {
      headers: { Authorization: `Bearer ${tokenResponse.data.access_token}` },
    });

    const kakaoAccount = userInfoResponse.data.kakao_account;

    // DB에 사용자 findOrCreate
    return this.userRepository.findOrCreate({
      provider: 'kakao',
      providerId: String(userInfoResponse.data.id),
      email: kakaoAccount?.email,
      name: kakaoAccount?.profile?.nickname,
    });
  }
}
