# 개발 태스크 목록

## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02  
**버전**: 1.0.0  
**총 태스크**: 18개  
**총 Phase**: 3개 + P0  
**예상 완료**: P0 필수 → P1 중요 순서로 진행  
**상태**: 확정

---

## 프로젝트 요약

이 프로젝트는 Express.js + TypeScript 기반 동적 소셜 로그인 모듈입니다. 관리자가 DB에서 OAuth 설정(client_id, client_secret)을 동적으로 관리할 수 있으며, OAuth 2.1 + PKCE 표준을 준수합니다.

---

## P0: 핵심 인프라 (없으면 앱 불가)

P0 태스크는 모든 개발의 기초가 됩니다. **완료 후에만 P1 시작**.

### [x] P0-T1 | 프로젝트 초기 세팅

**담당**: backend-specialist  
**의존성**: 없음  

**내용**:
- package.json 생성 (dependencies: express, drizzle-orm, zod, helmet, axios 등)
- TypeScript 설정 (tsconfig.json, strict mode)
- ESLint, Prettier 설정
- .env.example 작성 (필수 환경 변수)
- src/main.ts 기본 구조

**파일**:
- src/main.ts
- tsconfig.json
- package.json
- .eslintrc.json
- .prettierrc.json
- .env.example

**완료 기준**:
- `npm run dev` 실행 시 "Server running on :3000" 출력
- TypeScript 컴파일 에러 0개
- `npm run lint` 실행 시 경고 0개

---

### [x] P0-T2 | Drizzle ORM DB 스키마 정의 + 마이그레이션

**담당**: database-specialist  
**의존성**: P0-T1  

**내용**:
- db/schema.ts 작성 (social_configs, users 테이블)
- Drizzle 마이그레이션 설정
- SQLite 데이터베이스 초기화

**파일**:
- db/schema.ts
- drizzle.config.ts
- db/migrations/0001_create_tables.ts

**완료 기준**:
- `npm run db:push` 성공
- SQLite 파일 생성 (local.db)
- social_configs, users 테이블 생성 확인
- 인덱스 생성 확인

---

### [x] P0-T3 | Express 앱 기본 구조 및 미들웨어

**담당**: backend-specialist  
**의존성**: P0-T1  
**병렬 가능**: P0-T2와 독립적 실행 가능

**내용**:
- config/database.ts (Drizzle ORM 연결)
- config/session.ts (express-session, HttpOnly + SameSite)
- config/environment.ts (환경 변수 Zod 검증)
- middleware/error.middleware.ts (에러 처리)
- src/main.ts 업데이트 (Helmet, CORS, 미들웨어 적용)

**파일**:
- src/config/database.ts
- src/config/session.ts
- src/config/environment.ts
- src/middleware/error.middleware.ts
- src/main.ts

**완료 기준**:
- GET / 요청 시 200 응답
- 보안 헤더 확인 (Helmet)
  - X-Content-Type-Options: nosniff
  - X-Frame-Options: DENY
  - Strict-Transport-Security 존재
- 세션 쿠키 설정 확인 (HttpOnly, SameSite=Lax)
- 환경 변수 검증 오류 시 명확한 메시지

---

## P1: 핵심 기능 (MVP 필수)

P1 태스크는 사용자가 경험하는 기능입니다. **P0 완료 후 시작**.

### [x] P1-T1 | Repository 레이어 구현

**담당**: backend-specialist  
**의존성**: P0-T2, P0-T3  
**병렬 가능**: P1-T2, P1-T3

**내용**:
- src/repositories/config.repository.ts
  - findByProvider(provider: string): Promise<ConfigData | null>
  - findAll(): Promise<ConfigData[]>
  - upsert(data: ConfigInput): Promise<ConfigData>
- src/repositories/user.repository.ts
  - findOrCreate(data: CreateUserInput): Promise<User>

**파일**:
- src/repositories/config.repository.ts
- src/repositories/user.repository.ts

**테스트**:
- tests/unit/repositories/config.repository.test.ts
- tests/unit/repositories/user.repository.test.ts

**완료 기준**:
- `npm test -- repositories` 실행 시 전체 테스트 통과
- 커버리지 >80%
- DB CRUD 작업 정상 작동 확인

---

### [x] P1-T2 | 관리자 설정 API 구현 (GET/POST /admin/config)

**담당**: backend-specialist  
**의존성**: P0-T2, P0-T3  
**병렬 가능**: P1-T1, P1-T3

**내용**:
- src/services/config.service.ts
  - getConfig(provider): Promise<ConfigData> (캐싱 5분 TTL)
  - updateConfig(data): Promise<ConfigData>
  - clearCache(): void
- src/controllers/admin.controller.ts
  - getConfig(req, res): 모든 provider 설정 조회
  - updateConfig(req, res): Upsert 로직
- src/routes/admin.ts (GET/POST /admin/config)
- src/views/admin/config.ejs (설정 입력 폼)

**파일**:
- src/services/config.service.ts
- src/controllers/admin.controller.ts
- src/routes/admin.ts
- src/views/admin/config.ejs

**테스트**:
- tests/integration/admin.test.ts (GET/POST /admin/config)

**완료 기준**:
- GET /admin/config 응답 200, JSON 포맷
- POST /admin/config로 Google/Kakao/Naver 각각 저장 성공
- 중복 provider 저장 시 UPDATE (Upsert)
- clientSecret 마스킹 확인
- 캐시 TTL 5분 작동 확인

---

### [x] P1-T3 | EJS 뷰 구현 (index, login, admin/config)

**담당**: frontend-specialist  
**의존성**: P0-T3  
**병렬 가능**: P1-T1, P1-T2

**내용**:
- src/views/index.ejs
  - 로그인 여부 확인
  - 로그인 시: 사용자 프로필 + 로그아웃 버튼
  - 미로그인 시: CTA + 로그인 버튼
- src/views/login.ejs
  - 활성화된 provider별 소셜 버튼 (Google, Kakao, Naver)
  - 기업/비즈니스 스타일 (배경 #F8FAFC, 강조 #3B82F6)
- src/views/admin/config.ejs
  - 3개 provider 설정 입력 폼
  - clientSecret 마스킹
  - isActive 토글

**파일**:
- src/views/index.ejs
- src/views/login.ejs
- src/views/admin/config.ejs
- src/public/styles.css (기업 스타일, 반응형)

**완료 기준**:
- GET / 렌더링 성공 (로그인/미로그인 모두)
- GET /login 렌더링 성공 (3개 버튼 표시)
- GET /admin/config 렌더링 성공 (폼 입력 가능)
- 모바일 반응형 확인 (768px 기준)
- 색상 토큰 적용 확인

---

### [x] P1-T4 | PKCE 구현 (RFC 7636)

**담당**: backend-specialist  
**의존성**: P1-T1, P1-T2  

**내용**:
- src/utils/crypto.util.ts
  - generateCodeVerifier(): string (128자, RFC 7636)
  - generateCodeChallenge(verifier): string (SHA256 + Base64URL)
  - generateState(): string (32자, CSRF)

**파일**:
- src/utils/crypto.util.ts

**테스트**:
- tests/unit/utils/crypto.util.test.ts
  - code_verifier 길이 검증 (43-128자)
  - code_challenge 계산 검증
  - state 고유성 검증

**완료 기준**:
- `npm test -- crypto.util` 전체 통과
- code_verifier: 128자 확인
- code_challenge: SHA256 Base64URL 검증 성공
- RFC 7636 준수 확인

---

### [x] P1-T5 | Google OAuth 플로우 구현

**담당**: backend-specialist  
**의존성**: P1-T4  
**병렬 가능**: P1-T6, P1-T7

**내용**:
- src/services/oauth.service.ts
  - getGoogleAuthUrl(req, config): Promise<string>
  - handleGoogleCallback(code, codeVerifier, req): Promise<User>
  - exchangeGoogleCode(code, codeVerifier, config): Promise<AccessToken>
  - fetchGoogleUserInfo(token): Promise<UserInfo>
- src/controllers/oauth.controller.ts
  - startAuth(provider, req, res): void (리다이렉트)
  - handleCallback(req, res): void (콜백 처리)
- src/routes/oauth.ts (GET /oauth/auth/google, GET /oauth/callback)

**파일**:
- src/services/oauth.service.ts
- src/controllers/oauth.controller.ts
- src/routes/oauth.ts

**테스트**:
- tests/integration/oauth.google.test.ts
  - /oauth/auth/google 리다이렉트 확인
  - /oauth/callback 콜백 처리 확인 (모킹)
  - users DB에 저장 확인

**완료 기준**:
- 실제 Google OAuth 앱 연동 (credentials 필요)
- GET /oauth/auth/google → Google 인증 페이지 리다이렉트
- GET /oauth/callback?code=...&state=... → 세션 생성
- 세션에 userId, provider 저장
- HTTP 쿠키 set-cookie 헤더 확인

---

### [x] P1-T6 | Kakao OAuth 플로우 구현

**담당**: backend-specialist  
**의존성**: P1-T4  
**병렬 가능**: P1-T5, P1-T7

**내용**:
- src/services/oauth.service.ts
  - getKakaoAuthUrl(req, config): Promise<string>
  - handleKakaoCallback(code, codeVerifier, req): Promise<User>
  - (exchangeCode, fetchUserInfo는 Kakao 규격)
- src/controllers/oauth.controller.ts (이미 generic startAuth/handleCallback 사용)
- src/routes/oauth.ts (GET /oauth/auth/kakao 추가)

**파일**:
- src/services/oauth.service.ts (Kakao 메서드 추가)

**테스트**:
- tests/integration/oauth.kakao.test.ts

**완료 기준**:
- 실제 Kakao OAuth 앱 연동
- GET /oauth/auth/kakao → Kakao 인증 페이지 리다이렉트
- GET /oauth/callback → Kakao 콜백 처리 성공
- users DB에 저장 확인

---

### [x] P1-T7 | Naver OAuth 플로우 구현

**담당**: backend-specialist  
**의존성**: P1-T4  
**병렬 가능**: P1-T5, P1-T6

**내용**:
- src/services/oauth.service.ts
  - getNaverAuthUrl(req, config): Promise<string>
  - handleNaverCallback(code, codeVerifier, req): Promise<User>
  - (exchangeCode, fetchUserInfo는 Naver 규격)
- src/controllers/oauth.controller.ts (generic 사용)
- src/routes/oauth.ts (GET /oauth/auth/naver 추가)

**파일**:
- src/services/oauth.service.ts (Naver 메서드 추가)

**테스트**:
- tests/integration/oauth.naver.test.ts

**완료 기준**:
- 실제 Naver OAuth 앱 연동
- GET /oauth/auth/naver → Naver 인증 페이지 리다이렉트
- GET /oauth/callback → Naver 콜백 처리 성공
- users DB에 저장 확인

---

### [x] P1-T8 | 세션 관리 및 로그아웃

**담당**: backend-specialist  
**의존성**: P1-T5, P1-T6, P1-T7  

**내용**:
- src/routes/views.ts
  - GET / → index.ejs 렌더링
  - GET /login → login.ejs 렌더링
  - GET /logout → 세션 삭제 → / 리다이렉트
- src/controllers/user.controller.ts
  - getHome(req, res): void
  - getLogin(req, res): void
  - logout(req, res): void
- OAuth 콜백에서 세션 설정 완성

**파일**:
- src/routes/views.ts
- src/controllers/user.controller.ts

**테스트**:
- tests/integration/session.test.ts
  - 로그인 후 세션 유지 확인
  - 로그아웃 후 세션 삭제 확인
  - HttpOnly 쿠키 확인

**완료 기준**:
- GET / 응답 200 (로그인 여부 표시)
- GET /login 응답 200 (소셜 버튼)
- GET /logout 리다이렉트 (세션 삭제)
- 세션 쿠키 set-cookie 헤더 확인
- 로그아웃 후 쿠키 maxAge=0 확인

---

## P2: 품질 향상

P2 태스크는 P1 기능을 보완합니다. **P1 완료 후 시작**.

### [x] P2-T1 | 에러 처리 미들웨어 및 커스텀 에러 클래스

**담당**: backend-specialist  
**의존성**: P1-T5, P1-T6, P1-T7  
**병렬 가능**: P2-T2, P2-T3

**내용**:
- src/utils/errors.util.ts
  - AppError (기본 에러 클래스)
  - ValidationError (Zod 검증 실패)
  - OAuthError (OAuth 플로우 오류)
  - DatabaseError (DB 쿼리 오류)
- src/middleware/error.middleware.ts (이미 P0에 기본 구현)
  - 에러 타입별 응답 포맷팅
  - 스택 트레이스 로깅 (응답에는 미포함)

**파일**:
- src/utils/errors.util.ts
- src/middleware/error.middleware.ts (업데이트)

**테스트**:
- tests/unit/middleware/error.middleware.test.ts

**완료 기준**:
- 잘못된 state → 400 Bad Request
- DB 오류 → 500 Internal Server Error
- OAuth API 오류 → 401 Unauthorized
- 구조화된 에러 응답 (error, message, details)

---

### [x] P2-T2 | 통합 테스트 작성

**담당**: backend-specialist  
**의존성**: P1-T5, P1-T6, P1-T7  
**병렬 가능**: P2-T1, P2-T3

**내용**:
- tests/integration/oauth.flow.test.ts
  - Google/Kakao/Naver 각 provider별 플로우 테스트 (모킹)
  - PKCE 검증
  - state 검증
  - 세션 생성 확인
- tests/integration/admin.config.test.ts
  - GET /admin/config
  - POST /admin/config (Upsert)
  - 캐시 테스트
- tests/integration/session.flow.test.ts
  - 로그인 → 세션 생성
  - 로그아웃 → 세션 삭제
  - HTTP 쿠키 검증

**파일**:
- tests/integration/oauth.flow.test.ts
- tests/integration/admin.config.test.ts
- tests/integration/session.flow.test.ts
- tests/mocks/ (OAuth API 모킹)

**테스트**:
- `npm test -- integration` 전체 통과

**완료 기준**:
- 전체 통합 테스트 100개 이상
- 커버리지 >80%
- OAuth 플로우 모킹 성공
- PKCE + state 검증 성공

---

### [x] P2-T3 | social_configs 캐싱 구현

**담당**: backend-specialist  
**의존성**: P1-T2  
**병렬 가능**: P2-T1, P2-T2

**내용**:
- src/services/config.service.ts (이미 P1-T2에 기본 구현)
  - 메모리 Map 기반 캐싱
  - 5분 TTL (300,000ms)
  - clearCache() 메서드로 즉시 무효화
- 캐시 히트/미스 로깅

**파일**:
- src/services/config.service.ts

**테스트**:
- tests/unit/services/config.service.test.ts
  - 첫 조회: DB 쿼리
  - 2초 후 조회: 캐시 히트
  - 301초 후 조회: 캐시 만료 → DB 쿼리

**완료 기준**:
- 같은 provider 2번째 조회 시 캐시 히트 확인
- 캐시 TTL 5분 작동 확인
- admin config 저장 시 캐시 무효화 확인

---

## P3: 운영 개선

P3 태스크는 배포 및 운영성을 높입니다. **P1 완료 후 시작 가능**.

### [x] P3-T1 | README.md 작성

**담당**: docs-specialist  
**의존성**: P1-T8  

**내용**:
- 프로젝트 설명 및 기능
- 설치 가이드 (Node.js, npm install)
- 로컬 실행 가이드 (npm run dev)
- 환경 변수 설정 (.env)
- OAuth 앱 등록 가이드 (Google, Kakao, Naver)
- API 명세 (엔드포인트 목록)
- 아키텍처 다이어그램 (텍스트)
- 라이선스

**파일**:
- README.md

**완료 기준**:
- README 파일 존재
- 신규 개발자가 README만으로 로컬 실행 가능
- 환경 변수 설정 명확
- 실제 OAuth 앱 등록 절차 포함

---

### [x] P3-T2 | 환경 변수 검증 및 .env.example 완성

**담당**: backend-specialist  
**의존성**: P1-T8  

**내용**:
- src/config/environment.ts (이미 P0-T3에 기본 구현)
  - Zod 스키마로 검증
  - 필수 변수: NODE_ENV, SESSION_SECRET, DATABASE_URL
  - 선택 변수: GOOGLE_CLIENT_ID, KAKAO_CLIENT_ID, NAVER_CLIENT_ID, etc.
  - 누락 시 명확한 에러 메시지
- .env.example 완성
  - 모든 필수/선택 변수 나열
  - 더미 값 포함
  - 설명 주석

**파일**:
- src/config/environment.ts
- .env.example

**완료 기준**:
- 필수 환경 변수 누락 시 서버 시작 거부
- 명확한 에러 메시지 (어떤 변수가 필요한지)
- .env.example에 모든 변수 나열
- README에서 environment.ts 참조

---

## 병렬 실행 가능 태스크 요약

### P0 (순서대로)
```
P0-T1 (초기 세팅)
  ├─ P0-T2 (DB 마이그레이션) [병렬 실행 가능]
  └─ P0-T3 (Express 미들웨어) [병렬 실행 가능]
```
- P0-T2와 P0-T3는 P0-T1 완료 후 **동시 실행 가능**

### P1 (다중 병렬)
```
P0 완료 후:

P1-T1 (Repository)
P1-T2 (관리자 API)  [P1-T1과 병렬]
P1-T3 (EJS 뷰)      [P1-T1과 병렬]

P1-T4 (PKCE)

P1-T5 (Google OAuth) [병렬]
P1-T6 (Kakao OAuth)  [병렬]
P1-T7 (Naver OAuth)  [병렬]

P1-T8 (세션 관리)    [P1-T5, T6, T7 완료 후]
```

**권장 병렬 조합**:
- 최대 3개 동시 진행: P1-T1, P1-T2, P1-T3
- P1-T5, P1-T6, P1-T7은 모두 동시 진행 가능 (독립적)

### P2 (다중 병렬)
```
P1-T5, T6, T7 완료 후:

P2-T1 (에러 처리)     [병렬]
P2-T2 (통합 테스트)   [병렬]
P2-T3 (캐싱)          [병렬]
```
- 3개 모두 동시 진행 가능

### P3 (독립)
```
P1-T8 완료 후:

P3-T1 (README)
P3-T2 (환경 변수)     [P3-T1과 병렬 가능]
```

---

## 예상 일정

**기준**: 1명의 백엔드 전문가 기준

| Phase | 태스크 수 | 작업 시간 | 병렬도 | 예상 기간 |
|-------|----------|----------|--------|----------|
| P0 | 3 | 1-2일 | 낮음 | 2일 |
| P1 | 8 | 7-10일 | 높음 (병렬 3) | 3-4일 |
| P2 | 3 | 3-4일 | 높음 (병렬 3) | 1-2일 |
| P3 | 2 | 1-2일 | 중간 | 1-2일 |
| **전체** | **16** | **~16일** | - | **~8일** |

*병렬 실행 시 전체 일정 단축*

---

## 담당자 매핑

| 역할 | 담당 | 태스크 |
|------|------|--------|
| backend-specialist | P0-T1, P0-T3, P1-T1, P1-T2, P1-T4, P1-T5, P1-T6, P1-T7, P1-T8, P2-T1, P2-T2, P2-T3, P3-T2 | 13개 |
| database-specialist | P0-T2 | 1개 |
| frontend-specialist | P1-T3 | 1개 |
| docs-specialist | P3-T1 | 1개 |

---

## 성공 지표

### 개발 완료 기준

모든 태스크 통과 + 다음 확인:

1. **기능 완성**: 7개 엔드포인트 모두 작동
2. **보안**: PKCE + state 검증 + HttpOnly 쿠키
3. **테스트**: 커버리지 >80%, 통합 테스트 통과
4. **코드 품질**: TypeScript strict, `any` 타입 0개, ESLint 통과
5. **문서**: README, API 명세, 환경 변수 가이드

### 품질 메트릭

```
TypeScript Errors:    0
Linting Errors:       0
Test Coverage:        >80%
Integration Tests:    >100 tests
Type `any` Count:     0
Circular Dependencies: 0
```

---

## Phase 병합 프로세스

각 Phase 완료 후 **orchestrator가 다음 처리**:

1. 모든 태스크 완료 확인
2. 코드 리뷰 및 QA
3. 브랜치 병합 (feature → main)
4. 태그 생성 (v1.0.0-phase1)
5. 다음 Phase 시작

**Specialist의 책임**: 각 태스크 완료 후 PR 생성 및 리뷰 요청

---

**상태**: 확정 (2026-04-02)  
**최종 검토자**: Product Lead & Technical Lead  
**협상 가능성**: 0%
