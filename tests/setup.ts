// Jest 전역 환경 변수 설정
// environment.ts의 Zod 검증에 필요한 기본값 주입

process.env['NODE_ENV'] = process.env['NODE_ENV'] ?? 'test';
process.env['SESSION_SECRET'] = process.env['SESSION_SECRET'] ?? 'test-session-secret-key-minimum-32-chars!!';
process.env['ADMIN_API_KEY'] = process.env['ADMIN_API_KEY'] ?? 'test-admin-api-key-1234567890';
process.env['DATABASE_URL'] = process.env['DATABASE_URL'] ?? ':memory:';
