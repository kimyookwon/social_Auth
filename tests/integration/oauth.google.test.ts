// @TASK P1-T5 - Google OAuth 2.0 + PKCE 통합 테스트
// @TEST tests/integration/oauth.google.test.ts

import express from 'express';
import session from 'express-session';
import request from 'supertest';
import axios from 'axios';
import { ConfigData, IConfigRepository, ConfigInput } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { UserRepository, CreateUserInput } from '../../src/repositories/user.repository';
import { OAuthService } from '../../src/services/oauth.service';
import { KakaoOAuthService } from '../../src/services/kakao.oauth.service';
import { NaverOAuthService } from '../../src/services/naver.oauth.service';
import { createOAuthRouter } from '../../src/routes/oauth';

// axios 모킹
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock ConfigRepository
class MockConfigRepository implements IConfigRepository {
  private store: ConfigData[] = [];
  private nextId = 1;

  async findByProvider(provider: string): Promise<ConfigData | null> {
    return this.store.find(c => c.provider === provider) ?? null;
  }

  async findAll(): Promise<ConfigData[]> {
    return [...this.store];
  }

  async upsert(data: ConfigInput): Promise<ConfigData> {
    const existing = this.store.find(c => c.provider === data.provider);
    const now = new Date().toISOString();
    if (existing) {
      existing.clientId = data.clientId;
      existing.clientSecret = data.clientSecret;
      existing.redirectUri = data.redirectUri;
      existing.isActive = data.isActive ?? true;
      existing.updatedAt = now;
      return { ...existing };
    }
    const newConfig: ConfigData = {
      id: this.nextId++,
      provider: data.provider,
      clientId: data.clientId,
      clientSecret: data.clientSecret,
      redirectUri: data.redirectUri,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.store.push(newConfig);
    return { ...newConfig };
  }

  clear(): void {
    this.store = [];
    this.nextId = 1;
  }
}

// Mock UserRepository (DB 의존성 제거)
class MockUserRepository {
  private store: Array<{ id: number; provider: string; providerId: string; email: string | null; name: string | null; createdAt: string }> = [];
  private nextId = 1;

  async findOrCreate(data: CreateUserInput) {
    const existing = this.store.find(
      u => u.provider === data.provider && u.providerId === data.providerId
    );
    if (existing) return existing;

    const newUser = {
      id: this.nextId++,
      provider: data.provider,
      providerId: data.providerId,
      email: data.email ?? null,
      name: data.name ?? null,
      createdAt: new Date().toISOString(),
    };
    this.store.push(newUser);
    return newUser;
  }
}

// 테스트용 Express 앱 생성 (세션 포함)
function createTestApp(configRepo: MockConfigRepository, userRepo: MockUserRepository) {
  const app = express();
  app.use(express.json());
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  }));

  const configService = new ConfigService(configRepo);
  const oauthService = new OAuthService(configService, userRepo as unknown as UserRepository);
  const kakaoOAuthService = new KakaoOAuthService(configService, userRepo as unknown as UserRepository);
  const naverOAuthService = new NaverOAuthService(configService, userRepo as unknown as UserRepository);
  const oauthRouter = createOAuthRouter(oauthService, kakaoOAuthService, naverOAuthService);
  app.use('/oauth', oauthRouter);

  // 에러 핸들러
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).json({ error: err.message });
  });

  return app;
}

describe('Google OAuth 2.0 + PKCE 플로우', () => {
  let configRepo: MockConfigRepository;
  let userRepo: MockUserRepository;
  let app: express.Express;

  beforeEach(async () => {
    configRepo = new MockConfigRepository();
    userRepo = new MockUserRepository();
    app = createTestApp(configRepo, userRepo);

    // Google 설정 미리 등록
    await configRepo.upsert({
      provider: 'google',
      clientId: 'test-google-client-id',
      clientSecret: 'test-google-client-secret',
      redirectUri: 'http://localhost:3000/oauth/callback',
      isActive: true,
    });

    jest.clearAllMocks();
  });

  describe('GET /oauth/auth/google', () => {
    it('302 리다이렉트 반환', async () => {
      const res = await request(app).get('/oauth/auth/google');
      expect(res.status).toBe(302);
    });

    it('Location 헤더에 accounts.google.com 포함', async () => {
      const res = await request(app).get('/oauth/auth/google');
      expect(res.headers.location).toContain('accounts.google.com');
    });

    it('code_challenge_method=S256 포함', async () => {
      const res = await request(app).get('/oauth/auth/google');
      const location = res.headers.location as string;
      expect(location).toContain('code_challenge_method=S256');
    });

    it('필수 OAuth 파라미터 포함 (client_id, redirect_uri, scope, state, code_challenge)', async () => {
      const res = await request(app).get('/oauth/auth/google');
      const location = res.headers.location as string;

      expect(location).toContain('client_id=test-google-client-id');
      expect(location).toContain('redirect_uri=');
      expect(location).toContain('scope=openid+email+profile');
      expect(location).toContain('state=');
      expect(location).toContain('code_challenge=');
      expect(location).toContain('response_type=code');
    });

    it('Google 설정이 없으면 400 에러', async () => {
      configRepo.clear();
      const res = await request(app).get('/oauth/auth/google');
      expect(res.status).toBe(400);
    });

    it('비활성화된 Google 설정이면 400 에러', async () => {
      configRepo.clear();
      await configRepo.upsert({
        provider: 'google',
        clientId: 'test-id',
        clientSecret: 'test-secret',
        redirectUri: 'http://localhost:3000/callback',
        isActive: false,
      });
      const res = await request(app).get('/oauth/auth/google');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /oauth/callback', () => {
    it('유효한 code와 state로 콜백 처리 -> / 리다이렉트', async () => {
      // Google 토큰 응답 모킹
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'mock-access-token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Google 사용자 정보 응답 모킹
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          sub: 'google-user-123',
          email: 'test@gmail.com',
          name: 'Test User',
        },
      });

      // 세션 쿠키를 유지하기 위해 agent 사용
      const agent = request.agent(app);

      // 1단계: auth URL 요청 -> 세션에 state, codeVerifier 저장
      const authRes = await agent.get('/oauth/auth/google');
      expect(authRes.status).toBe(302);

      // Location에서 state 추출
      const locationUrl = new URL(authRes.headers.location);
      const state = locationUrl.searchParams.get('state');
      expect(state).toBeTruthy();

      // 2단계: 콜백 요청
      const callbackRes = await agent
        .get(`/oauth/callback?code=mock-auth-code&state=${state}`);

      expect(callbackRes.status).toBe(302);
      expect(callbackRes.headers.location).toBe('/');
    });

    it('state 불일치 시 400 에러', async () => {
      const agent = request.agent(app);

      // auth 요청으로 세션에 state 저장
      await agent.get('/oauth/auth/google');

      // 잘못된 state로 콜백 요청
      const callbackRes = await agent
        .get('/oauth/callback?code=mock-code&state=invalid-state');

      expect(callbackRes.status).toBe(400);
    });

    it('code 없이 콜백 요청 시 400 에러', async () => {
      const agent = request.agent(app);
      await agent.get('/oauth/auth/google');

      const callbackRes = await agent.get('/oauth/callback?state=some-state');
      expect(callbackRes.status).toBe(400);
    });

    it('Google 토큰 교환 시 올바른 파라미터 전달', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'mock-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { sub: '123', email: 'test@gmail.com', name: 'Test' },
      });

      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/google');
      const locationUrl = new URL(authRes.headers.location);
      const state = locationUrl.searchParams.get('state');

      await agent.get(`/oauth/callback?code=test-code&state=${state}`);

      // axios.post 호출 검증
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/token',
        expect.objectContaining({
          code: 'test-code',
          client_id: 'test-google-client-id',
          client_secret: 'test-google-client-secret',
          redirect_uri: 'http://localhost:3000/oauth/callback',
          grant_type: 'authorization_code',
        })
      );

      // code_verifier가 전달되었는지 확인
      const postCallArgs = mockedAxios.post.mock.calls[0][1] as Record<string, unknown>;
      expect(postCallArgs.code_verifier).toBeDefined();
      expect(typeof postCallArgs.code_verifier).toBe('string');
    });

    it('Google 사용자 정보 조회 시 Bearer 토큰 사용', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'my-access-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { sub: '123', email: 'test@gmail.com', name: 'Test' },
      });

      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/google');
      const locationUrl = new URL(authRes.headers.location);
      const state = locationUrl.searchParams.get('state');

      await agent.get(`/oauth/callback?code=test-code&state=${state}`);

      // axios.get 호출 검증 (Bearer 토큰)
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        { headers: { Authorization: 'Bearer my-access-token' } }
      );
    });
  });
});
