// @TASK P1-T5 - Google OAuth 2.0 + PKCE 서비스
// @SPEC docs/planning/02-trd.md#OAuth-플로우

import axios from 'axios';
import { Request } from 'express';
import { generateCodeVerifier, generateCodeChallenge, generateState } from '../utils/crypto.util';
import { ConfigService } from './config.service';
import { UserRepository } from '../repositories/user.repository';
import { AppError } from '../utils/errors.util';

// Google 토큰 응답 타입
interface GoogleTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  id_token?: string;
  refresh_token?: string;
}

// Google 사용자 정보 응답 타입
interface GoogleUserInfo {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  email_verified?: boolean;
}

export class OAuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly userRepository: UserRepository
  ) {}

  /**
   * Google OAuth 인증 URL 생성 + PKCE + state 세션 저장
   * 1. DB에서 Google 설정 조회
   * 2. PKCE code_verifier/challenge 생성
   * 3. CSRF 방지용 state 생성
   * 4. 세션에 codeVerifier, state 저장
   * 5. Google 인증 URL 반환
   */
  async getGoogleAuthUrl(req: Request): Promise<string> {
    const config = await this.configService.getConfig('google');
    if (!config || !config.isActive) {
      throw new AppError('Google OAuth 설정이 없거나 비활성화됨', 400, 'ConfigError');
    }

    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);
    const state = generateState();

    // 세션에 PKCE verifier와 state 저장
    req.session.codeVerifier = codeVerifier;
    req.session.state = state;

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * Google 콜백 처리: code 교환 -> 사용자 정보 -> DB 저장
   * 1. state 검증 (CSRF 방지)
   * 2. authorization code -> access_token 교환
   * 3. access_token으로 사용자 정보 조회
   * 4. DB에 사용자 저장/조회 (findOrCreate)
   */
  async handleGoogleCallback(code: string, state: string, req: Request) {
    // Layer 2: state 검증 (CSRF 방지)
    if (!req.session.state || req.session.state !== state) {
      throw new Error('Invalid state');
    }

    const config = await this.configService.getConfig('google');
    if (!config) {
      throw new Error('Google OAuth 설정 없음');
    }

    // authorization code -> access_token 교환
    const tokenResponse = await axios.post<GoogleTokenResponse>(
      'https://oauth2.googleapis.com/token',
      {
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: req.session.codeVerifier,
      }
    );

    // access_token으로 사용자 정보 조회
    const userInfoResponse = await axios.get<GoogleUserInfo>(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${tokenResponse.data.access_token}` },
      }
    );

    // DB에 사용자 저장/조회
    const user = await this.userRepository.findOrCreate({
      provider: 'google',
      providerId: userInfoResponse.data.sub,
      email: userInfoResponse.data.email,
      name: userInfoResponse.data.name,
    });

    // 세션에 사용자 정보 저장
    req.session.userId = user.id;
    req.session.provider = 'google';

    // 사용한 PKCE/state 정보 정리
    delete req.session.codeVerifier;
    delete req.session.state;

    return user;
  }
}
