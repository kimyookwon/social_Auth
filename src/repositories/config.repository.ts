// @TASK P1-T1 - OAuth 설정 Repository
// @SPEC docs/planning/04-database-design.md#social-configs-table

import { eq } from 'drizzle-orm';
import { socialConfigs, type SocialConfig, type NewSocialConfig } from '../../db/schema';
import type { DB } from '../../db';

// 설정 생성/수정 입력 타입
export interface ConfigInput {
  provider: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  isActive?: boolean;
}

// Repository: DB에서 OAuth 설정을 조회/저장
export class ConfigRepository {
  constructor(private readonly db: DB) {}

  // provider로 단일 설정 조회
  async findByProvider(provider: string): Promise<SocialConfig | null> {
    const results = await this.db
      .select()
      .from(socialConfigs)
      .where(eq(socialConfigs.provider, provider))
      .limit(1);

    return results[0] ?? null;
  }

  // 전체 설정 목록 조회
  async findAll(): Promise<SocialConfig[]> {
    return this.db.select().from(socialConfigs);
  }

  // Upsert: 없으면 생성, 있으면 업데이트
  async upsert(data: ConfigInput): Promise<SocialConfig> {
    const now = new Date().toISOString();
    const insertData: NewSocialConfig = {
      provider: data.provider,
      clientId: data.clientId,
      clientSecret: data.clientSecret,
      redirectUri: data.redirectUri,
      isActive: data.isActive ?? true,
      updatedAt: now,
    };

    await this.db
      .insert(socialConfigs)
      .values(insertData)
      .onConflictDoUpdate({
        target: socialConfigs.provider,
        set: {
          clientId: data.clientId,
          clientSecret: data.clientSecret,
          redirectUri: data.redirectUri,
          isActive: data.isActive ?? true,
          updatedAt: now,
        },
      });

    // upsert 후 조회하여 반환
    const result = await this.findByProvider(data.provider);
    if (!result) {
      throw new Error(`설정 upsert 실패: provider=${data.provider}`);
    }
    return result;
  }
}
