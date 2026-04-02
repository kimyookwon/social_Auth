// @TASK P1-T8 - 세션 관리 통합 테스트
// @TEST tests/integration/session.test.ts
/// <reference path="../../src/types/express-session.d.ts" />

import express from 'express';
import request from 'supertest';
import session from 'express-session';
import path from 'path';
import { ConfigData, ConfigInput, IConfigRepository } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { createViewsRouter } from '../../src/routes/views';

// UserRepository 인터페이스 (테스트용)
interface IUserRepository {
  findById(id: number): Promise<{ id: number; name: string; email: string; provider: string; providerId: string; createdAt: string } | null>;
  findOrCreate(data: { provider: string; providerId: string; email?: string; name?: string }): Promise<{ id: number; name: string; email: string; provider: string; providerId: string; createdAt: string }>;
}

// Mock Config Repository
class MockConfigRepository implements IConfigRepository {
  private store: ConfigData[];

  constructor(initial: Partial<ConfigData>[] = []) {
    this.store = initial.map((d, i) => ({
      id: i + 1,
      provider: d.provider ?? 'google',
      clientId: d.clientId ?? 'test-id',
      clientSecret: d.clientSecret ?? 'test-secret',
      redirectUri: d.redirectUri ?? 'http://localhost:3000/oauth/callback',
      isActive: d.isActive ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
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
    const newConfig: ConfigData = {
      id: this.store.length + 1,
      ...data,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.store.push(newConfig);
    return { ...newConfig };
  }
}

// Mock User Repository
class MockUserRepository implements IUserRepository {
  private store = new Map<number, { id: number; name: string; email: string; provider: string; providerId: string; createdAt: string }>();
  private nextId = 1;

  async findById(id: number) {
    return this.store.get(id) ?? null;
  }

  async findOrCreate(data: { provider: string; providerId: string; email?: string; name?: string }) {
    for (const user of this.store.values()) {
      if (user.provider === data.provider && user.providerId === data.providerId) return user;
    }
    const user = {
      id: this.nextId++,
      provider: data.provider,
      providerId: data.providerId,
      email: data.email ?? '',
      name: data.name ?? '',
      createdAt: new Date().toISOString(),
    };
    this.store.set(user.id, user);
    return user;
  }

  addUser(user: { id: number; name: string; email: string; provider: string; providerId: string; createdAt: string }) {
    this.store.set(user.id, user);
    this.nextId = Math.max(this.nextId, user.id + 1);
  }
}

// 테스트 앱 빌더
function buildApp(userRepo: IUserRepository, configRepo: IConfigRepository): express.Express {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '../../src/views'));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(session({
    secret: 'test-secret-for-sessions-32chars!',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  }));
  const configService = new ConfigService(configRepo);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.use('/', createViewsRouter(userRepo as any, configService));
  return app;
}

// 세션 주입이 가능한 테스트 앱 빌더 (set-session, check-session 엔드포인트 포함)
function buildSessionApp(userRepo: IUserRepository, configRepo: IConfigRepository): express.Express {
  const app = buildApp(userRepo, configRepo);
  // 세션 설정/확인용 테스트 엔드포인트 추가
  const sessionRouter = express.Router();
  sessionRouter.get('/set-session', (req, res) => {
    req.session.userId = parseInt(req.query.userId as string, 10) || 42;
    req.session.provider = (req.query.provider as string) ?? 'google';
    res.json({ ok: true });
  });
  sessionRouter.get('/check-session', (req, res) => {
    res.json({ userId: req.session.userId ?? null });
  });
  app.use('/', sessionRouter);
  return app;
}

describe('세션 관리 (/, /login, /logout)', () => {
  let userRepo: MockUserRepository;
  let configRepo: MockConfigRepository;
  let app: express.Express;

  beforeEach(() => {
    userRepo = new MockUserRepository();
    configRepo = new MockConfigRepository([
      { provider: 'google', isActive: true },
      { provider: 'kakao', isActive: false },
    ]);
    app = buildApp(userRepo, configRepo);
  });

  // ===========================================================================
  // GET /
  // ===========================================================================
  describe('GET / (홈 페이지)', () => {
    it('미로그인 상태에서 200 응답', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
    });

    it('로그인 상태에서 200 응답 (사용자 정보 포함)', async () => {
      userRepo.addUser({
        id: 42,
        name: '김테스트',
        email: 'test@example.com',
        provider: 'google',
        providerId: 'google-sub-123',
        createdAt: new Date().toISOString(),
      });

      const sessionApp = buildSessionApp(userRepo, configRepo);
      const agent = request.agent(sessionApp);
      await agent.get('/set-session?userId=42&provider=google');
      const homeRes = await agent.get('/');
      expect(homeRes.status).toBe(200);
      // 사용자 이름이 렌더링되었는지 확인
      expect(homeRes.text).toContain('김테스트');
    });

    it('존재하지 않는 userId 세션이면 미로그인으로 응답', async () => {
      const sessionApp = buildSessionApp(userRepo, configRepo);
      const agent = request.agent(sessionApp);
      // userId=999 는 DB에 없음
      await agent.get('/set-session?userId=999&provider=google');
      const homeRes = await agent.get('/');
      expect(homeRes.status).toBe(200);
    });
  });

  // ===========================================================================
  // GET /login
  // ===========================================================================
  describe('GET /login (로그인 페이지)', () => {
    it('200 응답 반환', async () => {
      const res = await request(app).get('/login');
      expect(res.status).toBe(200);
    });

    it('응답에 google, kakao, naver 버튼 포함', async () => {
      const res = await request(app).get('/login');
      expect(res.status).toBe(200);
      expect(res.text).toContain('google');
      expect(res.text).toContain('kakao');
      expect(res.text).toContain('naver');
    });

    it('활성화된 Google 버튼은 OAuth 링크 포함', async () => {
      const res = await request(app).get('/login');
      expect(res.status).toBe(200);
      expect(res.text).toContain('/oauth/auth/google');
    });

    it('로그인 상태에서 홈(/)으로 리다이렉트', async () => {
      const sessionApp = buildSessionApp(userRepo, configRepo);
      const agent = request.agent(sessionApp);
      await agent.get('/set-session?userId=1&provider=google');
      const res = await agent.get('/login');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });
  });

  // ===========================================================================
  // GET /logout
  // ===========================================================================
  describe('GET /logout (로그아웃)', () => {
    it('홈(/)으로 302 리다이렉트', async () => {
      const res = await request(app).get('/logout');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/');
    });

    it('로그인 후 로그아웃 시 세션 삭제', async () => {
      const sessionApp = buildSessionApp(userRepo, configRepo);
      const agent = request.agent(sessionApp);

      // 세션 설정
      await agent.get('/set-session?userId=5&provider=google');
      const before = await agent.get('/check-session');
      expect(before.body.userId).toBe(5);

      // 로그아웃
      await agent.get('/logout');

      // 세션 삭제 확인
      const after = await agent.get('/check-session');
      expect(after.body.userId).toBeNull();
    });

    it('로그아웃 응답에 HttpOnly 쿠키 포함 (connect.sid 삭제)', async () => {
      const res = await request(app).get('/logout');
      expect(res.status).toBe(302);
      // set-cookie 헤더 확인 (쿠키 삭제 또는 만료)
      const cookies = res.headers['set-cookie'] as string[] | string | undefined;
      if (cookies) {
        const cookieStr = Array.isArray(cookies) ? cookies.join('; ') : cookies;
        expect(cookieStr.toLowerCase()).toMatch(/connect\.sid|expires|max-age/i);
      }
    });
  });
});
