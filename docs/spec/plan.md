# 아키텍처 및 기술 설계서 (Architecture & Technical Design)

## 문서 정보
- **프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)
- **작성일**: 2026-04-02
- **버전**: 1.0.0
- **상태**: 확정

---

## 1. 시스템 아키텍처 다이어그램

### 전체 흐름

```
┌──────────────┐
│   브라우저    │ (사용자 클라이언트)
└──────┬───────┘
       │ HTTP(S)
       ↓
┌─────────────────────────────────────────────────────────────┐
│                    Express 애플리케이션                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Route Layer (라우터)                               │   │
│  │  - GET /          - POST /admin/config              │   │
│  │  - GET /login     - GET /oauth/auth/:provider       │   │
│  │  - GET /logout    - GET /oauth/callback             │   │
│  │  - GET /admin/config                                │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
│  ┌──────────────────────▼────────────────────────────┐   │
│  │  Middleware Layer (미들웨어)                      │   │
│  │  - helmet (보안 헤더)                             │   │
│  │  - express-session (세션 관리)                    │   │
│  │  - errorHandler (에러 처리)                       │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
│  ┌──────────────────────▼────────────────────────────┐   │
│  │  Controller Layer (컨트롤러)                      │   │
│  │  - OAuthController                                │   │
│  │  - AdminController                                │   │
│  │  - UserController                                 │   │
│  │  (요청/응답 처리, DTO 변환)                       │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
│  ┌──────────────────────▼────────────────────────────┐   │
│  │  Service Layer (비즈니스 로직)                    │   │
│  │  - OAuthService                                   │   │
│  │    └─ code_verifier/code_challenge 생성          │   │
│  │    └─ state 생성 및 검증                         │   │
│  │    └─ 각 제공자별 플로우 호출                    │   │
│  │  - ConfigService                                 │   │
│  │    └─ DB 캐싱 (5분 TTL)                          │   │
│  │  - UserService                                   │   │
│  │    └─ 사용자 정보 조회/Upsert                    │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
│  ┌──────────────────────▼────────────────────────────┐   │
│  │  Repository Layer (DB 접근)                       │   │
│  │  - ConfigRepository                               │   │
│  │    └─ social_configs CRUD                        │   │
│  │  - UserRepository                                 │   │
│  │    └─ users findOrCreate                         │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
│  ┌──────────────────────▼────────────────────────────┐   │
│  │  Utility Layer (유틸리티)                         │   │
│  │  - crypto.util.ts (PKCE, state 생성)             │   │
│  │  - errors.util.ts (커스텀 에러 클래스)           │   │
│  │  - logger.util.ts (로깅)                         │   │
│  └──────────────────────┬────────────────────────────┘   │
│                         │                                  │
└─────────────────────────┼──────────────────────────────────┘
                          │
                    (SQL 쿼리)
                          │
                          ↓
            ┌─────────────────────────┐
            │    SQLite (DB)          │
            ├─────────────────────────┤
            │ - social_configs        │
            │ - users                 │
            └─────────────────────────┘
                          ↑
                          │ (세션 조회)
            ┌─────────────────────────┐
            │  express-session        │
            │  (메모리 스토어)         │
            └─────────────────────────┘


┌──────────────────────────────────────────────────────────┐
│  외부 OAuth 제공자 API                                    │
├──────────────────────────────────────────────────────────┤
│ ┌──────────────────┐  ┌──────────────────┐              │
│ │  Google OAuth    │  │  Kakao OAuth     │  Naver OAuth │
│ │  (accounts.      │  │  (kauth.kakao    │  (nid.naver  │
│ │   google.com)    │  │   .com)          │  .com)       │
│ └──────────────────┘  └──────────────────┘              │
│    ↕ (인증 코드)        ↕ (액세스 토큰)    ↕ (사용자 정보) │
│  Service Layer에서 HTTP 요청 (axios)                   │
└──────────────────────────────────────────────────────────┘
```

---

## 2. 레이어별 책임

### Route Layer (라우팅)

**파일**: `src/routes/*.ts`

**책임**:
1. HTTP 요청 라우팅 (Express 라우터)
2. 미들웨어 적용 (Helmet, Session, Auth)
3. 요청 매개변수 추출 (Query, Path, Body)
4. Controller로 위임

**금지 사항**:
- 비즈니스 로직 포함 금지
- DB 직접 접근 금지
- 외부 API 호출 금지

**예시**:
```typescript
// src/routes/oauth.ts
router.get('/oauth/auth/:provider', async (req, res, next) => {
  try {
    const { provider } = req.params;
    // Controller에 위임
    const result = await oauthController.startAuth(provider, req, res);
  } catch (err) {
    next(err); // 미들웨어에 전달
  }
});
```

---

### Controller Layer (요청/응답)

**파일**: `src/controllers/*.ts`

**책임**:
1. HTTP 요청 처리
2. 요청 데이터 검증 (Zod)
3. DTO 변환 (Request → Service Input)
4. Service 호출
5. HTTP 응답 생성

**금지 사항**:
- 비즈니스 로직 (Service에 이임)
- DB 쿼리 (Repository 사용)
- 외부 API 호출 (Service에 이임)

**예시**:
```typescript
// src/controllers/oauth.controller.ts
export class OAuthController {
  constructor(private oauthService: OAuthService) {}

  async startAuth(
    provider: string,
    req: Request,
    res: Response
  ): Promise<void> {
    // 1. 유효성 검사
    if (!['google', 'kakao', 'naver'].includes(provider)) {
      throw new ValidationError('Invalid provider');
    }

    // 2. Service 호출
    const redirectUrl = await this.oauthService.getAuthUrl(provider, req);

    // 3. 응답
    res.redirect(redirectUrl);
  }
}
```

---

### Service Layer (비즈니스 로직)

**파일**: `src/services/*.ts`

**책임**:
1. 비즈니스 로직 구현
2. Repository 호출로 데이터 접근
3. 외부 API 호출 조정
4. 트랜잭션 관리

**금지 사항**:
- HTTP 응답 생성 금지 (Controller의 책임)
- DB 쿼리 직접 작성 금지 (Repository 사용)

**구성**:

#### OAuthService
```typescript
export class OAuthService {
  constructor(
    private configRepository: ConfigRepository,
    private userRepository: UserRepository,
    private configService: ConfigService
  ) {}

  // OAuth 인증 URL 생성
  async getAuthUrl(provider: string, req: Request): Promise<string> {
    // 1. 설정 조회 (캐시 활용)
    const config = await this.configService.getConfig(provider);
    
    // 2. PKCE 생성
    const { codeVerifier, codeChallenge } = generatePKCE();
    
    // 3. state 생성
    const state = generateState();
    
    // 4. 세션에 저장
    req.session.code_verifier = codeVerifier;
    req.session.state = state;
    req.session.provider = provider;
    
    // 5. 제공자별 URL 생성
    const url = this.buildAuthUrl(provider, config, codeChallenge, state);
    return url;
  }

  // OAuth 콜백 처리
  async handleCallback(
    code: string,
    state: string,
    req: Request
  ): Promise<{ userId: number }> {
    // 1. state 검증
    if (state !== req.session.state) {
      throw new OAuthError('Invalid state');
    }
    
    // 2. code_verifier 조회
    const codeVerifier = req.session.code_verifier;
    const provider = req.session.provider;
    
    // 3. 토큰 요청
    const { accessToken } = await this.exchangeCodeForToken(
      provider,
      code,
      codeVerifier
    );
    
    // 4. 사용자 정보 조회
    const userInfo = await this.fetchUserInfo(provider, accessToken);
    
    // 5. DB Upsert
    const user = await this.userRepository.findOrCreate({
      provider,
      providerId: userInfo.id,
      email: userInfo.email,
      name: userInfo.name
    });
    
    // 6. 세션 정리
    delete req.session.code_verifier;
    delete req.session.state;
    
    return { userId: user.id };
  }

  private async exchangeCodeForToken(
    provider: string,
    code: string,
    codeVerifier: string
  ): Promise<{ accessToken: string }> {
    // 제공자별 토큰 엔드포인트로 요청
    // ...
  }

  private async fetchUserInfo(
    provider: string,
    accessToken: string
  ): Promise<{ id: string; email: string; name: string }> {
    // 제공자별 사용자 정보 엔드포인트로 요청
    // ...
  }
}
```

#### ConfigService
```typescript
export class ConfigService {
  private cache: Map<string, ConfigData> = new Map();
  private cacheTime: Map<string, number> = new Map();
  private readonly TTL = 5 * 60 * 1000; // 5분

  async getConfig(provider: string): Promise<ConfigData> {
    // 캐시 확인
    const cached = this.cache.get(provider);
    const cachedTime = this.cacheTime.get(provider);
    
    if (cached && cachedTime && Date.now() - cachedTime < this.TTL) {
      return cached;
    }

    // DB에서 조회
    const config = await this.configRepository.findByProvider(provider);
    
    // 캐시 저장
    this.cache.set(provider, config);
    this.cacheTime.set(provider, Date.now());
    
    return config;
  }

  clearCache(): void {
    this.cache.clear();
    this.cacheTime.clear();
  }
}
```

#### UserService
```typescript
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async findOrCreateUser(userData: CreateUserInput): Promise<User> {
    return this.userRepository.findOrCreate(userData);
  }
}
```

---

### Repository Layer (DB 접근)

**파일**: `src/repositories/*.ts`

**책임**:
1. DB CRUD 작업만 수행
2. SQL 쿼리 작성 (Drizzle ORM)
3. 데이터베이스 연결 관리

**금지 사항**:
- 비즈니스 로직 포함 금지
- Service 호출 금지 (역방향 의존 금지)

**예시**:

```typescript
// src/repositories/config.repository.ts
export class ConfigRepository {
  async findByProvider(provider: string): Promise<ConfigData | null> {
    const result = await db
      .select()
      .from(socialConfigs)
      .where(eq(socialConfigs.provider, provider))
      .limit(1);
    
    return result[0] || null;
  }

  async upsert(data: ConfigInput): Promise<ConfigData> {
    // INSERT OR REPLACE 패턴
    const result = await db
      .insert(socialConfigs)
      .values(data)
      .onConflictDoUpdate({
        target: socialConfigs.provider,
        set: data
      });
    
    return result[0];
  }

  async findAll(): Promise<ConfigData[]> {
    return db.select().from(socialConfigs);
  }
}

// src/repositories/user.repository.ts
export class UserRepository {
  async findOrCreate(data: CreateUserInput): Promise<User> {
    // 존재 확인
    const existing = await db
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

    // 없으면 생성
    const created = await db
      .insert(users)
      .values(data);
    
    return created[0];
  }
}
```

---

### Middleware Layer (HTTP 처리)

**파일**: `src/middleware/*.ts`

**책임**:
1. 요청 전/후 처리
2. 인증 검증
3. 에러 처리
4. 로깅

**예시**:

```typescript
// src/middleware/error.middleware.ts
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // 커스텀 에러 클래스 확인
  if (err instanceof ValidationError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.details
    });
    return;
  }

  if (err instanceof OAuthError) {
    res.status(401).json({
      error: 'Authentication failed',
      message: err.message
    });
    return;
  }

  // 일반 에러
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error'
  });
}

// src/middleware/auth.middleware.ts
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.session.userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
}
```

---

### Utility Layer (공통 함수)

**파일**: `src/utils/*.ts`

**구성**:

```typescript
// src/utils/crypto.util.ts
import crypto from 'crypto';

export function generateCodeVerifier(): string {
  // RFC 7636: 43-128자 랜덤 문자열
  return crypto.randomBytes(96).toString('base64url');
}

export function generateCodeChallenge(verifier: string): string {
  // SHA256(verifier) → Base64URL
  return crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');
}

export function generateState(): string {
  // CSRF 방지: 32자 랜덤 문자열
  return crypto.randomBytes(24).toString('base64url');
}

// src/utils/errors.util.ts
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(
    message: string,
    public details?: any
  ) {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

export class OAuthError extends AppError {
  constructor(message: string) {
    super(message, 401);
    this.name = 'OAuthError';
  }
}

// src/utils/logger.util.ts
export function log(level: 'info' | 'error' | 'warn', message: string, data?: any): void {
  const timestamp = new Date().toISOString();
  console.log(JSON.stringify({
    timestamp,
    level,
    message,
    data
  }));
}
```

---

## 3. 데이터베이스 스키마

### 데이터 모델

#### social_configs 테이블

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer, boolean } from 'drizzle-orm/sqlite-core';

export const socialConfigs = sqliteTable('social_configs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull().unique(), // 'google' | 'kakao' | 'naver'
  clientId: text('client_id').notNull(),
  clientSecret: text('client_secret').notNull(),
  redirectUri: text('redirect_uri').notNull(),
  isActive: boolean('is_active').default(false),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`).notNull()
});
```

**SQL 동등:**
```sql
CREATE TABLE social_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL UNIQUE CHECK(provider IN ('google', 'kakao', 'naver')),
  client_id TEXT NOT NULL,
  client_secret TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  is_active BOOLEAN DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_provider ON social_configs(provider);
```

#### users 테이블

```typescript
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull(), // 'google' | 'kakao' | 'naver'
  providerId: text('provider_id').notNull(),
  email: text('email'),
  name: text('name'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
}, (table) => [
  // 복합 고유 인덱스
  uniqueIndex('unique_provider_id').on(table.provider, table.providerId)
]);
```

**SQL 동등:**
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK(provider IN ('google', 'kakao', 'naver')),
  provider_id TEXT NOT NULL,
  email TEXT,
  name TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
  UNIQUE(provider, provider_id)
);

CREATE INDEX idx_provider_id ON users(provider, provider_id);
```

---

## 4. API 엔드포인트 목록

| HTTP | Path | 인증 | 설명 | Controller 메서드 |
|------|------|------|------|-------------------|
| GET | `/` | 불필요 | 메인 페이지 (로그인 상태 확인) | UserController.getHome |
| GET | `/login` | 불필요 | 로그인 페이지 (소셜 버튼) | UserController.getLogin |
| GET | `/logout` | 세션 필수 | 로그아웃 (세션 삭제) | UserController.logout |
| GET | `/oauth/auth/:provider` | 불필요 | OAuth 플로우 시작 | OAuthController.startAuth |
| GET | `/oauth/callback` | 불필요 | OAuth 콜백 처리 | OAuthController.handleCallback |
| GET | `/admin/config` | 불필요* | 관리자 설정 조회 | AdminController.getConfig |
| POST | `/admin/config` | 불필요* | 관리자 설정 저장 (Upsert) | AdminController.updateConfig |

*향후 관리자 인증 추가 가능

---

## 5. 컴포넌트 구조 및 의존성

### 의존성 그래프

```
Route
  ├─ oauth.ts
  │   ├→ OAuthController
  │   │   ├→ OAuthService
  │   │   │   ├→ ConfigRepository
  │   │   │   ├→ UserRepository
  │   │   │   └→ ConfigService (캐싱)
  │   │   └→ crypto.util (PKCE, state)
  │   └→ errorHandler (미들웨어)
  │
  ├─ admin.ts
  │   ├→ AdminController
  │   │   ├→ ConfigService
  │   │   └→ ConfigRepository
  │   └→ errorHandler
  │
  └─ views.ts
      ├→ UserController
      │   ├→ ConfigService
      │   └→ UserService
      └→ errorHandler

Middleware
  ├─ helmet (보안 헤더)
  ├─ express-session (세션 관리)
  └─ errorHandler (에러 처리)

Service
  ├─ OAuthService → {ConfigRepository, UserRepository}
  ├─ ConfigService → {ConfigRepository}
  └─ UserService → {UserRepository}

Repository
  ├─ ConfigRepository → DB
  └─ UserRepository → DB
```

### 파일 구조

```
src/
├─ main.ts                          # Express 앱 초기화
│
├─ config/
│  ├─ database.ts                  # Drizzle ORM 초기화
│  ├─ session.ts                   # express-session 설정
│  └─ environment.ts               # 환경 변수 검증 (Zod)
│
├─ routes/
│  ├─ oauth.ts                     # OAuth 라우트
│  ├─ admin.ts                     # 관리자 라우트
│  └─ views.ts                     # 뷰 라우트 (GET /)
│
├─ controllers/
│  ├─ oauth.controller.ts          # OAuth 컨트롤러
│  ├─ admin.controller.ts          # 관리자 컨트롤러
│  └─ user.controller.ts           # 사용자 컨트롤러
│
├─ services/
│  ├─ oauth.service.ts             # OAuth 비즈니스 로직
│  ├─ config.service.ts            # 설정 캐싱
│  └─ user.service.ts              # 사용자 로직
│
├─ repositories/
│  ├─ config.repository.ts         # social_configs CRUD
│  └─ user.repository.ts           # users CRUD
│
├─ middleware/
│  ├─ auth.middleware.ts           # 인증 검증
│  └─ error.middleware.ts          # 에러 처리
│
├─ utils/
│  ├─ crypto.util.ts               # PKCE, state 생성
│  ├─ errors.util.ts               # 커스텀 에러
│  └─ logger.util.ts               # 로깅
│
└─ views/                          # EJS 템플릿
   ├─ index.ejs                    # 메인 페이지
   ├─ login.ejs                    # 로그인 페이지
   └─ admin/
      └─ config.ejs                # 관리자 설정 페이지

db/
├─ schema.ts                       # Drizzle 스키마
└─ migrations/                     # 마이그레이션 파일
   └─ 0001_create_tables.ts        # 초기 테이블 생성
```

---

## 6. 외부 서비스 연동

### Google OAuth

**인증 엔드포인트**:
```
https://accounts.google.com/o/oauth2/v2/auth
```

**파라미터**:
```
client_id: (DB에서 조회)
redirect_uri: (DB에서 조회)
response_type: code
scope: openid email profile
code_challenge: (PKCE)
code_challenge_method: S256
state: (CSRF)
```

**토큰 엔드포인트**:
```
POST https://oauth2.googleapis.com/token
```

**요청 본문**:
```json
{
  "code": "authorization_code",
  "client_id": "...",
  "client_secret": "...",
  "code_verifier": "...",
  "grant_type": "authorization_code"
}
```

**사용자 정보 엔드포인트**:
```
GET https://openidconnect.googleapis.com/v1/userinfo
Authorization: Bearer {accessToken}
```

---

### Kakao OAuth

**인증 엔드포인트**:
```
https://kauth.kakao.com/oauth/authorize
```

**파라미터**:
```
client_id: (DB에서 조회)
redirect_uri: (DB에서 조회)
response_type: code
scope: openid profile account_email
code_challenge: (PKCE)
code_challenge_method: S256
state: (CSRF)
```

**토큰 엔드포인트**:
```
POST https://kauth.kakao.com/oauth/token
Content-Type: application/x-www-form-urlencoded
```

**사용자 정보 엔드포인트**:
```
GET https://openapi.kakao.com/v1/oidc/userinfo
Authorization: Bearer {accessToken}
```

---

### Naver OAuth

**인증 엔드포인트**:
```
https://nid.naver.com/oauth2.0/authorize
```

**파라미터**:
```
client_id: (DB에서 조회)
redirect_uri: (DB에서 조회)
response_type: code
scope: openid profile email
code_challenge: (PKCE)
code_challenge_method: S256
state: (CSRF)
```

**토큰 엔드포인트**:
```
POST https://nid.naver.com/oauth2.0/token
```

**사용자 정보 엔드포인트**:
```
GET https://openidconnect.naver.com/v1/userinfo
Authorization: Bearer {accessToken}
```

---

## 7. 세션 설계

### 세션 저장소

```typescript
import session from 'express-session';

// src/config/session.ts
export const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,                  // XSS 방지
    sameSite: 'lax' as const,        // CSRF 방지
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7일
    secure: process.env.NODE_ENV === 'production' // HTTPS
  }
};

app.use(session(sessionConfig));
```

### 세션 스키마

```typescript
// src/types/index.ts
declare global {
  namespace Express {
    interface Session {
      userId?: number;           // 로그인 후
      provider?: string;         // 로그인 후 (google|kakao|naver)
      email?: string;            // 로그인 후
      name?: string;             // 로그인 후
      code_verifier?: string;    // OAuth 진행 중 (PKCE)
      state?: string;            // OAuth 진행 중 (CSRF)
    }
  }
}
```

### 세션 라이프사이클

```
사용자 방문
  │
  ↓ GET /oauth/auth/google
  └─ 세션 생성
     ├─ code_verifier (128자)
     ├─ state (32자)
     └─ provider ('google')
  │
  ↓ Google 인증 (사용자)
  │
  ↓ GET /oauth/callback?code=...&state=...
  └─ 세션 업데이트
     ├─ userId 추가
     ├─ email, name 추가
     └─ code_verifier, state 삭제 (정리)
  │
  ↓ 이후 요청 (7일)
  └─ 세션 유지
     └─ userId, provider, email, name
  │
  ↓ GET /logout
  └─ 세션 삭제
     └─ 쿠키 maxAge=0
```

---

## 8. PKCE 구현 상세

### RFC 7636 준수

**Step 1: code_verifier 생성**
```typescript
function generateCodeVerifier(): string {
  // 43-128자 범위, 기본 128자
  const length = 128;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let verifier = '';
  
  for (let i = 0; i < length; i++) {
    verifier += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return verifier;
}

// 더 나은 구현 (crypto 사용)
function generateCodeVerifier(): string {
  return crypto.randomBytes(96).toString('base64url');
}
```

**Step 2: code_challenge 계산**
```typescript
function generateCodeChallenge(verifier: string): string {
  // S256 방식: BASE64URL(SHA256(code_verifier))
  return crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');
}

// 검증
const verifier = 'E9Mrozoa...'; // 사용자에게서 받은 값
const challenge = generateCodeChallenge(verifier); // 'vFX9...:'
// 서버에 저장된 challenge와 비교
```

**Step 3: 인증 요청**
```
GET /authorize?
  client_id=...&
  code_challenge=vFX9...&
  code_challenge_method=S256&
  state=...
```

**Step 4: 토큰 교환**
```
POST /token
  code=...&
  code_verifier=E9Mrozoa...&
  client_id=...&
  client_secret=...
```

서버는 다음을 검증:
```
VERIFY: BASE64URL(SHA256(code_verifier)) === stored_code_challenge
```

---

## 9. 보안 검증 체크리스트

### OAuth 2.1 준수

- [ ] Authorization Code Flow 사용 (Implicit 아님)
- [ ] PKCE (S256) 필수 구현
- [ ] state 파라미터 CSRF 방지
- [ ] redirect_uri 정확한 매칭 (prefix match 아님)
- [ ] 토큰 요청 시 client_secret 사용

### 세션 보안

- [ ] HttpOnly 쿠키 (JavaScript 접근 불가)
- [ ] SameSite=Lax (Cross-site 요청 제한)
- [ ] Secure 플래그 (HTTPS only, 프로덕션)
- [ ] 타임아웃 설정 (7일)

### 입력 검증

- [ ] Query/Body 파라미터 Zod 검증
- [ ] provider 화이트리스트 체크 ('google'|'kakao'|'naver')
- [ ] code, state, code_verifier 형식 검증

### 헤더 보안 (Helmet)

- [ ] Content-Security-Policy (CSP)
- [ ] X-Frame-Options: DENY
- [ ] X-Content-Type-Options: nosniff
- [ ] Strict-Transport-Security (HSTS)

---

## 10. 성능 최적화

### 캐싱 전략

```typescript
// ConfigService: 5분 TTL
class ConfigService {
  private cache = new Map();
  private readonly TTL = 5 * 60 * 1000;

  async getConfig(provider: string): Promise<Config> {
    // 캐시 확인
    if (this.isCached(provider)) {
      return this.cache.get(provider);
    }

    // DB 조회
    const config = await repository.findByProvider(provider);
    
    // 캐시 저장
    this.cache.set(provider, config);
    
    // TTL 후 자동 삭제
    setTimeout(() => this.cache.delete(provider), this.TTL);
    
    return config;
  }
}
```

### DB 인덱스

```sql
CREATE INDEX idx_provider ON social_configs(provider);
CREATE INDEX idx_provider_id ON users(provider, provider_id);
```

---

## 11. 모니터링 및 로깅

### 로그 항목

```typescript
// OAuth 시작
log('info', 'OAuth flow started', { provider, timestamp });

// OAuth 성공
log('info', 'OAuth callback successful', { provider, userId, timestamp });

// OAuth 실패
log('error', 'OAuth callback failed', { provider, error, timestamp });

// 관리자 설정 저장
log('info', 'Admin config updated', { provider, timestamp });

// 에러
log('error', 'Database error', { query, error });
```

---

**상태**: 확정 (2026-04-02)  
**최종 검토자**: Technical Lead
