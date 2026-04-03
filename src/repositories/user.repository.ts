// @TASK P1-T1 - 사용자 Repository
// @SPEC docs/planning/04-database-design.md#users-table

import { and, eq } from 'drizzle-orm';
import { users, type User, type NewUser } from '../../db/schema';
import type { DB } from '../../db';

// 사용자 생성 입력 타입
export interface CreateUserInput {
  provider: string;
  providerId: string;
  email?: string;
  name?: string;
}

// Repository: 사용자 조회 또는 생성
export class UserRepository {
  constructor(private readonly db: DB) {}

  // ID로 사용자 단건 조회
  async findById(id: number): Promise<User | null> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return result[0] ?? null;
  }

  // 사용자 조회 또는 생성 (findOrCreate 패턴)
  async findOrCreate(data: CreateUserInput): Promise<User> {
    // 기존 사용자 조회
    const existing = await this.db
      .select()
      .from(users)
      .where(
        and(
          eq(users.provider, data.provider),
          eq(users.providerId, data.providerId)
        )
      )
      .limit(1);

    if (existing[0]) {
      return existing[0];
    }

    // 신규 사용자 생성
    const insertData: NewUser = {
      provider: data.provider,
      providerId: data.providerId,
      email: data.email ?? null,
      name: data.name ?? null,
    };

    const result = await this.db
      .insert(users)
      .values(insertData)
      .returning();

    return result[0];
  }
}
