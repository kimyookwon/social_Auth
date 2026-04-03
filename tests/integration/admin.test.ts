// @TASK P1-T2 - 관리자 설정 API 통합 테스트
// @TEST tests/integration/admin.test.ts

import express from 'express';
import request from 'supertest';
import { ConfigData, ConfigInput, IConfigRepository } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { createAdminRouter } from '../../src/routes/admin';

// 테스트용 관리자 API 키
const TEST_ADMIN_KEY = 'test-admin-api-key-1234567890';

// Mock Repository (의존성 역전 - P1-T1 Repository 미완성 상태에서도 테스트 가능)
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
      // UPDATE
      existing.clientId = data.clientId;
      existing.clientSecret = data.clientSecret;
      existing.redirectUri = data.redirectUri;
      existing.isActive = data.isActive ?? true;
      existing.updatedAt = now;
      return { ...existing };
    }
    // INSERT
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

  // 테스트 헬퍼: 스토어 초기화
  clear(): void {
    this.store = [];
    this.nextId = 1;
  }
}

// 테스트용 Express 앱 생성
function createTestApp(repository: IConfigRepository) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/admin', createAdminRouter(repository, TEST_ADMIN_KEY));
  return app;
}

describe('관리자 설정 API (GET/POST /admin/config)', () => {
  let mockRepo: MockConfigRepository;
  let app: express.Express;

  beforeEach(() => {
    mockRepo = new MockConfigRepository();
    app = createTestApp(mockRepo);
  });

  describe('인증', () => {
    it('API 키 없으면 401 반환', async () => {
      const res = await request(app).get('/admin/config');
      expect(res.status).toBe(401);
    });

    it('잘못된 API 키 → 401 반환', async () => {
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', 'wrong-key');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /admin/config', () => {
    it('설정이 없으면 빈 배열 반환', async () => {
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('저장된 설정 목록을 반환', async () => {
      await mockRepo.upsert({
        provider: 'google',
        clientId: 'google-id-long',
        clientSecret: 'google-secret-12345',
        redirectUri: 'http://localhost:3000/auth/google/callback',
      });

      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].provider).toBe('google');
    });

    it('clientSecret이 마스킹 처리되어야 함', async () => {
      await mockRepo.upsert({
        provider: 'google',
        clientId: 'google-id-long',
        clientSecret: 'super-secret-key-12345',
        redirectUri: 'http://localhost:3000/auth/google/callback',
      });

      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.status).toBe(200);

      const config = res.body[0];
      expect(config.clientSecret).not.toBe('super-secret-key-12345');
      expect(config.clientSecret).toBe('supe****');
      expect(config.clientSecretMasked).toBe('supe****');
    });
  });

  describe('POST /admin/config', () => {
    const googleConfig: ConfigInput = {
      provider: 'google',
      clientId: 'my-google-client-id',
      clientSecret: 'my-google-client-secret',
      redirectUri: 'http://localhost:3000/auth/google/callback',
      isActive: true,
    };

    it('Google 설정 저장 성공 — clientSecret 마스킹 후 반환', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(googleConfig);

      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('google');
      expect(res.body.clientId).toBe('my-google-client-id');
      // POST 응답에서도 clientSecret 마스킹 처리됨
      expect(res.body.clientSecret).toBe('my-g****');
      expect(res.body.clientSecretMasked).toBeDefined();
    });

    it('중복 Google 설정 → UPDATE 결과 반환', async () => {
      await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(googleConfig);

      const updated: ConfigInput = {
        ...googleConfig,
        clientId: 'updated-google-id',
      };
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(updated);

      expect(res.status).toBe(200);
      expect(res.body.clientId).toBe('updated-google-id');
      expect(res.body.provider).toBe('google');
    });

    it('유효하지 않은 provider → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...googleConfig, provider: 'invalid' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('clientId 누락 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ provider: 'google', clientSecret: 'secret12345', redirectUri: 'http://localhost:3000/cb' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('clientId가 10자 미만 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...googleConfig, clientId: 'short' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('clientSecret이 10자 미만 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...googleConfig, clientSecret: 'short' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('잘못된 redirectUri 형식 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...googleConfig, redirectUri: 'not-a-url' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });
  });
});

describe('관리자 설정 API — 에러 경로', () => {
  // Repository가 예외를 던지는 경우 next(err) 호출 검증
  class ThrowingConfigRepository implements IConfigRepository {
    async findByProvider(_provider: string): Promise<ConfigData | null> {
      throw new Error('DB 연결 오류');
    }
    async findAll(): Promise<ConfigData[]> {
      throw new Error('DB 연결 오류');
    }
    async upsert(_data: ConfigInput): Promise<ConfigData> {
      throw new Error('DB 연결 오류');
    }
  }

  function createErrorApp() {
    const app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use('/admin', createAdminRouter(new ThrowingConfigRepository(), TEST_ADMIN_KEY));
    app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(500).json({ error: err.message });
    });
    return app;
  }

  it('GET /admin/config — DB 오류 시 next(err) 호출', async () => {
    const res = await request(createErrorApp())
      .get('/admin/config')
      .set('x-admin-api-key', TEST_ADMIN_KEY);
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('DB 연결 오류');
  });

  it('POST /admin/config — DB 오류 시 next(err) 호출', async () => {
    const res = await request(createErrorApp())
      .post('/admin/config')
      .set('x-admin-api-key', TEST_ADMIN_KEY)
      .send({
        provider: 'google',
        clientId: 'google-client-id-001',
        clientSecret: 'google-secret-001',
        redirectUri: 'http://localhost:3000/cb',
      });
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('DB 연결 오류');
  });
});

describe('GET /admin/config/page — 설정 페이지 렌더링', () => {
  let mockRepo: { findByProvider: jest.Mock; findAll: jest.Mock; upsert: jest.Mock };

  function createRenderApp() {
    const app = express();
    app.use(express.json());
    app.set('view engine', 'ejs');
    app.use((_req, res: express.Response, next: express.NextFunction) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (res as any).render = (_view: string, data?: Record<string, unknown>) => {
        res.status(200).json(data ?? {});
      };
      next();
    });
    app.use('/admin', createAdminRouter(mockRepo as unknown as IConfigRepository, TEST_ADMIN_KEY));
    app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(500).json({ error: err.message });
    });
    return app;
  }

  beforeEach(() => {
    mockRepo = {
      findByProvider: jest.fn(),
      findAll: jest.fn().mockResolvedValue([
        {
          id: 1,
          provider: 'google',
          clientId: 'gid',
          clientSecret: 'gsecret12345',
          redirectUri: 'http://localhost:3000/cb',
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]),
      upsert: jest.fn(),
    };
  });

  it('설정 목록과 함께 렌더링 (configs 포함)', async () => {
    const res = await request(createRenderApp())
      .get('/admin/config/page')
      .set('x-admin-api-key', TEST_ADMIN_KEY);
    expect(res.status).toBe(200);
    expect(res.body.configs).toHaveLength(1);
    expect(res.body.configs[0].provider).toBe('google');
    expect(res.body.configs[0].clientSecret).toBe('gsec****');
  });

  it('DB 오류 시 next(err) 호출', async () => {
    mockRepo.findAll.mockRejectedValueOnce(new Error('렌더링 DB 오류'));
    const res = await request(createRenderApp())
      .get('/admin/config/page')
      .set('x-admin-api-key', TEST_ADMIN_KEY);
    expect(res.status).toBe(500);
    expect(res.body.error).toContain('렌더링 DB 오류');
  });
});

describe('ConfigService 캐시 동작', () => {
  let mockRepo: MockConfigRepository;
  let service: ConfigService;

  beforeEach(() => {
    mockRepo = new MockConfigRepository();
    service = new ConfigService(mockRepo);
  });

  it('getConfig 첫 호출 → DB 조회 후 캐시 저장', async () => {
    await mockRepo.upsert({
      provider: 'google',
      clientId: 'id',
      clientSecret: 'secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    const spy = jest.spyOn(mockRepo, 'findByProvider');

    const result1 = await service.getConfig('google');
    expect(result1).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);

    const result2 = await service.getConfig('google');
    expect(result2).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('updateConfig 후 캐시 무효화', async () => {
    await mockRepo.upsert({
      provider: 'google',
      clientId: 'old-id',
      clientSecret: 'secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    const spy = jest.spyOn(mockRepo, 'findByProvider');

    await service.getConfig('google');
    expect(spy).toHaveBeenCalledTimes(1);

    await service.updateConfig({
      provider: 'google',
      clientId: 'new-id',
      clientSecret: 'new-secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    await service.getConfig('google');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('clearCache로 전체 캐시 초기화', async () => {
    await mockRepo.upsert({
      provider: 'google',
      clientId: 'id',
      clientSecret: 'secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    const spy = jest.spyOn(mockRepo, 'findByProvider');

    await service.getConfig('google');
    expect(spy).toHaveBeenCalledTimes(1);

    service.clearCache();

    await service.getConfig('google');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('캐시 TTL 만료 시 DB 재조회', async () => {
    await mockRepo.upsert({
      provider: 'kakao',
      clientId: 'kakao-id',
      clientSecret: 'kakao-secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    const spy = jest.spyOn(mockRepo, 'findByProvider');

    await service.getConfig('kakao');
    expect(spy).toHaveBeenCalledTimes(1);

    const originalNow = Date.now;
    Date.now = () => originalNow() + 6 * 60 * 1000;

    try {
      await service.getConfig('kakao');
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      Date.now = originalNow;
    }
  });

  it('존재하지 않는 provider → null 반환', async () => {
    const result = await service.getConfig('nonexistent');
    expect(result).toBeNull();
  });
});
