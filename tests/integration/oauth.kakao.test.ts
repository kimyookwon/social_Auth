// @TASK P1-T6 - Kakao OAuth 플로우 통합 테스트
// @TEST tests/integration/oauth.kakao.test.ts

import express from 'express';
import session from 'express-session';
import request from 'supertest';
import axios from 'axios';
import { KakaoOAuthService } from '../../src/services/kakao.oauth.service';
import { ConfigData, IConfigRepository } from '../../src/types/config.types';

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

  async upsert(data: {
    provider: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    isActive?: boolean;
  }): Promise<ConfigData> {
    const now = new Date().toISOString();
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
}

// Mock UserRepository
class MockUserRepository {
  async findOrCreate(data: {
    provider: string;
    providerId: string;
    email?: string;
    name?: string;
  }) {
    return {
      id: 1,
      provider: data.provider,
      providerId: data.providerId,
      email: data.email ?? null,
      name: data.name ?? null,
      createdAt: new Date().toISOString(),
    };
  }
}

// 테스트용 Express 앱 생성 (세션 + Kakao OAuth 라우트 포함)
function createTestApp(kakaoService: KakaoOAuthService) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(session({
    secret: 'test-secret-key-that-is-long-enough-32chars',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  }));

  // Kakao 인증 URL 리다이렉트
  app.get('/oauth/auth/kakao', async (req, res) => {
    try {
      const authUrl = await kakaoService.getKakaoAuthUrl(req);
      res.redirect(authUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : '알 수 없는 에러';
      res.status(400).json({ error: message });
    }
  });

  // Kakao 콜백 처리
  app.get('/oauth/callback', async (req, res) => {
    try {
      const { code, state, provider } = req.query;
      if (provider !== 'kakao') {
        res.status(400).json({ error: '지원하지 않는 provider' });
        return;
      }
      if (!code || !state) {
        res.status(400).json({ error: '필수 파라미터 누락' });
        return;
      }
      const user = await kakaoService.handleKakaoCallback(
        code as string,
        state as string,
        req
      );
      req.session.userId = user.id;
      req.session.provider = 'kakao';
      res.redirect('/');
    } catch (err) {
      const message = err instanceof Error ? err.message : '알 수 없는 에러';
      res.status(400).json({ error: message });
    }
  });

  return app;
}

describe('Kakao OAuth 플로우', () => {
  let mockRepo: MockConfigRepository;
  let mockUserRepo: MockUserRepository;
  let kakaoService: KakaoOAuthService;
  let app: express.Express;

  const kakaoConfig = {
    provider: 'kakao',
    clientId: 'test-kakao-client-id',
    clientSecret: 'test-kakao-client-secret',
    redirectUri: 'http://localhost:3000/oauth/callback',
    isActive: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRepo = new MockConfigRepository();
    mockUserRepo = new MockUserRepository();

    // Kakao 설정 삽입
    await mockRepo.upsert(kakaoConfig);

    const { ConfigService } = await import('../../src/services/config.service');
    const configService = new ConfigService(mockRepo);
    kakaoService = new KakaoOAuthService(configService, mockUserRepo as unknown as import('../../src/repositories/user.repository').UserRepository);
    app = createTestApp(kakaoService);
  });

  describe('GET /oauth/auth/kakao', () => {
    it('302 리다이렉트 응답을 반환해야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.status).toBe(302);
    });

    it('Location 헤더에 kauth.kakao.com이 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('kauth.kakao.com');
    });

    it('code_challenge_method=S256이 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('code_challenge_method=S256');
    });

    it('client_id가 URL에 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('client_id=test-kakao-client-id');
    });

    it('redirect_uri가 URL에 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      const location = res.headers.location as string;
      expect(location).toContain('redirect_uri=');
    });

    it('state 파라미터가 URL에 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('state=');
    });

    it('code_challenge 파라미터가 URL에 포함되어야 함', async () => {
      const res = await request(app).get('/oauth/auth/kakao');
      expect(res.headers.location).toContain('code_challenge=');
    });
  });

  describe('GET /oauth/callback?provider=kakao', () => {
    it('Kakao API 모킹으로 콜백 처리 후 / 로 리다이렉트', async () => {
      // 1단계: 인증 URL 생성 (세션에 state, codeVerifier 저장)
      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/kakao');
      const location = authRes.headers.location as string;

      // URL에서 state 추출
      const url = new URL(location);
      const state = url.searchParams.get('state')!;

      // Kakao 토큰 교환 모킹
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'mock-access-token',
          token_type: 'bearer',
          refresh_token: 'mock-refresh-token',
          expires_in: 21599,
        },
      });

      // Kakao 사용자 정보 조회 모킹
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          id: 12345678,
          kakao_account: {
            email: 'test@kakao.com',
            profile: {
              nickname: '테스트유저',
            },
          },
        },
      });

      // 2단계: 콜백 요청
      const callbackRes = await agent
        .get('/oauth/callback')
        .query({ code: 'mock-auth-code', state, provider: 'kakao' });

      expect(callbackRes.status).toBe(302);
      expect(callbackRes.headers.location).toBe('/');
    });

    it('Kakao 토큰 교환 시 올바른 파라미터가 전달되어야 함', async () => {
      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/kakao');
      const location = authRes.headers.location as string;
      const url = new URL(location);
      const state = url.searchParams.get('state')!;

      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'mock-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          id: 99999,
          kakao_account: { email: 'user@kakao.com', profile: { nickname: '유저' } },
        },
      });

      await agent
        .get('/oauth/callback')
        .query({ code: 'test-code', state, provider: 'kakao' });

      // axios.post 호출 확인
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://kauth.kakao.com/oauth/token',
        expect.any(URLSearchParams),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      // 전달된 파라미터 확인
      const postCallArgs = mockedAxios.post.mock.calls[0];
      const params = postCallArgs[1] as URLSearchParams;
      expect(params.get('grant_type')).toBe('authorization_code');
      expect(params.get('client_id')).toBe('test-kakao-client-id');
      expect(params.get('code')).toBe('test-code');
    });

    it('Kakao 사용자 정보 조회 시 Bearer 토큰이 전달되어야 함', async () => {
      const agent = request.agent(app);
      const authRes = await agent.get('/oauth/auth/kakao');
      const location = authRes.headers.location as string;
      const url = new URL(location);
      const state = url.searchParams.get('state')!;

      mockedAxios.post.mockResolvedValueOnce({
        data: { access_token: 'my-bearer-token' },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          id: 11111,
          kakao_account: { email: 'a@b.com', profile: { nickname: 'A' } },
        },
      });

      await agent
        .get('/oauth/callback')
        .query({ code: 'code', state, provider: 'kakao' });

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://kapi.kakao.com/v2/user/me',
        { headers: { Authorization: 'Bearer my-bearer-token' } }
      );
    });
  });

  describe('에러 케이스', () => {
    it('state 불일치 시 400 에러', async () => {
      const agent = request.agent(app);

      // 인증 URL 생성 (세션에 state 저장)
      await agent.get('/oauth/auth/kakao');

      // 잘못된 state로 콜백 요청
      const res = await agent
        .get('/oauth/callback')
        .query({ code: 'mock-code', state: 'wrong-state', provider: 'kakao' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Invalid state');
    });

    it('설정이 비활성화된 경우 400 에러', async () => {
      // 비활성화된 설정으로 새 서비스 생성
      const inactiveRepo = new MockConfigRepository();
      await inactiveRepo.upsert({
        provider: 'kakao',
        clientId: 'id',
        clientSecret: 'secret',
        redirectUri: 'http://localhost:3000/cb',
        isActive: false,
      });

      const { ConfigService } = await import('../../src/services/config.service');
      const inactiveConfigService = new ConfigService(inactiveRepo);
      const inactiveService = new KakaoOAuthService(
        inactiveConfigService,
        mockUserRepo as unknown as import('../../src/repositories/user.repository').UserRepository,
      );
      const inactiveApp = createTestApp(inactiveService);

      const res = await request(inactiveApp).get('/oauth/auth/kakao');
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('비활성화');
    });

    it('콜백 처리 시 설정이 없으면 에러', async () => {
      // 인증 URL 생성 후 설정을 비우는 빈 repo로 교체
      const emptyRepo = new MockConfigRepository();
      // kakao 설정 없이 서비스 생성
      const { ConfigService } = await import('../../src/services/config.service');
      const emptyConfigService = new ConfigService(emptyRepo);
      const serviceNoConfig = new KakaoOAuthService(
        emptyConfigService,
        mockUserRepo as unknown as import('../../src/repositories/user.repository').UserRepository,
      );

      // 세션에 올바른 state를 수동으로 주입하기 위해 직접 서비스 호출
      const req = {
        session: { state: 'test-state', codeVerifier: 'test-verifier' },
      } as unknown as import('express').Request;

      await expect(
        serviceNoConfig.handleKakaoCallback('code', 'test-state', req)
      ).rejects.toThrow('Kakao OAuth 설정 없음');
    });

    it('필수 파라미터(code) 누락 시 400 에러', async () => {
      const res = await request(app)
        .get('/oauth/callback')
        .query({ state: 'some-state', provider: 'kakao' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('필수 파라미터 누락');
    });
  });
});
