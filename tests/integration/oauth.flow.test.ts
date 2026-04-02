// @TASK P2-T2 - OAuth 플로우 통합 테스트 (Google + Kakao + Naver 공통 검증)
// @TEST tests/integration/oauth.flow.test.ts
/// <reference path="../../src/types/express-session.d.ts" />

import express from 'express';
import session from 'express-session';
import request from 'supertest';
import axios from 'axios';
import { ConfigData, IConfigRepository, ConfigInput } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { UserRepository } from '../../src/repositories/user.repository';
import { OAuthService } from '../../src/services/oauth.service';
import { KakaoOAuthService } from '../../src/services/kakao.oauth.service';
import { NaverOAuthService } from '../../src/services/naver.oauth.service';
import { createOAuthRouter } from '../../src/routes/oauth';
import { errorMiddleware } from '../../src/middleware/error.middleware';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock Repository
class MockConfigRepository implements IConfigRepository {
  private store: ConfigData[] = [];

  constructor(initial: ConfigData[] = []) {
    this.store = [...initial];
  }

  async findByProvider(provider: string): Promise<ConfigData | null> {
    return this.store.find(c => c.provider === provider) ?? null;
  }

  async findAll(): Promise<ConfigData[]> {
    return [...this.store];
  }

  async upsert(data: ConfigInput): Promise<ConfigData> {
    const now = new Date().toISOString();
    const existing = this.store.find(c => c.provider === data.provider);
    if (existing) {
      Object.assign(existing, { ...data, isActive: data.isActive ?? true, updatedAt: now });
      return { ...existing };
    }
    const config: ConfigData = {
      id: this.store.length + 1,
      ...data,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.store.push(config);
    return { ...config };
  }
}

class MockUserRepository {
  private store: Array<{ id: number; provider: string; providerId: string; email: string | null; name: string | null; createdAt: string }> = [];
  private nextId = 1;

  async findOrCreate(data: { provider: string; providerId: string; email?: string; name?: string }) {
    const existing = this.store.find(u => u.provider === data.provider && u.providerId === data.providerId);
    if (existing) return existing;
    const user = {
      id: this.nextId++,
      provider: data.provider,
      providerId: data.providerId,
      email: data.email ?? null,
      name: data.name ?? null,
      createdAt: new Date().toISOString(),
    };
    this.store.push(user);
    return user;
  }
}

function makeConfig(provider: string, active = true): ConfigData {
  return {
    id: 1,
    provider,
    clientId: `${provider}-client-id`,
    clientSecret: `${provider}-client-secret`,
    redirectUri: `http://localhost:3000/oauth/callback`,
    isActive: active,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function createTestApp(configs: ConfigData[]) {
  const app = express();
  app.use(session({
    secret: 'test-secret-oauth-flow-32chars!!',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  }));

  const repo = new MockConfigRepository(configs);
  const userRepo = new MockUserRepository();
  const configService = new ConfigService(repo);
  const oauthService = new OAuthService(configService, userRepo as unknown as UserRepository);
  const kakaoService = new KakaoOAuthService(configService, userRepo as unknown as UserRepository);
  const naverService = new NaverOAuthService(configService, userRepo as unknown as UserRepository);

  app.use('/oauth', createOAuthRouter(oauthService, kakaoService, naverService));
  app.use(errorMiddleware);

  return app;
}

// ===========================================================================
// 공통: authorize 엔드포인트
// ===========================================================================
describe('OAuth authorize 엔드포인트 (/oauth/auth/:provider)', () => {
  describe('지원하지 않는 provider', () => {
    it('unknown provider → 400 반환', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/facebook');
      expect(res.status).toBe(400);
    });

    it('빈 provider → 400 또는 404', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/');
      expect([400, 404]).toContain(res.status);
    });
  });

  describe('Google authorize', () => {
    it('302 리다이렉트', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/google');
      expect(res.status).toBe(302);
    });

    it('Google 인증 URL로 리다이렉트', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/google');
      expect(res.headers.location).toContain('accounts.google.com');
    });

    it('PKCE code_challenge 포함', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/google');
      expect(res.headers.location).toContain('code_challenge');
      expect(res.headers.location).toContain('code_challenge_method=S256');
    });

    it('CSRF state 파라미터 포함', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/auth/google');
      expect(res.headers.location).toContain('state=');
    });

    it('비활성화 설정 → 400', async () => {
      const app = createTestApp([makeConfig('google', false)]);
      const res = await request(app).get('/oauth/auth/google');
      expect(res.status).toBe(400);
    });
  });

  describe('Kakao authorize', () => {
    it('302 리다이렉트', async () => {
      const app = createTestApp([makeConfig('kakao')]);
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.status).toBe(302);
    });

    it('Kakao 인증 URL로 리다이렉트', async () => {
      const app = createTestApp([makeConfig('kakao')]);
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('kauth.kakao.com');
    });

    it('비활성화 설정 → 400', async () => {
      const app = createTestApp([makeConfig('kakao', false)]);
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.status).toBe(400);
    });
  });

  describe('Naver authorize', () => {
    it('302 리다이렉트', async () => {
      const app = createTestApp([makeConfig('naver')]);
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.status).toBe(302);
    });

    it('Naver 인증 URL로 리다이렉트', async () => {
      const app = createTestApp([makeConfig('naver')]);
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.headers.location).toContain('nid.naver.com');
    });

    it('비활성화 설정 → 400', async () => {
      const app = createTestApp([makeConfig('naver', false)]);
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.status).toBe(400);
    });
  });
});

// ===========================================================================
// callback 엔드포인트
// ===========================================================================
describe('OAuth callback 엔드포인트 (/oauth/callback)', () => {
  describe('필수 파라미터 검증', () => {
    it('code 없으면 400', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/callback?state=abc');
      expect(res.status).toBe(400);
    });

    it('state 없으면 400', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/callback?code=abc');
      expect(res.status).toBe(400);
    });

    it('pendingProvider 없으면 400', async () => {
      const app = createTestApp([makeConfig('google')]);
      const res = await request(app).get('/oauth/callback?code=abc&state=def');
      expect(res.status).toBe(400);
    });
  });

  describe('Google 콜백 플로우 (모킹)', () => {
    it('유효한 콜백 → / 리다이렉트', async () => {
      const app = createTestApp([makeConfig('google')]);
      const agent = request.agent(app);

      // state/codeVerifier 세션에 저장
      await agent.get('/oauth/auth/google');

      // Google API 모킹
      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'token', token_type: 'Bearer', expires_in: 3600 },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { sub: 'g-123', email: 'user@gmail.com', name: '테스트유저' },
      });

      // 세션에서 state 추출
      const authRes = await agent.get('/oauth/auth/google');
      const location = authRes.headers.location as string;
      const stateMatch = location.match(/state=([^&]+)/);
      const state = stateMatch ? decodeURIComponent(stateMatch[1]) : 'fallback';

      const res = await agent.get(`/oauth/callback?code=auth-code&state=${state}`);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });

    it('state 불일치 → 400', async () => {
      const app = createTestApp([makeConfig('google')]);
      const agent = request.agent(app);
      await agent.get('/oauth/auth/google');

      const res = await agent.get('/oauth/callback?code=code&state=wrong-state');
      expect(res.status).toBe(400);
    });
  });

  describe('PKCE 검증', () => {
    it('Google 토큰 교환에 code_verifier 전달', async () => {
      jest.clearAllMocks();
      const app = createTestApp([makeConfig('google')]);
      const agent = request.agent(app);

      const authRes = await agent.get('/oauth/auth/google');
      const location = authRes.headers.location as string;
      const stateMatch = location.match(/state=([^&]+)/);
      const state = stateMatch ? decodeURIComponent(stateMatch[1]) : '';

      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'tok', token_type: 'Bearer', expires_in: 3600 },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { sub: 'sub-1', email: 'e@g.com', name: 'U' },
      });

      await agent.get(`/oauth/callback?code=code123&state=${state}`);

      const postCall = mockedAxios.post.mock.calls[0];
      expect(postCall).toBeDefined();
      // 토큰 요청 body에 code_verifier가 포함되어야 함
      const body = postCall[1];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const hasVerifier = (body as any)?.code_verifier !== undefined
        || (typeof body === 'string' && body.includes('code_verifier'));
      expect(hasVerifier).toBe(true);
    });
  });
});
