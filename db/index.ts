import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema';

// @TASK P0-T2 - 데이터베이스 연결 설정
// @SPEC docs/planning/04-database-design.md#database-connection

// 데이터베이스 파일 경로 (환경변수 또는 기본값)
const dbPath = process.env.DATABASE_URL ?? './local.db';

// SQLite 데이터베이스 인스턴스 생성
const sqlite = new Database(dbPath);

// Drizzle ORM 인스턴스 생성
export const db = drizzle(sqlite, { schema });

// 데이터베이스 타입 내보내기
export type DB = typeof db;

export default db;
