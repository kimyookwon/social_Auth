// @TASK P1-T1 - UserRepository 단위 테스트
// @SPEC docs/planning/04-database-design.md#users-table

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from '../../../db/schema';
import { UserRepository } from '../../../src/repositories/user.repository';

// 테스트용 인메모리 DB 설정
function createTestDb() {
  const sqlite = new Database(':memory:');
  const testDb = drizzle(sqlite, { schema });

  // 테이블 생성
  sqlite.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      email TEXT,
      name TEXT,
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
    CREATE UNIQUE INDEX idx_users_provider_id ON users(provider, provider_id);
    CREATE UNIQUE INDEX idx_users_email ON users(email);
  `);

  return testDb;
}

describe('UserRepository', () => {
  let repository: UserRepository;

  beforeEach(() => {
    const testDb = createTestDb();
    repository = new UserRepository(testDb);
  });

  describe('findById', () => {
    it('존재하는 ID로 조회 시 사용자 반환', async () => {
      const created = await repository.findOrCreate({
        provider: 'google',
        providerId: 'gid-001',
        email: 'a@b.com',
        name: '홍길동',
      });

      const found = await repository.findById(created.id);
      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.provider).toBe('google');
    });

    it('존재하지 않는 ID로 조회 시 null 반환', async () => {
      const result = await repository.findById(99999);
      expect(result).toBeNull();
    });
  });

  describe('findOrCreate', () => {
    it('신규 사용자 생성', async () => {
      const user = await repository.findOrCreate({
        provider: 'google',
        providerId: '12345',
        email: 'test@example.com',
        name: '테스트 사용자',
      });

      expect(user.id).toBeDefined();
      expect(user.provider).toBe('google');
      expect(user.providerId).toBe('12345');
      expect(user.email).toBe('test@example.com');
      expect(user.name).toBe('테스트 사용자');
      expect(user.createdAt).toBeDefined();
    });

    it('기존 사용자 조회 (중복 생성 안 됨)', async () => {
      // 최초 생성
      const first = await repository.findOrCreate({
        provider: 'google',
        providerId: '12345',
        email: 'test@example.com',
        name: '테스트 사용자',
      });

      // 동일 provider + providerId로 재호출
      const second = await repository.findOrCreate({
        provider: 'google',
        providerId: '12345',
        email: 'updated@example.com',
        name: '변경된 이름',
      });

      // 동일 사용자 반환 (새로 생성되지 않음)
      expect(second.id).toBe(first.id);
      expect(second.provider).toBe('google');
      expect(second.providerId).toBe('12345');
    });
  });
});
