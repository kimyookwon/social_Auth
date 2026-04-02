// @TASK P1-T2 - 5분 TTL 메모리 캐시 기반 설정 서비스
// @SPEC docs/planning/02-trd.md#설정-관리
// @TEST tests/integration/admin.test.ts

import { ConfigData, ConfigInput, IConfigRepository } from '../types/config.types';

/** 캐시 엔트리 */
interface CacheEntry {
  data: ConfigData;
  expiredAt: number;
}

export class ConfigService {
  private cache = new Map<string, CacheEntry>();
  private readonly TTL = 5 * 60 * 1000; // 5분

  constructor(private readonly repository: IConfigRepository) {}

  /**
   * 특정 provider 설정 조회 (캐시 우선)
   * 1. 캐시 히트 & 미만료 → 캐시 반환
   * 2. 캐시 미스 또는 만료 → DB 조회 → 캐시 저장
   */
  async getConfig(provider: string): Promise<ConfigData | null> {
    const cached = this.cache.get(provider);
    if (cached && cached.expiredAt > Date.now()) {
      return cached.data;
    }

    // 캐시 미스 또는 만료
    this.cache.delete(provider);
    const data = await this.repository.findByProvider(provider);
    if (data) {
      this.cache.set(provider, {
        data,
        expiredAt: Date.now() + this.TTL,
      });
    }
    return data;
  }

  /** 전체 설정 조회 (캐시 없이 DB 직접 조회) */
  async getAllConfigs(): Promise<ConfigData[]> {
    return this.repository.findAll();
  }

  /**
   * 설정 Upsert + 캐시 무효화
   * 1. DB upsert
   * 2. 해당 provider 캐시 삭제
   */
  async updateConfig(data: ConfigInput): Promise<ConfigData> {
    const result = await this.repository.upsert(data);
    // 해당 provider 캐시 무효화
    this.cache.delete(data.provider);
    return result;
  }

  /** 전체 캐시 초기화 */
  clearCache(): void {
    this.cache.clear();
  }
}
