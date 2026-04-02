// @TASK P2-T3 - ConfigService 캐싱 단위 테스트
// @TEST tests/unit/services/config.service.test.ts

import { ConfigService } from '../../../src/services/config.service';
import { ConfigData, ConfigInput, IConfigRepository } from '../../../src/types/config.types';

// Mock Repository - 호출 횟수 추적용
class MockConfigRepository implements IConfigRepository {
  private store: ConfigData[] = [];
  public findByProviderCallCount = 0;

  constructor(initial: ConfigData[] = []) {
    this.store = [...initial];
  }

  async findByProvider(provider: string): Promise<ConfigData | null> {
    this.findByProviderCallCount++;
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

  // 테스트 헬퍼
  addConfig(config: ConfigData) {
    this.store.push(config);
  }

  resetCallCount() {
    this.findByProviderCallCount = 0;
  }
}

function makeConfig(provider: string, overrides: Partial<ConfigData> = {}): ConfigData {
  return {
    id: 1,
    provider,
    clientId: `${provider}-client-id`,
    clientSecret: `${provider}-client-secret`,
    redirectUri: `http://localhost:3000/oauth/callback`,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('ConfigService 캐싱', () => {
  let repo: MockConfigRepository;
  let service: ConfigService;

  beforeEach(() => {
    repo = new MockConfigRepository();
    service = new ConfigService(repo);
  });

  // ===========================================================================
  // getConfig - 캐시 히트/미스
  // ===========================================================================
  describe('getConfig()', () => {
    it('존재하지 않는 provider는 null 반환', async () => {
      const result = await service.getConfig('google');
      expect(result).toBeNull();
    });

    it('첫 번째 조회는 DB에서 읽음 (캐시 미스)', async () => {
      repo.addConfig(makeConfig('google'));
      await service.getConfig('google');
      expect(repo.findByProviderCallCount).toBe(1);
    });

    it('두 번째 조회는 캐시에서 반환 (DB 재조회 안 함)', async () => {
      repo.addConfig(makeConfig('google'));
      await service.getConfig('google');
      repo.resetCallCount();
      await service.getConfig('google');
      expect(repo.findByProviderCallCount).toBe(0);
    });

    it('동일 provider 3회 연속 조회 시 DB 1회만 호출', async () => {
      repo.addConfig(makeConfig('kakao'));
      await service.getConfig('kakao');
      await service.getConfig('kakao');
      await service.getConfig('kakao');
      expect(repo.findByProviderCallCount).toBe(1);
    });

    it('다른 provider는 각각 별도 캐시 항목으로 관리', async () => {
      repo.addConfig(makeConfig('google'));
      repo.addConfig(makeConfig('kakao'));
      await service.getConfig('google');
      await service.getConfig('kakao');
      expect(repo.findByProviderCallCount).toBe(2);
      // 두 번째 조회는 캐시 히트
      repo.resetCallCount();
      await service.getConfig('google');
      await service.getConfig('kakao');
      expect(repo.findByProviderCallCount).toBe(0);
    });

    it('캐시 히트 시 동일한 데이터 반환', async () => {
      const config = makeConfig('google', { clientId: 'unique-id-123' });
      repo.addConfig(config);
      const first = await service.getConfig('google');
      const second = await service.getConfig('google');
      expect(first).toEqual(second);
      expect(second?.clientId).toBe('unique-id-123');
    });
  });

  // ===========================================================================
  // TTL 만료 테스트 (Jest fake timers 사용)
  // ===========================================================================
  describe('캐시 TTL (5분)', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('TTL 이내 조회는 캐시 히트', async () => {
      repo.addConfig(makeConfig('google'));
      await service.getConfig('google');
      repo.resetCallCount();

      // 4분 59초 경과 (아직 만료 안 됨)
      jest.advanceTimersByTime(4 * 60 * 1000 + 59 * 1000);
      await service.getConfig('google');
      expect(repo.findByProviderCallCount).toBe(0);
    });

    it('TTL(5분) 이후 조회는 캐시 만료 → DB 재조회', async () => {
      repo.addConfig(makeConfig('google'));
      await service.getConfig('google');
      repo.resetCallCount();

      // 5분 1초 경과 (만료)
      jest.advanceTimersByTime(5 * 60 * 1000 + 1000);
      await service.getConfig('google');
      expect(repo.findByProviderCallCount).toBe(1);
    });
  });

  // ===========================================================================
  // updateConfig - 캐시 무효화
  // ===========================================================================
  describe('updateConfig()', () => {
    it('저장 후 해당 provider 캐시 무효화', async () => {
      repo.addConfig(makeConfig('google'));
      // 캐시에 올림
      await service.getConfig('google');
      repo.resetCallCount();

      // updateConfig 호출
      await service.updateConfig({
        provider: 'google',
        clientId: 'new-id',
        clientSecret: 'new-secret',
        redirectUri: 'http://localhost:3000/callback',
      });

      // 다음 getConfig는 DB 재조회해야 함
      await service.getConfig('google');
      expect(repo.findByProviderCallCount).toBe(1);
    });

    it('다른 provider 캐시는 그대로 유지', async () => {
      repo.addConfig(makeConfig('google'));
      repo.addConfig(makeConfig('kakao'));
      await service.getConfig('google');
      await service.getConfig('kakao');
      repo.resetCallCount();

      // google만 업데이트
      await service.updateConfig({
        provider: 'google',
        clientId: 'updated',
        clientSecret: 'sec',
        redirectUri: 'http://localhost/cb',
      });

      // kakao는 캐시 히트
      await service.getConfig('kakao');
      expect(repo.findByProviderCallCount).toBe(0);
    });

    it('업데이트된 설정이 저장됨', async () => {
      const result = await service.updateConfig({
        provider: 'naver',
        clientId: 'naver-new-id',
        clientSecret: 'naver-secret',
        redirectUri: 'http://localhost/naver',
      });
      expect(result.provider).toBe('naver');
      expect(result.clientId).toBe('naver-new-id');
    });
  });

  // ===========================================================================
  // clearCache()
  // ===========================================================================
  describe('clearCache()', () => {
    it('clearCache 호출 후 모든 캐시 항목 만료 → DB 재조회', async () => {
      repo.addConfig(makeConfig('google'));
      repo.addConfig(makeConfig('kakao'));
      await service.getConfig('google');
      await service.getConfig('kakao');
      repo.resetCallCount();

      service.clearCache();

      await service.getConfig('google');
      await service.getConfig('kakao');
      expect(repo.findByProviderCallCount).toBe(2);
    });

    it('clearCache는 반환값 없음 (void)', () => {
      const result = service.clearCache();
      expect(result).toBeUndefined();
    });
  });

  // ===========================================================================
  // getAllConfigs - 캐시 없이 DB 직접 조회
  // ===========================================================================
  describe('getAllConfigs()', () => {
    it('전체 설정 목록 반환', async () => {
      repo.addConfig(makeConfig('google'));
      repo.addConfig(makeConfig('kakao'));
      const configs = await service.getAllConfigs();
      expect(configs).toHaveLength(2);
    });

    it('빈 경우 빈 배열 반환', async () => {
      const configs = await service.getAllConfigs();
      expect(configs).toEqual([]);
    });
  });
});
