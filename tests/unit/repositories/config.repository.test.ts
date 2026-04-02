// @TASK P1-T1 - ConfigRepository 단위 테스트
// @SPEC docs/planning/04-database-design.md#social-configs-table

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from '../../../db/schema';
import { ConfigRepository } from '../../../src/repositories/config.repository';

// 테스트용 인메모리 DB 설정
function createTestDb() {
  const sqlite = new Database(':memory:');
  const testDb = drizzle(sqlite, { schema });

  // 테이블 생성 (마이그레이션 대신 직접 DDL)
  sqlite.exec(`
    CREATE TABLE social_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL UNIQUE,
      client_id TEXT NOT NULL,
      client_secret TEXT NOT NULL,
      redirect_uri TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
      updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
    CREATE UNIQUE INDEX idx_social_configs_provider ON social_configs(provider);
  `);

  return testDb;
}

describe('ConfigRepository', () => {
  let repository: ConfigRepository;

  beforeEach(() => {
    const testDb = createTestDb();
    repository = new ConfigRepository(testDb);
  });

  describe('findByProvider', () => {
    it('존재하는 provider 조회 성공', async () => {
      // 데이터 삽입
      await repository.upsert({
        provider: 'google',
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        redirectUri: 'http://localhost:3000/callback/google',
      });

      const result = await repository.findByProvider('google');

      expect(result).not.toBeNull();
      expect(result!.provider).toBe('google');
      expect(result!.clientId).toBe('test-client-id');
      expect(result!.clientSecret).toBe('test-client-secret');
      expect(result!.redirectUri).toBe('http://localhost:3000/callback/google');
      expect(result!.isActive).toBe(true);
    });

    it('존재하지 않는 provider 조회 시 null 반환', async () => {
      const result = await repository.findByProvider('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('전체 목록 반환', async () => {
      // 여러 설정 삽입
      await repository.upsert({
        provider: 'google',
        clientId: 'google-id',
        clientSecret: 'google-secret',
        redirectUri: 'http://localhost:3000/callback/google',
      });
      await repository.upsert({
        provider: 'kakao',
        clientId: 'kakao-id',
        clientSecret: 'kakao-secret',
        redirectUri: 'http://localhost:3000/callback/kakao',
      });

      const results = await repository.findAll();

      expect(results).toHaveLength(2);
      expect(results.map((r) => r.provider)).toContain('google');
      expect(results.map((r) => r.provider)).toContain('kakao');
    });

    it('데이터가 없으면 빈 배열 반환', async () => {
      const results = await repository.findAll();

      expect(results).toEqual([]);
    });
  });

  describe('upsert', () => {
    it('새 항목 생성', async () => {
      const result = await repository.upsert({
        provider: 'naver',
        clientId: 'naver-id',
        clientSecret: 'naver-secret',
        redirectUri: 'http://localhost:3000/callback/naver',
      });

      expect(result.provider).toBe('naver');
      expect(result.clientId).toBe('naver-id');
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
    });

    it('중복 provider 시 UPDATE 수행', async () => {
      // 최초 생성
      await repository.upsert({
        provider: 'google',
        clientId: 'old-id',
        clientSecret: 'old-secret',
        redirectUri: 'http://localhost:3000/callback/google',
      });

      // 동일 provider로 업데이트
      const updated = await repository.upsert({
        provider: 'google',
        clientId: 'new-id',
        clientSecret: 'new-secret',
        redirectUri: 'http://localhost:3000/callback/google-v2',
      });

      expect(updated.clientId).toBe('new-id');
      expect(updated.clientSecret).toBe('new-secret');
      expect(updated.redirectUri).toBe('http://localhost:3000/callback/google-v2');

      // DB에 1개만 존재하는지 확인
      const all = await repository.findAll();
      expect(all).toHaveLength(1);
    });
  });
});
