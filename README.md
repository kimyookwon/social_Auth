# Social Auth Module

Express.js + TypeScript 기반 동적 소셜 로그인 모듈입니다.  
**OAuth 2.1 + PKCE** 표준을 준수하며, 관리자가 DB에서 OAuth 설정을 동적으로 관리할 수 있습니다.

## 주요 기능

- Google / Kakao / Naver 소셜 로그인
- **PKCE (RFC 7636)** + **state** CSRF 방지
- DB 기반 동적 OAuth 설정 (client_id, client_secret, redirectUri)
- 5분 TTL 메모리 캐싱으로 DB 부하 최소화
- HttpOnly + SameSite=Lax 세션 쿠키
- Helmet 보안 헤더 적용
- 구조화된 에러 응답 (ValidationError / OAuthError / DatabaseError)

## 기술 스택

| 구분 | 기술 |
|------|------|
| Runtime | Node.js 18+ |
| Language | TypeScript 5 (strict mode) |
| Framework | Express.js 5 |
| Database | SQLite (better-sqlite3) |
| ORM | Drizzle ORM |
| 검증 | Zod 3 |
| 세션 | express-session |
| 보안 | Helmet, CORS |
| 테스트 | Jest + Supertest |

---

## 로컬 실행 가이드

### 사전 준비

- Node.js 18 이상
- npm 9 이상

### 설치

```bash
git clone <repository-url>
cd social-auth
npm install
```

### 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일을 열어 필수 값을 설정합니다:

```env
# 필수
SESSION_SECRET=최소-32자-이상의-랜덤-문자열-여기에-입력

# 선택 (관리자 UI에서도 등록 가능)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth/callback
```

`SESSION_SECRET` 생성 예시:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### DB 초기화

```bash
npm run db:push
```

### 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000` 접속.

### 빌드 & 운영 실행

```bash
npm run build
npm start
```

---

## OAuth 앱 등록 가이드

소셜 로그인을 사용하려면 각 플랫폼에서 OAuth 앱을 등록하고,  
`POST /admin/config` API 또는 관리자 UI(`GET /admin/config/page`)에서 설정을 입력해야 합니다.

### Google OAuth 2.0

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) 접속
2. **"사용자 인증 정보 만들기" → "OAuth 2.0 클라이언트 ID"** 선택
3. 애플리케이션 유형: **웹 애플리케이션**
4. 승인된 리디렉션 URI 추가:
   ```
   http://localhost:3000/oauth/callback
   ```
5. 생성된 **클라이언트 ID**와 **클라이언트 보안 비밀번호** 복사

### Kakao OAuth

1. [Kakao Developers](https://developers.kakao.com/console/app) 접속
2. **내 애플리케이션 → 앱 추가하기**
3. 앱 설정 → **카카오 로그인 활성화 ON**
4. Redirect URI 등록:
   ```
   http://localhost:3000/oauth/callback
   ```
5. 앱 키 → **REST API 키** 복사 (client_id로 사용)
6. 보안 → **Client Secret 코드 생성** (선택사항이나 권장)

### Naver OAuth

1. [Naver Developers](https://developers.naver.com/apps/#/register) 접속
2. **Application 등록** → 사용 API: **네이버 로그인** 선택
3. 서비스 환경: **PC 웹** → 서비스 URL, Callback URL 등록:
   ```
   서비스 URL: http://localhost:3000
   Callback URL: http://localhost:3000/oauth/callback
   ```
4. 등록 후 **Client ID**와 **Client Secret** 복사

---

## API 명세

### 뷰 라우트

| Method | Path | 설명 |
|--------|------|------|
| GET | `/` | 홈 페이지 (로그인 여부에 따라 다른 화면) |
| GET | `/login` | 소셜 로그인 선택 페이지 |
| GET | `/logout` | 세션 삭제 → 홈으로 리다이렉트 |

### OAuth 라우트

| Method | Path | 설명 |
|--------|------|------|
| GET | `/oauth/auth/:provider` | 소셜 인증 URL로 리다이렉트 (`google` \| `kakao` \| `naver`) |
| GET | `/oauth/callback` | OAuth 콜백 처리 → 세션 생성 → 홈으로 리다이렉트 |

### 관리자 API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/admin/config` | 전체 provider 설정 목록 조회 (clientSecret 마스킹) |
| POST | `/admin/config` | provider 설정 저장/수정 (Upsert) |
| GET | `/admin/config/page` | 관리자 설정 UI 페이지 |

### 시스템

| Method | Path | 설명 |
|--------|------|------|
| GET | `/health` | 서버 헬스 체크 |

#### POST /admin/config 요청 예시

```json
{
  "provider": "google",
  "clientId": "your-google-client-id",
  "clientSecret": "your-google-client-secret",
  "redirectUri": "http://localhost:3000/oauth/callback",
  "isActive": true
}
```

---

## 아키텍처

```
src/
├── main.ts                   # 앱 진입점, DI 배선
├── config/
│   ├── environment.ts        # Zod 환경 변수 검증
│   └── session.ts            # express-session 설정
├── controllers/
│   ├── admin.controller.ts   # 관리자 설정 API
│   ├── oauth.controller.ts   # OAuth authorize/callback
│   └── user.controller.ts    # 홈/로그인/로그아웃 뷰
├── middleware/
│   └── error.middleware.ts   # 에러 타입별 응답 포맷팅
├── repositories/
│   ├── config.repository.ts  # social_configs CRUD
│   └── user.repository.ts    # users CRUD
├── routes/
│   ├── admin.ts              # /admin 라우트
│   ├── oauth.ts              # /oauth 라우트
│   └── views.ts              # /, /login, /logout 라우트
├── services/
│   ├── config.service.ts     # 설정 조회 (5분 TTL 캐시)
│   ├── oauth.service.ts      # Google OAuth 2.0 + PKCE
│   ├── kakao.oauth.service.ts# Kakao OAuth
│   └── naver.oauth.service.ts# Naver OAuth
├── types/
│   ├── config.types.ts       # ConfigData, ConfigInput 등
│   └── express-session.d.ts  # 세션 타입 확장
├── utils/
│   ├── crypto.util.ts        # PKCE, state 생성
│   └── errors.util.ts        # 커스텀 에러 클래스
└── views/
    ├── index.ejs             # 홈 페이지
    ├── login.ejs             # 로그인 페이지
    └── admin/config.ejs      # 관리자 설정 페이지

db/
├── index.ts                  # Drizzle ORM 연결
├── schema.ts                 # social_configs, users 테이블
└── migrations/               # 마이그레이션 SQL
```

### 레이어 구조

```
HTTP 요청
  │
  ▼
Router (routes/*.ts)
  │
  ▼
Controller (controllers/*.ts)   ← 입력 검증 (Zod)
  │
  ▼
Service (services/*.ts)         ← 비즈니스 로직, 캐싱
  │
  ▼
Repository (repositories/*.ts)  ← DB 접근 (Drizzle ORM)
  │
  ▼
SQLite (local.db)
```

---

## 테스트

```bash
# 전체 테스트 실행
npm test

# 커버리지 포함
npm test -- --coverage

# 특정 파일
npx jest tests/integration/session.test.ts
```

현재 테스트 현황: **165개 테스트, 13개 테스트 스위트** (단위 + 통합)

---

## 보안 고려사항

- **PKCE**: `code_verifier` (128자) + `code_challenge` (SHA256/Base64URL)로 authorization code 탈취 방지
- **state**: 32자 랜덤 값으로 CSRF 방지, 세션과 바인딩
- **HttpOnly 쿠키**: JavaScript에서 세션 쿠키 접근 불가
- **SameSite=Lax**: CSRF 공격 완화
- **Helmet**: X-Content-Type-Options, X-Frame-Options 등 보안 헤더 자동 적용
- **clientSecret 마스킹**: GET /admin/config 응답에서 앞 4자만 노출

---

## 라이선스

MIT
