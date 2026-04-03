// @TASK P2-T2 - 관리자 설정 + 캐시 통합 테스트
// @TEST tests/integration/admin.config.test.ts

import express from 'express';
import request from 'supertest';
import { ConfigData, IConfigRepository, ConfigInput } from '../../src/types/config.types';
import { createAdminRouter } from '../../src/routes/admin';
import { errorMiddleware } from '../../src/middleware/error.middleware';

const TEST_ADMIN_KEY = 'test-admin-api-key-1234567890';

// Mock Repository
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
    const now = new Date().toISOString();
    const existing = this.store.find(c => c.provider === data.provider);
    if (existing) {
      Object.assign(existing, { ...data, isActive: data.isActive ?? true, updatedAt: now });
      return { ...existing };
    }
    const config: ConfigData = {
      id: this.nextId++,
      ...data,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.store.push(config);
    return { ...config };
  }

  clear(): void {
    this.store = [];
    this.nextId = 1;
  }
}

function createTestApp(repo: MockConfigRepository) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/admin', createAdminRouter(repo, TEST_ADMIN_KEY));
  app.use(errorMiddleware);
  return app;
}

describe('관리자 설정 API 통합 테스트', () => {
  let repo: MockConfigRepository;
  let app: express.Express;

  beforeEach(() => {
    repo = new MockConfigRepository();
    app = createTestApp(repo);
  });

  // ===========================================================================
  // GET /admin/config
  // ===========================================================================
  describe('GET /admin/config', () => {
    it('설정 없으면 빈 배열', async () => {
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('Google 설정 저장 후 목록에 포함', async () => {
      await repo.upsert({ provider: 'google', clientId: 'g-id', clientSecret: 'g-secret', redirectUri: 'http://localhost/cb' });
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].provider).toBe('google');
    });

    it('3개 provider 모두 저장 시 목록에 3개 포함', async () => {
      for (const provider of ['google', 'kakao', 'naver']) {
        await repo.upsert({ provider, clientId: `${provider}-id`, clientSecret: `${provider}-secret`, redirectUri: 'http://localhost/cb' });
      }
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.body).toHaveLength(3);
    });

    it('clientSecret 마스킹 처리됨', async () => {
      await repo.upsert({ provider: 'google', clientId: 'g-id', clientSecret: 'very-long-secret-value', redirectUri: 'http://localhost/cb' });
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      const config = res.body[0];
      expect(config.clientSecret).not.toBe('very-long-secret-value');
      expect(config.clientSecret).toContain('****');
    });

    it('isActive 필드 포함', async () => {
      await repo.upsert({ provider: 'google', clientId: 'g-id', clientSecret: 'g-sec', redirectUri: 'http://localhost/cb', isActive: true });
      const res = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(res.body[0]).toHaveProperty('isActive');
    });
  });

  // ===========================================================================
  // POST /admin/config - Upsert
  // ===========================================================================
  describe('POST /admin/config', () => {
    const validGooglePayload = {
      provider: 'google',
      clientId: 'google-client-id-001',
      clientSecret: 'google-client-secret-001',
      redirectUri: 'http://localhost:3000/oauth/callback',
    };

    it('유효한 Google 설정 저장 성공 (200)', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(validGooglePayload);
      expect(res.status).toBe(200);
    });

    it('유효한 Kakao 설정 저장 성공', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, provider: 'kakao' });
      expect(res.status).toBe(200);
    });

    it('유효한 Naver 설정 저장 성공', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, provider: 'naver' });
      expect(res.status).toBe(200);
    });

    it('중복 provider 저장 시 Upsert (UPDATE)', async () => {
      await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(validGooglePayload);
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, clientId: 'google-client-id-updated' });
      expect(res.status).toBe(200);

      const getRes = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);
      expect(getRes.body).toHaveLength(1);
    });

    it('지원하지 않는 provider → 400', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, provider: 'twitter' });
      expect(res.status).toBe(400);
    });

    it('clientId 누락 → 400', async () => {
      const { clientId: _, ...withoutClientId } = validGooglePayload;
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(withoutClientId);
      expect(res.status).toBe(400);
    });

    it('clientSecret 누락 → 400', async () => {
      const { clientSecret: _, ...withoutSecret } = validGooglePayload;
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send(withoutSecret);
      expect(res.status).toBe(400);
    });

    it('잘못된 redirectUri 형식 → 400', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, redirectUri: 'not-a-valid-url' });
      expect(res.status).toBe(400);
    });

    it('400 응답에 details 필드 포함', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ provider: 'google' });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('details');
    });

    it('isActive false로 설정 가능', async () => {
      const res = await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({ ...validGooglePayload, isActive: false });
      expect(res.status).toBe(200);
    });
  });

  // ===========================================================================
  // 캐시 무효화 검증
  // ===========================================================================
  describe('캐시 무효화 (POST 후 GET)', () => {
    it('POST 후 GET에서 최신 데이터 반환', async () => {
      await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({
          provider: 'google',
          clientId: 'original-id-001',
          clientSecret: 'original-secret-001',
          redirectUri: 'http://localhost/cb',
        });
      const first = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);

      await request(app)
        .post('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY)
        .send({
          provider: 'google',
          clientId: 'updated-id-0011',
          clientSecret: 'updated-secret-001',
          redirectUri: 'http://localhost/cb',
        });
      const second = await request(app)
        .get('/admin/config')
        .set('x-admin-api-key', TEST_ADMIN_KEY);

      expect(first.body[0].clientId).toBe('original-id-001');
      expect(second.body[0].clientId).toBe('updated-id-0011');
    });
  });
});
