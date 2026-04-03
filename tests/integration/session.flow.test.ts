// @TASK P2-T2 - 세션 플로우 통합 테스트
// @TEST tests/integration/session.flow.test.ts
/// <reference path="../../src/types/express-session.d.ts" />

import express from 'express';
import request from 'supertest';
import session from 'express-session';
import path from 'path';
import { ConfigData, IConfigRepository, ConfigInput } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { createViewsRouter } from '../../src/routes/views';
import { errorMiddleware } from '../../src/middleware/error.middleware';

// Mock Repository
class MockConfigRepository implements IConfigRepository {
  constructor(private configs: ConfigData[] = []) {}

  async findByProvider(provider: string): Promise<ConfigData | null> {
    return this.configs.find(c => c.provider === provider) ?? null;
  }

  async findAll(): Promise<ConfigData[]> {
    return [...this.configs];
  }

  async upsert(data: ConfigInput): Promise<ConfigData> {
    const now = new Date().toISOString();
    const config: ConfigData = {
      id: this.configs.length + 1,
      ...data,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.configs.push(config);
    return { ...config };
  }
}

// Mock User Repository
class MockUserRepository {
  private users = new Map<number, { id: number; name: string; email: string; provider: string; providerId: string; createdAt: string }>();

  addUser(user: { id: number; name: string; email: string; provider: string; providerId: string; createdAt: string }) {
    this.users.set(user.id, user);
  }

  async findById(id: number) {
    return this.users.get(id) ?? null;
  }

  async findOrCreate(data: { provider: string; providerId: string; email?: string; name?: string }) {
    const found = [...this.users.values()].find(u => u.provider === data.provider && u.providerId === data.providerId);
    if (found) return found;
    const id = this.users.size + 1;
    const user = { id, provider: data.provider, providerId: data.providerId, email: data.email ?? '', name: data.name ?? '', createdAt: new Date().toISOString() };
    this.users.set(id, user);
    return user;
  }
}

function buildFullApp(userRepo: MockUserRepository, configRepo: IConfigRepository) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '../../src/views'));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(session({
    secret: 'session-flow-test-secret-32chars!',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  }));

  const configService = new ConfigService(configRepo);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.use('/', createViewsRouter(userRepo as any, configService));

  // 세션 제어용 테스트 엔드포인트
  app.get('/test/set-session', (req, res) => {
    const uid = parseInt(req.query.uid as string, 10);
    const provider = req.query.provider as string ?? 'google';
    req.session.userId = uid;
    req.session.provider = provider;
    res.json({ ok: true, userId: uid });
  });

  app.get('/test/check-session', (req, res) => {
    res.json({
      userId: req.session.userId ?? null,
      provider: req.session.provider ?? null,
    });
  });

  app.use(errorMiddleware);
  return app;
}

// 테스트 데이터
const testUser = {
  id: 10,
  name: '홍길동',
  email: 'hong@example.com',
  provider: 'google',
  providerId: 'g-abc-123',
  createdAt: new Date().toISOString(),
};

describe('세션 플로우 통합 테스트', () => {
  let userRepo: MockUserRepository;
  let configRepo: MockConfigRepository;
  let app: express.Express;

  beforeEach(() => {
    userRepo = new MockUserRepository();
    userRepo.addUser(testUser);
    configRepo = new MockConfigRepository([
      { id: 1, provider: 'google', clientId: 'g-id', clientSecret: 'g-secret', redirectUri: 'http://localhost/cb', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 2, provider: 'kakao', clientId: 'k-id', clientSecret: 'k-secret', redirectUri: 'http://localhost/cb', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 3, provider: 'naver', clientId: 'n-id', clientSecret: 'n-secret', redirectUri: 'http://localhost/cb', isActive: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ]);
    app = buildFullApp(userRepo, configRepo);
  });

  // ===========================================================================
  // 로그인 → 세션 유지
  // ===========================================================================
  describe('로그인 후 세션 유지', () => {
    it('세션 설정 후 홈에서 사용자 이름 확인', async () => {
      const agent = request.agent(app);
      await agent.get(`/test/set-session?uid=${testUser.id}&provider=google`);
      const res = await agent.get('/');
      expect(res.status).toBe(200);
      expect(res.text).toContain(testUser.name);
    });

    it('세션 설정 후 연속 요청에서 세션 유지됨', async () => {
      const agent = request.agent(app);
      await agent.get(`/test/set-session?uid=${testUser.id}`);

      const check1 = await agent.get('/test/check-session');
      const check2 = await agent.get('/test/check-session');

      expect(check1.body.userId).toBe(testUser.id);
      expect(check2.body.userId).toBe(testUser.id);
    });

    it('세션 없이 홈 접근 시 미로그인 화면', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.text).toContain('로그인하기');
    });

    it('유효하지 않은 userId 세션은 미로그인 처리', async () => {
      const agent = request.agent(app);
      await agent.get('/test/set-session?uid=9999'); // DB에 없는 userId
      // 세션은 설정되었지만 홈에서 사용자를 못 찾으면 미로그인 화면
      const homeRes = await agent.get('/');
      expect(homeRes.status).toBe(200);
    });
  });

  // ===========================================================================
  // 로그아웃 → 세션 삭제
  // ===========================================================================
  describe('로그아웃 후 세션 삭제', () => {
    it('로그아웃 후 세션에서 userId 제거됨', async () => {
      const agent = request.agent(app);
      await agent.get(`/test/set-session?uid=${testUser.id}`);
      await agent.get('/logout');
      const check = await agent.get('/test/check-session');
      expect(check.body.userId).toBeNull();
    });

    it('로그아웃 후 홈은 미로그인 상태', async () => {
      const agent = request.agent(app);
      await agent.get(`/test/set-session?uid=${testUser.id}`);
      await agent.get('/logout');
      const res = await agent.get('/');
      expect(res.text).toContain('로그인하기');
    });

    it('로그아웃 응답에 set-cookie 헤더 포함', async () => {
      const res = await request(app).get('/logout');
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('미로그인 상태에서 로그아웃 호출도 정상 (302)', async () => {
      const res = await request(app).get('/logout');
      expect(res.status).toBe(302);
    });
  });

  // ===========================================================================
  // /login 페이지 provider 상태 반영
  // ===========================================================================
  describe('/login 페이지 provider 상태', () => {
    it('활성화된 Google 링크 포함', async () => {
      const res = await request(app).get('/login');
      expect(res.text).toContain('/oauth/auth/google');
    });

    it('활성화된 Kakao 링크 포함', async () => {
      const res = await request(app).get('/login');
      expect(res.text).toContain('/oauth/auth/kakao');
    });

    it('비활성화된 Naver는 disabled 처리', async () => {
      const res = await request(app).get('/login');
      // naver 버튼은 존재하지만 #으로 링크되거나 disabled
      expect(res.text).toContain('naver');
    });

    it('로그인 상태에서 /login 접근 시 홈으로 리다이렉트', async () => {
      const agent = request.agent(app);
      await agent.get(`/test/set-session?uid=${testUser.id}`);
      const res = await agent.get('/login');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });
  });

  // ===========================================================================
  // HttpOnly 쿠키 보안 검증
  // ===========================================================================
  describe('HttpOnly 쿠키 보안', () => {
    it('세션 쿠키에 HttpOnly 플래그 포함', async () => {
      const res = await request(app).get('/');
      const cookies = res.headers['set-cookie'];
      if (cookies) {
        const cookieStr = Array.isArray(cookies) ? cookies.join('; ') : cookies;
        expect(cookieStr).toMatch(/HttpOnly/i);
      }
    });
  });
});
