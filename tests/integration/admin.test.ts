// @TASK P1-T2 - 관리자 설정 API 통합 테스트
// @TEST tests/integration/admin.test.ts

import express from 'express';
import request from 'supertest';
import { ConfigData, ConfigInput, IConfigRepository } from '../../src/types/config.types';
import { ConfigService } from '../../src/services/config.service';
import { createAdminRouter } from '../../src/routes/admin';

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
  app.use('/admin', createAdminRouter(repository));
  return app;
}

describe('관리자 설정 API (GET/POST /admin/config)', () => {
  let mockRepo: MockConfigRepository;
  let app: express.Express;

  beforeEach(() => {
    mockRepo = new MockConfigRepository();
    app = createTestApp(mockRepo);
  });

  describe('GET /admin/config', () => {
    it('설정이 없으면 빈 배열 반환', async () => {
      const res = await request(app).get('/admin/config');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('저장된 설정 목록을 반환', async () => {
      // 데이터 미리 삽입
      await mockRepo.upsert({
        provider: 'google',
        clientId: 'google-id',
        clientSecret: 'google-secret-12345',
        redirectUri: 'http://localhost:3000/auth/google/callback',
      });

      const res = await request(app).get('/admin/config');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].provider).toBe('google');
    });

    it('clientSecret이 마스킹 처리되어야 함', async () => {
      await mockRepo.upsert({
        provider: 'google',
        clientId: 'google-id',
        clientSecret: 'super-secret-key-12345',
        redirectUri: 'http://localhost:3000/auth/google/callback',
      });

      const res = await request(app).get('/admin/config');
      expect(res.status).toBe(200);

      const config = res.body[0];
      // 실제 secret이 응답에 포함되면 안 됨
      expect(config.clientSecret).not.toBe('super-secret-key-12345');
      // 마스킹 형식 확인 (앞 4자 + ****)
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

    it('Google 설정 저장 성공 (201과 같은 역할의 200)', async () => {
      const res = await request(app)
        .post('/admin/config')
        .send(googleConfig);

      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('google');
      expect(res.body.clientId).toBe('my-google-client-id');
      expect(res.body.clientSecret).toBe('my-google-client-secret');
    });

    it('중복 Google 설정 → UPDATE 결과 반환', async () => {
      // 첫 번째 저장
      await request(app)
        .post('/admin/config')
        .send(googleConfig);

      // 두 번째 저장 (UPDATE)
      const updated: ConfigInput = {
        ...googleConfig,
        clientId: 'updated-google-id',
      };
      const res = await request(app)
        .post('/admin/config')
        .send(updated);

      expect(res.status).toBe(200);
      expect(res.body.clientId).toBe('updated-google-id');
      expect(res.body.provider).toBe('google');
    });

    it('유효하지 않은 provider → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .send({ ...googleConfig, provider: 'invalid' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('clientId 누락 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .send({ provider: 'google', clientSecret: 'secret', redirectUri: 'http://localhost:3000/cb' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });

    it('잘못된 redirectUri 형식 → 400 에러', async () => {
      const res = await request(app)
        .post('/admin/config')
        .send({ ...googleConfig, redirectUri: 'not-a-url' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('ValidationError');
    });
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

    // 첫 호출 → DB 조회
    const result1 = await service.getConfig('google');
    expect(result1).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);

    // 두 번째 호출 → 캐시 히트 (DB 조회 안 함)
    const result2 = await service.getConfig('google');
    expect(result2).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(1); // 여전히 1번만 호출됨
  });

  it('updateConfig 후 캐시 무효화', async () => {
    await mockRepo.upsert({
      provider: 'google',
      clientId: 'old-id',
      clientSecret: 'secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    const spy = jest.spyOn(mockRepo, 'findByProvider');

    // 캐시에 저장
    await service.getConfig('google');
    expect(spy).toHaveBeenCalledTimes(1);

    // 업데이트 → 캐시 무효화
    await service.updateConfig({
      provider: 'google',
      clientId: 'new-id',
      clientSecret: 'new-secret',
      redirectUri: 'http://localhost:3000/cb',
    });

    // 다시 조회 → DB에서 새로 가져옴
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

    // 캐시 초기화 후 → DB 재조회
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

    // 캐시 저장
    await service.getConfig('kakao');
    expect(spy).toHaveBeenCalledTimes(1);

    // Date.now를 6분 후로 모킹 (TTL 5분 초과)
    const originalNow = Date.now;
    Date.now = () => originalNow() + 6 * 60 * 1000;

    try {
      // TTL 만료 → DB 재조회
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
