# 코딩 컨벤션
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)
**언어**: TypeScript 5
**프레임워크**: Express 5

---

## 요약

TypeScript 기반 Node.js 프로젝트의 **코딩 규칙**, **아키텍처 패턴**, **보안 코딩 규칙**을 정의합니다. 모든 개발자는 이 컨벤션을 따라야 합니다.

---

## 1. TypeScript 코딩 스타일

### 1.1 타입 정의 (any 금지)

**규칙**: 모든 변수, 함수에 명시적 타입 선언

```typescript
// ❌ 나쁜 예: any 사용
function getUserData(id: any): any {
  return db.query(id);
}

// ✅ 좋은 예: 명시적 타입
interface User {
  id: number;
  email: string;
  name: string;
  provider: string;
  provider_id: string;
  created_at: string;
}

function getUserData(id: number): Promise<User | null> {
  return db.query<User>('SELECT * FROM users WHERE id = ?', [id]);
}
```

### 1.2 인터페이스 정의

```typescript
// src/schemas/user.schema.ts

// 데이터베이스 스키마
export interface UserModel {
  id: number;
  provider: string;
  provider_id: string;
  email: string | null;
  name: string | null;
  created_at: string;
}

// API 요청/응답
export interface UserResponse {
  id: number;
  email: string;
  name: string;
  provider: string;
}

// OAuth 데이터
export interface OAuthUserInfo {
  sub: string;           // provider_id
  email?: string;
  name?: string;
  picture?: string;
}
```

### 1.3 네이밍 규칙

| 대상 | 규칙 | 예시 |
|------|------|------|
| **변수** | camelCase | `userEmail`, `oauthToken`, `isActive` |
| **함수** | camelCase | `getUserData()`, `validateState()` |
| **클래스** | PascalCase | `UserRepository`, `OAuthService` |
| **인터페이스** | PascalCase, I prefix (선택) | `IUser`, `UserModel` |
| **상수** | UPPER_SNAKE_CASE | `MAX_TOKEN_LENGTH`, `DB_PATH` |
| **파일 (TypeScript)** | kebab-case | `user.service.ts`, `oauth.controller.ts` |
| **폴더** | kebab-case | `src/routes`, `src/middleware` |
| **데이터베이스 컬럼** | snake_case | `provider_id`, `created_at` |

### 1.4 들여쓰기

```typescript
// 2칸 스페이스 (탭 금지)
interface Config {
  name: string;
  options: {
    debug: boolean;
    timeout: number;
  };
}

if (condition) {
  console.log('2칸 들여쓰기');
}
```

### 1.5 주석

#### 주석 스타일

```typescript
// 단일 라인 주석 (한국어 권장)
const userId = 123; // 사용자 ID

/*
 * 다중 라인 주석
 * OAuth 콜백에서 state 파라미터를 검증합니다.
 */
function validateState(state: string): boolean {
  return true;
}

/**
 * JSDoc 스타일 (공개 함수)
 * @param code - OAuth 인증 코드
 * @param state - CSRF 방지 state 파라미터
 * @returns 사용자 정보
 * @throws {OAuthError} 토큰 요청 실패 시
 */
async function getTokenAndUserInfo(
  code: string,
  state: string,
): Promise<OAuthUserInfo> {
  // ...
}
```

#### 주석 금지 사항

```typescript
// ❌ 금지: 명백한 코드 설명
const name = user.name; // 사용자의 이름을 변수에 저장

// ❌ 금지: 비즈니스 로직이 아닌 기술 세부사항
const token = jwt.sign(data, secret); // JWT 토큰 생성

// ✅ 허용: 왜 이렇게 작성했는가?
// OAuth 콜백 처리 시 code 파라미터는 일회용이므로
// 동일한 code로 재요청하면 안 됨
const tokenResponse = await requestToken(code, codeVerifier);
```

---

## 2. Express 라우터 구조

### 2.1 라우터 파일 구조

```typescript
// src/routes/oauth.ts
import { Router, Request, Response, NextFunction } from 'express';
import * as oauthController from '@controllers/oauth.controller';

const router = Router();

/**
 * GET /oauth/auth/:provider
 * OAuth 인증 시작
 */
router.get('/auth/:provider', oauthController.startAuth);

/**
 * GET /oauth/callback
 * OAuth 콜백 처리
 */
router.get(
  '/callback',
  oauthController.handleCallback,
  (err: Error, req: Request, res: Response, next: NextFunction) => {
    // 에러 처리
  },
);

export default router;
```

### 2.2 라우터 등록

```typescript
// src/main.ts
import express from 'express';
import oauthRoutes from '@routes/oauth';
import adminRoutes from '@routes/admin';

const app = express();

// 미들웨어
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 라우터
app.use('/oauth', oauthRoutes);
app.use('/admin', adminRoutes);

// 에러 핸들링 미들웨어 (가장 마지막)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('에러:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(3000, () => {
  console.log('서버 시작: http://localhost:3000');
});
```

### 2.3 라우트 파일 명명

```
src/routes/
├── oauth.ts          # GET /oauth/auth/:provider, /oauth/callback
├── auth.ts           # POST /logout
├── admin.ts          # /admin 관련 라우트
└── index.ts          # GET /, 메인 페이지
```

---

## 3. Drizzle ORM 사용 패턴

### 3.1 스키마 정의

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer, boolean } from 'drizzle-orm/sqlite-core';

export const socialConfigs = sqliteTable(
  'social_configs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    provider: text('provider').notNull().unique(),
    clientId: text('client_id').notNull(),
    clientSecret: text('client_secret').notNull(),
    redirectUri: text('redirect_uri').notNull(),
    isActive: boolean('is_active').default(false),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
);

export const users = sqliteTable(
  'users',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    provider: text('provider').notNull(),
    providerId: text('provider_id').notNull(),
    email: text('email'),
    name: text('name'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => {
    return {
      uniq: unique().on(table.provider, table.providerId),
    };
  },
);
```

### 3.2 쿼리 패턴

```typescript
// src/repositories/config.repository.ts
import { Database } from 'drizzle-orm';
import { eq, and } from 'drizzle-orm/expressions';
import { socialConfigs } from '@/db/schema';
import type { SocialConfig } from '@schemas/config.schema';

export class ConfigRepository {
  constructor(private db: Database) {}

  /**
   * provider로 설정 조회
   */
  async findByProvider(provider: string): Promise<SocialConfig | undefined> {
    const [config] = await this.db
      .select()
      .from(socialConfigs)
      .where(eq(socialConfigs.provider, provider))
      .limit(1);

    return config;
  }

  /**
   * 설정 저장 (Upsert)
   */
  async upsert(provider: string, data: Omit<SocialConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<SocialConfig> {
    const existing = await this.findByProvider(provider);

    if (existing) {
      // UPDATE
      await this.db
        .update(socialConfigs)
        .set({
          ...data,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(socialConfigs.provider, provider));

      return { ...existing, ...data };
    } else {
      // INSERT
      const [newConfig] = await this.db
        .insert(socialConfigs)
        .values({
          provider,
          ...data,
        })
        .returning();

      return newConfig;
    }
  }

  /**
   * 활성화된 설정 조회
   */
  async findActiveByProvider(provider: string): Promise<SocialConfig | undefined> {
    const [config] = await this.db
      .select()
      .from(socialConfigs)
      .where(
        and(
          eq(socialConfigs.provider, provider),
          eq(socialConfigs.isActive, true),
        ),
      )
      .limit(1);

    return config;
  }
}
```

### 3.3 트랜잭션 패턴

```typescript
// 사용자 저장 및 세션 생성 (원자성 보장)
async function createUserAndSession(
  db: Database,
  userData: CreateUserData,
): Promise<{ user: User; sessionId: string }> {
  return db.transaction(async (trx) => {
    // 1. 사용자 저장
    const [user] = await trx
      .insert(users)
      .values({
        provider: userData.provider,
        providerId: userData.providerId,
        email: userData.email,
        name: userData.name,
      })
      .returning();

    // 2. 세션 생성 (실패하면 롤백)
    const sessionId = await createSession(user.id);

    return { user, sessionId };
  });
}
```

---

## 4. 에러 처리 패턴

### 4.1 커스텀 에러 클래스

```typescript
// src/utils/errors.util.ts

/**
 * 애플리케이션 커스텀 에러
 */
export class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 400,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * OAuth 관련 에러
 */
export class OAuthError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(code, message, 400, details);
    this.name = 'OAuthError';
  }
}

/**
 * 검증 에러
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, string[]>) {
    super('ERR_VALIDATION_001', message, 400, details);
    this.name = 'ValidationError';
  }
}

/**
 * 인증 에러
 */
export class AuthenticationError extends AppError {
  constructor(message: string) {
    super('ERR_AUTH_001', message, 401);
    this.name = 'AuthenticationError';
  }
}
```

### 4.2 에러 처리 미들웨어

```typescript
// src/middleware/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AppError, OAuthError } from '@utils/errors.util';
import { logger } from '@utils/logger.util';

/**
 * 에러 처리 미들웨어 (가장 마지막에 등록)
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // 로깅
  logger.error({
    error: err.message,
    code: err instanceof AppError ? err.code : 'UNKNOWN',
    url: req.originalUrl,
    method: req.method,
    requestId: req.id,
  });

  // AppError 처리
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.code,
      message: err.message,
      ...(process.env.NODE_ENV === 'development' && { details: err.details }),
    });
    return;
  }

  // 미처리된 에러
  res.status(500).json({
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Internal Server Error',
  });
}
```

### 4.3 에러 발생 및 처리

```typescript
// src/controllers/oauth.controller.ts

/**
 * OAuth 인증 시작
 */
export async function startAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { provider } = req.params;

    // 1. 설정 조회
    const config = await configService.getActiveConfig(provider);
    if (!config) {
      throw new OAuthError(
        'ERR_OAUTH_001',
        `${provider} OAuth 설정이 활성화되지 않았습니다`,
      );
    }

    // 2. PKCE 생성
    const pkce = await cryptoUtil.generatePKCE();

    // 3. state 생성 및 저장
    const state = await stateService.createState(provider, pkce);

    // 4. Authorization URL 구성
    const authUrl = buildAuthorizationUrl(provider, config, pkce, state);

    // 5. 리다이렉트
    res.redirect(authUrl);
  } catch (error) {
    next(error); // 에러 미들웨어로 전달
  }
}
```

---

## 5. 보안 코딩 규칙

### 5.1 PKCE 구현

```typescript
// src/utils/crypto.util.ts
import crypto from 'crypto';

export async function generatePKCE(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  // code_verifier: Base64URL로 인코딩된 난수 (최소 43자)
  const codeVerifier = crypto
    .randomBytes(64)
    .toString('base64url')
    .slice(0, 128);

  // code_challenge: SHA-256(code_verifier)를 Base64URL로 인코딩
  const hash = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest();

  const codeChallenge = Buffer.from(hash).toString('base64url');

  return { codeVerifier, codeChallenge };
}

// 검증
export function validatePKCELength(codeVerifier: string): boolean {
  return codeVerifier.length >= 43 && codeVerifier.length <= 128;
}
```

### 5.2 state 파라미터

```typescript
// src/services/state.service.ts
import crypto from 'crypto';
import { StateStore } from '@utils/state-store';

const STATE_EXPIRY = 10 * 60 * 1000; // 10분

export class StateService {
  constructor(private stateStore: StateStore) {}

  /**
   * state 파라미터 생성 및 저장
   */
  async createState(
    provider: string,
    pkce: { codeVerifier: string; codeChallenge: string },
  ): Promise<string> {
    const state = crypto.randomBytes(32).toString('hex');
    const timestamp = new Date().toISOString();

    await this.stateStore.set(state, {
      provider,
      codeVerifier: pkce.codeVerifier,
      timestamp,
      expiresAt: new Date(Date.now() + STATE_EXPIRY).toISOString(),
    });

    return state;
  }

  /**
   * state 파라미터 검증
   */
  async validateState(state: string): Promise<{
    provider: string;
    codeVerifier: string;
  }> {
    const stored = await this.stateStore.get(state);

    if (!stored) {
      throw new OAuthError('ERR_OAUTH_002', 'Invalid state parameter (상태 저장소 없음)');
    }

    // 만료 확인
    if (new Date(stored.expiresAt) < new Date()) {
      await this.stateStore.delete(state);
      throw new OAuthError('ERR_OAUTH_002', 'Invalid state parameter (만료됨)');
    }

    // 일회용 (사용 후 삭제)
    await this.stateStore.delete(state);

    return {
      provider: stored.provider,
      codeVerifier: stored.codeVerifier,
    };
  }
}
```

### 5.3 CSRF 방지

```typescript
// EJS 템플릿에서
<form action="/admin/config" method="POST">
  <input type="hidden" name="_csrf" value="<%= csrfToken %>" />
  <!-- 폼 필드 -->
</form>

// Express 미들웨어 (csurf 패키지 사용)
import csrf from 'csurf';

app.use(csrf({ cookie: false })); // session 기반 CSRF 토큰
```

### 5.4 XSS 방지 (EJS)

```html
<!-- EJS는 자동으로 HTML 이스케이프 -->
<!-- ❌ 위험: 원본 HTML 렌더링 -->
<%- userInput %>

<!-- ✅ 안전: HTML 이스케이프 -->
<%= userInput %>

<!-- 안전한 예시 -->
<p><%= user.name %></p>  <!-- 자동 이스케이프 -->
<img alt="<%= user.email %>" />  <!-- 특수문자 이스케이프 -->
```

### 5.5 SQL Injection 방지

```typescript
// ✅ 좋은 예: Drizzle ORM 사용 (파라미터화 쿼리)
const config = await db
  .select()
  .from(socialConfigs)
  .where(eq(socialConfigs.provider, provider)); // 파라미터화

// ❌ 나쁜 예: 문자열 연결 (절대 금지)
const config = await db.execute(
  `SELECT * FROM social_configs WHERE provider = '${provider}'`
);
```

### 5.6 민감 정보 로깅 금지

```typescript
// ❌ 나쁜 예: 토큰 로깅
logger.info({
  accessToken: tokenResponse.access_token,
  idToken: tokenResponse.id_token,
});

// ✅ 좋은 예: 토큰 정보 제외
logger.info({
  provider,
  status: 'token_received',
  expiresIn: tokenResponse.expires_in,
});

// ✅ 좋은 예: 클라이언트 시크릿 마스킹
logger.debug({
  clientId: config.clientId,
  clientSecret: `${config.clientSecret.slice(0, 5)}***`, // 마스킹
});
```

### 5.7 HttpOnly 쿠키

```typescript
// ✅ 올바른 세션 쿠키 설정
res.cookie('session_id', sessionId, {
  httpOnly: true,      // JavaScript 접근 금지 (XSS 방지)
  sameSite: 'lax',     // CSRF 방지
  secure: process.env.NODE_ENV === 'production', // HTTPS 필수
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7일
  path: '/',
});
```

---

## 6. 파일/폴더 네이밍 규칙

### 6.1 폴더 구조

```
src/
├── main.ts                    # 엔트리 포인트
├── config/                    # 설정
│   ├── database.ts
│   ├── session.ts
│   └── environment.ts
├── routes/                    # 라우터 (HTTP 엔드포인트)
│   ├── oauth.ts
│   ├── admin.ts
│   ├── auth.ts
│   └── index.ts
├── controllers/               # 컨트롤러 (요청 처리)
│   ├── oauth.controller.ts
│   ├── admin.controller.ts
│   └── user.controller.ts
├── services/                  # 서비스 (비즈니스 로직)
│   ├── oauth.service.ts
│   ├── config.service.ts
│   ├── user.service.ts
│   └── state.service.ts
├── repositories/              # 저장소 (DB 접근)
│   ├── config.repository.ts
│   └── user.repository.ts
├── schemas/                   # 타입 정의
│   ├── oauth.schema.ts
│   ├── config.schema.ts
│   ├── user.schema.ts
│   └── state.schema.ts
├── middleware/                # Express 미들웨어
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   ├── logger.middleware.ts
│   └── cors.middleware.ts
├── utils/                     # 유틸리티 함수
│   ├── crypto.util.ts
│   ├── logger.util.ts
│   ├── errors.util.ts
│   ├── state-store.ts
│   └── http-client.ts
├── views/                     # EJS 템플릿
│   ├── layout.ejs
│   ├── index.ejs
│   ├── login.ejs
│   └── admin/
│       ├── layout.ejs
│       └── config.ejs
└── db/                        # 데이터베이스
    ├── schema.ts
    ├── migrations/
    └── social_auth.db
```

### 6.2 파일 명명 규칙

| 파일 유형 | 규칙 | 예시 |
|----------|------|------|
| **컨트롤러** | `{name}.controller.ts` | `oauth.controller.ts` |
| **서비스** | `{name}.service.ts` | `oauth.service.ts` |
| **저장소** | `{name}.repository.ts` | `user.repository.ts` |
| **미들웨어** | `{name}.middleware.ts` | `auth.middleware.ts` |
| **유틸** | `{name}.util.ts` | `crypto.util.ts` |
| **스키마** | `{name}.schema.ts` | `user.schema.ts` |
| **라우터** | `{name}.ts` (혼합) | `oauth.ts` |
| **테스트** | `{name}.test.ts` | `oauth.test.ts` |

---

## 7. 함수/메서드 작성 규칙

### 7.1 함수 크기

```typescript
// ✅ 좋은 예: 한 가지 책임만 수행 (SRP)
async function validateState(state: string): Promise<StateData> {
  const stored = await stateStore.get(state);
  if (!stored) throw new OAuthError('...');
  if (isExpired(stored)) throw new OAuthError('...');
  await stateStore.delete(state);
  return stored;
}

// ❌ 나쁜 예: 여러 책임
async function handleCallback(
  code: string,
  state: string,
): Promise<{ user; session }> {
  // 상태 검증, 토큰 요청, 사용자 조회, 세션 생성, 응답 전송
  // 너무 많은 책임!
}

// ✅ 분리된 구조
async function handleCallback(
  code: string,
  state: string,
): Promise<void> {
  const stateData = await validateState(state);
  const tokenData = await requestToken(code, stateData.codeVerifier);
  const user = await getUserInfo(tokenData.accessToken);
  const storedUser = await upsertUser(stateData.provider, user);
  const session = await createSession(storedUser.id);
  res.redirect('/');
}
```

### 7.2 매개변수 수

```typescript
// ✅ 좋은 예: 최대 3개
function validateConfig(
  provider: string,
  clientId: string,
  clientSecret: string,
): boolean {
  return clientId.length >= 10 && clientSecret.length >= 10;
}

// ❌ 나쁜 예: 4개 이상은 객체로 전달
function saveConfig(
  provider: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
): void {
  // 4개 이상은 하나의 객체로
}

// ✅ 개선
interface ConfigData {
  provider: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

function saveConfig(data: ConfigData): void {
  // ...
}
```

### 7.3 선택적 매개변수

```typescript
// ✅ 좋은 예: Partial<T>로 선택적 필드
interface UpdateConfigInput {
  clientId?: string;
  clientSecret?: string;
  redirectUri?: string;
  isActive?: boolean;
}

async function updateConfig(
  provider: string,
  updates: UpdateConfigInput,
): Promise<SocialConfig> {
  // ...
}

// 사용
await updateConfig('google', {
  clientId: '...',
  isActive: true,
});
```

---

## 8. 테스트 작성 규칙

### 8.1 테스트 파일 구조

```typescript
// src/tests/unit/oauth.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generatePKCE } from '@utils/crypto.util';

describe('crypto.util', () => {
  describe('generatePKCE', () => {
    it('code_verifier 길이가 43-128 범위 내여야 함', async () => {
      const { codeVerifier } = await generatePKCE();
      expect(codeVerifier.length).toBeGreaterThanOrEqual(43);
      expect(codeVerifier.length).toBeLessThanOrEqual(128);
    });

    it('code_challenge가 Base64URL 형식이어야 함', async () => {
      const { codeChallenge } = await generatePKCE();
      const base64UrlRegex = /^[A-Za-z0-9_-]+$/;
      expect(codeChallenge).toMatch(base64UrlRegex);
    });
  });
});
```

### 8.2 테스트 명명

```typescript
// ✅ 좋은 예: 명확한 설명
describe('validateState', () => {
  it('유효한 state 파라미터면 저장된 데이터 반환', async () => {
    // ...
  });

  it('state가 없으면 에러 발생', async () => {
    // ...
  });

  it('state가 만료되면 에러 발생', async () => {
    // ...
  });

  it('검증 후 state는 삭제됨', async () => {
    // ...
  });
});
```

---

## 9. 커밋 메시지 규칙

### 9.1 메시지 형식

```
<type>: <subject>

<body>

<footer>
```

### 9.2 Type 종류

| Type | 설명 |
|------|------|
| **feat** | 새로운 기능 추가 |
| **fix** | 버그 수정 |
| **docs** | 문서 작성/수정 |
| **style** | 코드 스타일 (포매팅, 세미콜론 등) |
| **refactor** | 코드 리팩토링 (기능 변화 없음) |
| **test** | 테스트 작성/수정 |
| **chore** | 빌드, 패키지 관리 등 |

### 9.3 예시

```
feat: OAuth 콜백에서 state 파라미터 검증 기능 추가

- CSRF 방지를 위해 state 저장소에서 유효성 검증
- 타임스탐프 체크로 만료된 state 거부
- 검증 후 state는 일회용으로 삭제

Closes #123
```

---

## 10. 코드 리뷰 체크리스트

### 10.1 타입 안정성
- [ ] 모든 함수에 반환 타입 명시
- [ ] any 타입 사용 없음
- [ ] 함수 매개변수 타입 정의됨

### 10.2 에러 처리
- [ ] try-catch 또는 에러 미들웨어 사용
- [ ] 사용자 친화적 에러 메시지
- [ ] 에러 로깅 포함

### 10.3 보안
- [ ] PKCE 구현 확인
- [ ] state 파라미터 검증 확인
- [ ] HttpOnly 쿠키 설정
- [ ] 민감 정보 로깅 없음
- [ ] SQL Injection 방지 (ORM 사용)
- [ ] XSS 방지 (EJS 이스케이프)

### 10.4 성능
- [ ] N+1 쿼리 없음
- [ ] 불필요한 DB 조회 없음
- [ ] 타임아웃 설정 있음

### 10.5 테스트
- [ ] 새 기능에 테스트 케이스 있음
- [ ] 테스트 커버리지 >80%
- [ ] 엣지 케이스 테스트

---

## 11. 금지 사항

### 11.1 절대 금지

| 항목 | 이유 |
|------|------|
| `any` 타입 | 타입 안정성 파괴 |
| 비동기 처리 없이 `await` | 무한 대기 위험 |
| 전역 변수 | 상태 관리 어려움 |
| `console.log()` (로깅) | logger 사용 |
| 환경변수에 API 키 | DB에서 동적 조회 |
| 쿠키에 민감 정보 | HttpOnly + 서버 세션만 사용 |
| 클라이언트에 JWT 토큰 | 백엔드 메모리에만 보관 |

### 11.2 조건부 금지

| 항목 | 언제 | 대신 |
|------|------|------|
| `var` | 항상 | `const`, `let` |
| `==` | 항상 | `===` |
| `JSON.parse()` | try-catch 없을 때 | try-catch 필수 |
| `setTimeout()` | 로깅/메트릭 | Promise.race(), 타임아웃 설정 |

---

## 12. 참고 자료

- [TypeScript 핸드북](https://www.typescriptlang.org/docs/)
- [Express.js 가이드](https://expressjs.com/)
- [Drizzle ORM 문서](https://orm.drizzle.team/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OAuth 2.1](https://tools.ietf.org/html/draft-ietf-oauth-v2-1)

---

## 13. 다음 단계

- **구현**: 위의 규칙을 따라 코드 작성
- **린팅**: ESLint + Prettier로 자동화
- **테스트**: Vitest로 단위/통합 테스트 작성
- **코드 리뷰**: 위의 체크리스트 활용
