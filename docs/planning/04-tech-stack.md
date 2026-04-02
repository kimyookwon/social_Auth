# 기술 스택
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)

---

## 요약

Node.js 기반의 **경량 엔터프라이즈 OAuth 모듈**입니다. TypeScript + Express 5로 빠른 개발을 지원하고, Drizzle ORM + SQLite로 데이터 관리를 합니다. 템플릿 엔진은 EJS를 사용하여 간단한 관리자 UI를 제공합니다.

---

## 1. 런타임 및 언어

| 항목 | 선택 | 버전 | 이유 |
|------|------|------|------|
| **Runtime** | Node.js | 20+ | LTS 버전, npm 10+ 지원, 성능 최적화 |
| **언어** | TypeScript | 5 | 타입 안정성, 개발 생산성, 에러 조기 발견 |
| **패키지 관리자** | npm | 10+ | Node.js 기본 도구, 안정성 |

---

## 2. 웹 프레임워크

| 항목 | 선택 | 버전 | 이유 |
|------|------|------|------|
| **프레임워크** | Express | 5 | 경량, 확장성, 미들웨어 생태계 풍부, OAuth 구현 용이 |
| **템플릿 엔진** | EJS | 3.1+ | 간단한 관리자 UI 구성, 자동 이스케이프 (XSS 방지) |
| **세션 관리** | express-session | 1.17+ | 표준 세션 관리, Redis 지원 |
| **쿠키 파싱** | cookie-parser | 1.4+ | Express 호환성 |

---

## 3. 데이터베이스

| 항목 | 선택 | 사유 |
|------|------|------|
| **DB 엔진** | SQLite | 파일 기반, 배포 용이, 경량, 여러 웹사이트 통합 시 각각 독립적인 DB 사용 가능 |
| **DB 드라이버** | better-sqlite3 | 동기식 API, 성능 우수, TypeScript 지원 완벽 |
| **ORM** | Drizzle ORM | 타입 안전성, 마이그레이션 관리, SQL 쿼리 최적화 |

### 데이터베이스 선택 근거

```
SPA/REST API 선택지:
┌─────────────────────────────────────────────────────────┐
│ 1. PostgreSQL (복잡도 높음)                            │
│    - 별도 서버 필요 (배포 복잡)                        │
│    - 여러 웹사이트 통합 시 DB 공유 어려움             │
│                                                       │
│ 2. MySQL (중간 복잡도)                                │
│    - 별도 서버 필요 (배포 복잡)                        │
│    - 여러 웹사이트 통합 시 DB 공유 어려움             │
│                                                       │
│ 3. SQLite (최소 복잡도) ✓ 선택                        │
│    - 파일 기반 (배포 단순)                            │
│    - 각 웹사이트마다 독립적인 .db 파일                │
│    - 설정 변경 시 DB 마이그레이션 불필요             │
│    - 성능: 로그인 당 1-2개 쿼리만 필요               │
│                                                       │
│ 4. MongoDB (NoSQL)                                   │
│    - 스키마 변경 용이하지만                           │
│    - 관계형 데이터 구조에 부적합                      │
│    - 이 프로젝트: 관계형 데이터 필요 없음             │
└─────────────────────────────────────────────────────────┘
```

---

## 4. 보안 라이브러리

| 항목 | 선택 | 버전 | 용도 |
|------|------|------|------|
| **암호화** | crypto (Node.js 내장) | - | PKCE 생성, state 파라미터 |
| **환경변수** | dotenv | 16+ | .env 파일 관리 |
| **CORS** | cors | 2.8+ | 크로스 도메인 요청 허용 |
| **Helmet** | helmet | 7+ | 보안 헤더 설정 (XSS, 클릭재킹 방지) |

---

## 5. 개발 도구

| 항목 | 선택 | 버전 | 용도 |
|------|------|------|------|
| **TypeScript 실행** | tsx | 4+ | ts 파일 직접 실행 (빌드 불필요) |
| **자동 재시작** | nodemon | 3+ | 파일 변경 시 자동 재시작 |
| **린팅** | ESLint | 8+ | 코드 품질 관리 |
| **포매팅** | Prettier | 3+ | 일관된 코드 스타일 |
| **테스트** | Vitest | 1+ | TypeScript 기반 유닛 테스트 |
| **HTTP 테스트** | supertest | 6+ | Express 엔드포인트 테스트 |

---

## 6. 라이브러리 상세

### 6.1 OAuth 관련

| 라이브러리 | 버전 | 선택 이유 |
|-----------|------|----------|
| axios | 1.6+ | HTTP 요청 (OAuth 토큰 요청) |
| jsonwebtoken | 9+ | JWT 검증 (ID Token) |

### 6.2 세션/캐싱 (선택사항)

| 라이브러리 | 버전 | 선택 |
|-----------|------|------|
| redis | 4+ | 세션 저장 (프로덕션) |
| connect-redis | 7+ | express-session Redis 어댑터 |

**선택 전략**:
- 개발: 메모리 기반 세션 (express-session 기본)
- 프로덕션: Redis (선택사항, 수평 확장 시)

### 6.3 검증

| 라이브러리 | 버전 | 용도 |
|-----------|------|------|
| zod | 3+ | 입력 검증 (타입 안전) |

---

## 7. dependencies (프로덕션)

```json
{
  "dependencies": {
    "express": "^5.0.0",
    "express-session": "^1.17.3",
    "cookie-parser": "^1.4.6",
    "ejs": "^3.1.8",
    "drizzle-orm": "^0.29.4",
    "better-sqlite3": "^9.0.0",
    "axios": "^1.6.0",
    "jsonwebtoken": "^9.1.2",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "zod": "^3.22.4",
    "uuid": "^9.0.0"
  }
}
```

---

## 8. devDependencies

```json
{
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "@types/express": "^4.17.20",
    "@types/express-session": "^1.17.9",
    "@types/better-sqlite3": "^7.6.7",
    "@types/ejs": "^3.1.2",
    "tsx": "^4.7.0",
    "nodemon": "^3.0.1",
    "eslint": "^8.52.0",
    "@typescript-eslint/eslint-plugin": "^6.8.0",
    "@typescript-eslint/parser": "^6.8.0",
    "prettier": "^3.0.3",
    "vitest": "^1.0.0",
    "supertest": "^6.3.3",
    "@types/supertest": "^2.0.12",
    "drizzle-kit": "^0.20.8"
  }
}
```

---

## 9. 프로젝트 폴더 구조

```
D:\Program_projects\Social_Auth\
├── docs/
│   ├── planning/                 # 기획 문서
│   │   ├── 01-prd.md
│   │   ├── 02-user-stories.md
│   │   ├── 03-features.md
│   │   ├── 04-tech-stack.md
│   │   ├── 05-design-direction.md
│   │   ├── 06-screens.md
│   │   └── 07-coding-convention.md
│   └── api/                     # API 문서
│       └── README.md
│
├── src/
│   ├── main.ts                   # 엔트리 포인트
│   ├── config/
│   │   ├── database.ts           # DB 연결 설정
│   │   ├── session.ts            # 세션 설정
│   │   └── environment.ts        # 환경 변수 검증
│   │
│   ├── routes/
│   │   ├── oauth.ts              # OAuth 라우터
│   │   │   ├── auth.ts (GET /oauth/auth/:provider)
│   │   │   └── callback.ts (GET /oauth/callback)
│   │   ├── admin.ts              # 관리자 라우터
│   │   │   └── config.ts (CRUD /admin/config)
│   │   └── auth.ts               # 인증 라우터
│   │       └── logout.ts (POST /logout)
│   │
│   ├── controllers/
│   │   ├── oauth.controller.ts   # OAuth 로직
│   │   ├── admin.controller.ts   # 관리자 로직
│   │   └── user.controller.ts    # 사용자 로직
│   │
│   ├── services/
│   │   ├── oauth.service.ts      # OAuth 비즈니스 로직
│   │   ├── config.service.ts     # 설정 관리 로직
│   │   └── user.service.ts       # 사용자 관리 로직
│   │
│   ├── repositories/
│   │   ├── config.repository.ts  # social_configs 조회
│   │   └── user.repository.ts    # users 조회/저장
│   │
│   ├── schemas/
│   │   ├── oauth.schema.ts       # OAuth 관련 타입
│   │   ├── config.schema.ts      # 설정 타입
│   │   └── user.schema.ts        # 사용자 타입
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts    # 세션 검증
│   │   ├── error.middleware.ts   # 에러 처리
│   │   └── logger.middleware.ts  # 로깅
│   │
│   ├── utils/
│   │   ├── crypto.util.ts        # PKCE 생성
│   │   ├── logger.util.ts        # 로깅 유틸
│   │   └── errors.util.ts        # 에러 클래스
│   │
│   └── views/
│       ├── index.ejs             # 메인 페이지
│       ├── login.ejs             # 로그인 페이지
│       └── admin/
│           └── config.ejs        # 관리자 설정
│
├── db/
│   ├── schema.ts                 # Drizzle 스키마
│   ├── migrations/               # DB 마이그레이션
│   │   └── 0001_initial.sql
│   └── social_auth.db            # SQLite 파일
│
├── test/
│   ├── unit/
│   │   ├── oauth.test.ts         # OAuth 유닛 테스트
│   │   ├── config.test.ts        # 설정 유닛 테스트
│   │   └── user.test.ts          # 사용자 유닛 테스트
│   │
│   └── integration/
│       ├── oauth-flow.test.ts    # OAuth 플로우 테스트
│       └── admin-config.test.ts  # 관리자 설정 테스트
│
├── .env.example                  # 환경 변수 예시
├── .env                          # 환경 변수 (git 무시)
├── .gitignore
├── .eslintrc.json
├── .prettierrc.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.ts
├── README.md
└── LICENSE
```

---

## 10. package.json 스크립트

```json
{
  "scripts": {
    "dev": "nodemon --exec tsx src/main.ts",
    "build": "tsc",
    "start": "node dist/main.js",
    "test": "vitest run",
    "test:watch": "vitest --watch",
    "test:coverage": "vitest run --coverage",
    "lint": "eslint src test",
    "lint:fix": "eslint src test --fix",
    "format": "prettier --write src test",
    "format:check": "prettier --check src test",
    "db:migrate": "drizzle-kit generate:sqlite",
    "db:push": "drizzle-kit push:sqlite"
  }
}
```

---

## 11. 환경 설정

### 11.1 .env 파일 구조

```bash
# 서버 설정
NODE_ENV=development
PORT=3000
BASE_URL=http://localhost:3000

# 데이터베이스
DATABASE_URL=./db/social_auth.db

# 세션 설정
SESSION_SECRET=your-random-secret-key
SESSION_MAX_AGE=604800000  # 7일 (ms)

# Redis (선택사항, 프로덕션)
REDIS_URL=redis://localhost:6379

# OAuth PKCE
PKCE_LENGTH=128

# 로깅
LOG_LEVEL=debug

# Admin 인증 (임시)
ADMIN_PASSWORD=admin123
```

### 11.2 환경 변수 검증 (Zod)

```typescript
// src/config/environment.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.string().pipe(z.coerce.number()).default('3000'),
  BASE_URL: z.string().url(),
  DATABASE_URL: z.string(),
  SESSION_SECRET: z.string().min(32),
  SESSION_MAX_AGE: z.string().pipe(z.coerce.number()).default('604800000'),
  ADMIN_PASSWORD: z.string().optional(),
});

export const env = envSchema.parse(process.env);
```

---

## 12. TypeScript 설정

### 12.1 tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020"],
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "strict": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "baseUrl": "./",
    "paths": {
      "@/*": ["src/*"],
      "@config/*": ["src/config/*"],
      "@routes/*": ["src/routes/*"],
      "@controllers/*": ["src/controllers/*"],
      "@services/*": ["src/services/*"],
      "@repositories/*": ["src/repositories/*"],
      "@schemas/*": ["src/schemas/*"],
      "@middleware/*": ["src/middleware/*"],
      "@utils/*": ["src/utils/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "test", "dist"]
}
```

---

## 13. Drizzle ORM 스키마

```typescript
// src/db/schema.ts
import { sqliteTable, text, integer, boolean } from 'drizzle-orm/sqlite-core';

export const socialConfigs = sqliteTable('social_configs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull().unique(),
  clientId: text('client_id').notNull(),
  clientSecret: text('client_secret').notNull(),
  redirectUri: text('redirect_uri').notNull(),
  isActive: boolean('is_active').default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  provider: text('provider').notNull(),
  providerId: text('provider_id').notNull(),
  email: text('email'),
  name: text('name'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
  return {
    uniq: unique().on(table.provider, table.providerId),
  };
});
```

---

## 14. 보안 설정 (Helmet)

```typescript
// src/main.ts
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000, // 1년
    includeSubDomains: true,
    preload: true,
  },
}));
```

---

## 15. CORS 설정

```typescript
// src/main.ts
import cors from 'cors';

app.use(cors({
  origin: process.env.BASE_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```

---

## 16. 의존성 선택 검증표

| 요구사항 | 선택 | 대안 | 검증 |
|---------|------|------|------|
| OAuth 2.1 구현 | axios | 내장 fetch | axios가 더 간단한 인터셉터 지원 |
| PKCE 생성 | Node.js crypto | 패키지 | Node.js 내장 라이브러리로 충분 |
| 타입 안정성 | Zod | 다른 검증 라이브러리 | Zod이 TypeScript 통합 최적 |
| 데이터베이스 | SQLite + Drizzle | Prisma, Sequelize | Drizzle이 타입 안전성 우수 |
| 테스트 | Vitest | Jest | Vitest가 ESM 지원 우수 |
| 세션 | express-session | sessions 라이브러리 | express-session이 표준 |

---

## 17. 성능 고려사항

| 항목 | 최적화 |
|------|--------|
| **DB 쿼리** | Drizzle 쿼리 빌더 사용, 인덱스 추가 |
| **캐싱** | social_configs 5분 캐싱 (Redis/메모리) |
| **세션** | Redis 사용 (프로덕션) |
| **HTTP 요청** | axios 타임아웃 설정 (5초), 재시도 로직 |
| **압축** | gzip 압축 활성화 (helmet) |

---

## 18. 배포 전략

### 18.1 개발 환경
```bash
npm run dev
# tsx 사용, 자동 재시작, 소스맵 포함
```

### 18.2 프로덕션 환경
```bash
npm run build     # TypeScript 컴파일
npm start         # Node.js 실행
# 또는
npm run dev       # 간단한 배포시 (검토 필요)
```

### 18.3 Docker 배포 (향후)
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
COPY db ./db
COPY .env.production ./.env
CMD ["node", "dist/main.js"]
```

---

## 19. 다음 단계

- **05-design-direction.md**: 관리자 UI 디자인 시스템
- **06-screens.md**: 화면 명세 및 와이어프레임
- **07-coding-convention.md**: 코딩 규칙 및 패턴
- **08-tasks.md**: TDD 기반 개발 태스크

---

## 20. 참고 자료

- [Express 5 공식 문서](https://expressjs.com/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [OAuth 2.1 스펙](https://tools.ietf.org/html/draft-ietf-oauth-v2-1)
- [PKCE (RFC 7636)](https://tools.ietf.org/html/rfc7636)
- [TypeScript 5 핸드북](https://www.typescriptlang.org/docs/)
