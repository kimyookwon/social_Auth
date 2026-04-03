// @TASK P1-T7 - Naver OAuth 2.0 통합 테스트
// @TEST tests/integration/oauth.naver.test.ts

import express from 'express';
import session from 'express-session';
import request from 'supertest';
import axios from 'axios';
import { ConfigData, IConfigRepository, ConfigInput } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { CreateUserInput } from '../../src/repositories/user.repository';
import { NaverOAuthService } from '../../src/services/naver.oauth.service';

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
  private store: Array<{
    id: number;
    provider: string;
    providerId: string;
    email: string | null;
    name: string | null;
    createdAt: string;
  }> = [];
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
function createTestApp(naverService: NaverOAuthService) {
  const app = express();
  app.use(express.json());
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  }));

  // Naver 인증 URL 리다이렉트
  app.get('/oauth/auth/naver', async (req, res, next) => {
    try {
      const authUrl = await naverService.getNaverAuthUrl(req);
      res.redirect(authUrl);
    } catch (err) {
      next(err);
    }
  });

  // Naver 콜백 처리
  app.get('/oauth/callback', async (req, res, next) => {
    try {
      const { code, state } = req.query;
      if (!code || typeof code !== 'string') {
        throw new Error('code 파라미터가 필요합니다');
      }
      if (!state || typeof state !== 'string') {
        throw new Error('state 파라미터가 필요합니다');
      }

      const user = await naverService.handleNaverCallback(code, state, req);
      req.session.userId = user.id;
      req.session.provider = 'naver';
      res.redirect('/');
    } catch (err) {
      next(err);
    }
  });

  // 에러 핸들러
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).json({ error: err.message });
  });

  return app;
}

describe('Naver OAuth 2.0 플로우', () => {
  let configRepo: MockConfigRepository;
  let userRepo: MockUserRepository;
  let naverService: NaverOAuthService;
  let app: express.Express;

  beforeEach(async () => {
    configRepo = new MockConfigRepository();
    userRepo = new MockUserRepository();

    const configService = new ConfigService(configRepo);
    naverService = new NaverOAuthService(
      configService,
      userRepo as unknown as import('../../src/repositories/user.repository').UserRepository
    );
    app = createTestApp(naverService);

    // Naver 설정 미리 등록
    await configRepo.upsert({
      provider: 'naver',
      clientId: 'test-naver-client-id',
      clientSecret: 'test-naver-client-secret',
      redirectUri: 'http://localhost:3000/oauth/callback',
      isActive: true,
    });

    jest.clearAllMocks();
  });

  describe('GET /oauth/auth/naver', () => {
    it('302 리다이렉트 반환', async () => {
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.status).toBe(302);
    });

    it('Location 헤더에 nid.naver.com 포함', async () => {
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.headers.location).toContain('nid.naver.com');
    });

    it('state 파라미터 포함', async () => {
      const res = await request(app).get('/oauth/auth/naver');
      const location = res.headers.location as string;
      expect(location).toContain('state=');
    });

    it('필수 OAuth 파라미터 포함 (client_id, redirect_uri, response_type, state)', async () => {
      const res = await request(app).get('/oauth/auth/naver');
      const location = res.headers.location as string;

      expect(location).toContain('client_id=test-naver-client-id');
      expect(location).toContain('redirect_uri=');
      expect(location).toContain('response_type=code');
      expect(location).toContain('state=');
    });

    it('Naver 설정이 없으면 400 에러', async () => {
      configRepo.clear();
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.status).toBe(400);
    });

    it('비활성화된 Naver 설정이면 400 에러', async () => {
      configRepo.clear();
      await configRepo.upsert({
        provider: 'naver',
        clientId: 'test-id',
        clientSecret: 'test-secret',
        redirectUri: 'http://localhost:3000/callback',
        isActive: false,
      });
      const res = await request(app).get('/oauth/auth/naver');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /oauth/callback (Naver)', () => {
    it('유효한 code와 state로 콜백 처리 -> / 리다이렉트', async () => {
      // Naver 토큰 응답 모킹
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'mock-naver-access-token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Naver 사용자 정보 응답 모킹
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          resultcode: '00',
          message: 'success',
          response: {
            id: 'naver-user-123',
            email: 'test@naver.com',
            name: '테스트사용자',
          },
        },
      });

      // 세션 쿠키를 유지하기 위해 agent 사용
      const agent = request.agent(app);

      // 1단계: auth URL 요청 -> 세션에 state, codeVerifier 저장
      const authRes = await agent.get('/oauth/auth/naver');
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
      await agent.get('/oauth/auth/naver');

      // 잘못된 state로 콜백 요청
      const callbackRes = await agent
        .get('/oauth/callback?code=mock-code&state=invalid-state');

      expect(callbackRes.status).toBe(400);
    });

    it('code 없이 콜백 요청 시 400 에러', async () => {
      const agent = request.agent(app);
      await agent.get('/oauth/auth/naver');

      const callbackRes = await agent.get('/oauth/callback?state=some-state');
      expect(callbackRes.status).toBe(400);
    });

    it('Naver 토큰 교환 시 올바른 파라미터 전달', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'mock-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          resultcode: '00',
          message: 'success',
          response: { id: '123', email: 'test@naver.com', name: '테스트' },
        },
      });

      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/naver');
      const locationUrl = new URL(authRes.headers.location);
      const state = locationUrl.searchParams.get('state');

      await agent.get(`/oauth/callback?code=test-code&state=${state}`);

      // axios.post 호출 검증 (URLSearchParams 형태)
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://nid.naver.com/oauth2.0/token',
        expect.any(URLSearchParams),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      // 전달된 파라미터 확인
      const postCallArgs = mockedAxios.post.mock.calls[0][1] as URLSearchParams;
      expect(postCallArgs.get('code')).toBe('test-code');
      expect(postCallArgs.get('client_id')).toBe('test-naver-client-id');
      expect(postCallArgs.get('client_secret')).toBe('test-naver-client-secret');
      expect(postCallArgs.get('grant_type')).toBe('authorization_code');
      expect(postCallArgs.get('state')).toBe(state);
    });

    it('Naver 사용자 정보 조회 시 Bearer 토큰 사용', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'my-naver-access-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          resultcode: '00',
          message: 'success',
          response: { id: '123', email: 'test@naver.com', name: '테스트' },
        },
      });

      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/naver');
      const locationUrl = new URL(authRes.headers.location);
      const state = locationUrl.searchParams.get('state');

      await agent.get(`/oauth/callback?code=test-code&state=${state}`);

      // axios.get 호출 검증 (Bearer 토큰)
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://openapi.naver.com/v1/nid/me',
        { headers: { Authorization: 'Bearer my-naver-access-token' } }
      );
    });
  });
});
