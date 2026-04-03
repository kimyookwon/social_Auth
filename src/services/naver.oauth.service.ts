// @TASK P1-T7 - Naver OAuth 2.0 플로우 서비스
// @SPEC docs/planning/02-trd.md#네이버-OAuth

import axios from 'axios';
import { generateCodeVerifier, generateState } from '../utils/crypto.util';
import { ConfigService } from './config.service';
import { UserRepository } from '../repositories/user.repository';
import type { Request } from 'express';
import { AppError } from '../utils/errors.util';

/** Naver 사용자 프로필 응답 타입 */
interface NaverUserProfile {
  id: string;
  email: string;
  name: string;
}

/** Naver API 응답 래퍼 타입 */
interface NaverApiResponse {
  resultcode: string;
  message: string;
  response: NaverUserProfile;
}

/** Naver 토큰 응답 타입 */
interface NaverTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
}

/**
 * Naver OAuth 2.0 서비스
 * - DB에서 OAuth 설정 조회
 * - 인증 URL 생성 (state 기반 CSRF 방지)
 * - 콜백 처리 (토큰 교환 + 사용자 정보 조회)
 */
export class NaverOAuthService {
  constructor(
    private configService: ConfigService,
    private userRepository: UserRepository
  ) {}

  /**
   * Naver OAuth 인증 URL 생성
   * - DB에서 설정 조회
   * - state, codeVerifier 생성 후 세션에 저장
   * - 네이버 인증 페이지 URL 반환
   */
  async getNaverAuthUrl(req: Request): Promise<string> {
    const config = await this.configService.getConfig('naver');
    if (!config || !config.isActive) {
      throw new AppError('Naver OAuth 설정이 없거나 비활성화됨', 400, 'ConfigError');
    }

    const codeVerifier = generateCodeVerifier();
    const state = generateState();

    // 세션에 CSRF 방지용 state와 PKCE 용 codeVerifier 저장
    req.session.codeVerifier = codeVerifier;
    req.session.state = state;

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      state,
    });

    return `https://nid.naver.com/oauth2.0/authorize?${params}`;
  }

  /**
   * Naver 콜백 처리
   * 1. state 검증 (CSRF 방지)
   * 2. authorization code로 access_token 교환
   * 3. access_token으로 사용자 정보 조회
   * 4. 사용자 findOrCreate
   */
  async handleNaverCallback(code: string, state: string, req: Request) {
    // state 검증 (CSRF 방지)
    if (req.session.state !== state) {
      throw new Error('Invalid state');
    }

    const config = await this.configService.getConfig('naver');
    if (!config) {
      throw new Error('Naver OAuth 설정 없음');
    }

    // 토큰 교환 (authorization_code -> access_token)
    const tokenResponse = await axios.post<NaverTokenResponse>(
      'https://nid.naver.com/oauth2.0/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        code,
        state,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    // 사용자 정보 조회
    const userInfoResponse = await axios.get<NaverApiResponse>(
      'https://openapi.naver.com/v1/nid/me',
      {
        headers: { Authorization: `Bearer ${tokenResponse.data.access_token}` },
      }
    );

    const naverUser = userInfoResponse.data.response;

    // 사용자 조회 또는 생성
    return this.userRepository.findOrCreate({
      provider: 'naver',
      providerId: naverUser.id,
      email: naverUser.email,
      name: naverUser.name,
    });
  }
}
