# 기능 명세서 (Functional Specification)

## 문서 정보
- **프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)
- **작성일**: 2026-04-02
- **버전**: 1.0.0
- **상태**: 확정

---

## 1. 프로젝트 정의

### 한 줄 정의
**관리자가 DB에서 동적으로 설정하는 Google/Kakao/Naver OAuth 2.1 로그인 모듈**

### 핵심 가치 제안

| 가치 | 설명 |
|------|------|
| 동적 설정 | 코드 배포 없이 DB에서 OAuth 제공자 추가/변경 |
| 높은 보안 | OAuth 2.1 + PKCE + state로 업계 표준 준수 |
| 사용 용이성 | 기업 스타일의 직관적 UI로 사용자 신뢰도 향상 |
| 확장 가능 | 레이어드 아키텍처로 새 제공자 추가 간편 |

---

## 2. 사용자 스토리

### 2.1 관리자 (Admin)

#### AS-1: 소셜 로그인 설정 조회
```
보유: 관리자 권한
원함: 현재 설정된 Google/Kakao/Naver 정보를 한눈에 보기
이유: 설정 오류 확인, 만료 시간 체크
```
**완료 기준**: GET /admin/config에서 3개 provider의 client_id, redirect_uri, 활성화 상태 조회

#### AS-2: 소셜 로그인 설정 저장
```
보유: 관리자 권한, provider의 client_id/secret
원함: Google/Kakao/Naver 정보를 DB에 저장/수정
이유: 새 OAuth 앱 추가, 키 로테이션 대응
```
**완료 기준**: POST /admin/config로 3개 provider 각각 저장 성공, 중복 요청 시 업데이트

#### AS-3: 소셜 로그인 활성화/비활성화
```
보유: 관리자 권한
원함: DB에서 특정 provider의 활성화 토글
이유: 제공자 점검 중 로그인 일시 중지, 재오픈
```
**완료 기준**: POST /admin/config에서 isActive 필드 수정, 비활성화 시 해당 버튼 숨김

#### AS-4: 설정 변경 후 자동 적용
```
보유: 관리자 권한
원함: 설정 저장 후 즉시 반영 (서버 재부팅 불필요)
이유: 사용자 경험 중단 최소화
```
**완료 기준**: 5분 캐시 TTL 구현, 변경 후 최대 5분 이내 적용

---

### 2.2 최종 사용자 (End User)

#### AS-5: 소셜 로그인 선택
```
보유: 로그인 필요
원함: Google/Kakao/Naver 버튼 중 선택
이유: 기존 계정으로 빠른 가입/로그인
```
**완료 기준**: GET /login에서 3개 버튼 표시, 각 버튼 클릭 시 /oauth/auth/{provider}로 이동

#### AS-6: OAuth 인증 플로우
```
보유: 소셜 계정
원함: 제공자 페이지 인증 후 자동 로그인
이유: 신원 검증, 서비스 접근
```
**완료 기준**: 
- GET /oauth/auth/google → 구글 인증 페이지 리다이렉트
- 인증 후 GET /oauth/callback → 세션 쿠키 생성 → / 리다이렉트

#### AS-7: 로그인 상태 유지
```
보유: 활성 세션
원함: 페이지 새로고침 후에도 로그인 상태 유지
이유: 편리한 브라우징
```
**완료 기준**: 세션 쿠키(HttpOnly, 7일)로 상태 유지

#### AS-8: 로그아웃
```
보유: 활성 세션
원함: GET /logout 방문 시 로그인 해제
이유: 공유 기기에서 안전한 종료
```
**완료 기준**: 세션 쿠키 삭제, / 리다이렉트

---

### 2.3 개발자

#### AS-9: OAuth 2.1 + PKCE 구현 확인
```
보유: 코드 접근
원함: RFC 7636 준수 확인 (code_verifier, code_challenge)
이유: 보안 감시, 규제 준수
```
**완료 기준**: code_verifier 128자, code_challenge는 SHA256 Base64URL, S256 method 사용

#### AS-10: 새 소셜 제공자 추가
```
보유: 새 제공자의 OAuth 앱
원함: 기존 코드 구조 따라 구현 → DB 설정 → 즉시 작동
이유: 요구사항 변화에 빠른 대응
```
**완료 기준**: 
- OAuth Service에 새 플로우 메서드 추가
- Repository에 DB CRUD 기존 (provider는 동일 로직)
- 관리자 UI에서 설정 가능

---

## 3. 기능 명세

### F1: 소셜 로그인 시작 (GET /oauth/auth/:provider)

**목적**: 사용자가 소셜 로그인 버튼 클릭 시 OAuth 플로우 시작

**입력**:
```
GET /oauth/auth/google
GET /oauth/auth/kakao
GET /oauth/auth/naver
```
- Path Parameter: `provider` (google | kakao | naver)

**처리 흐름**:
1. DB에서 provider의 config 조회 (캐시 확인)
2. config 존재 확인, isActive === true 검증
3. PKCE 생성:
   - code_verifier: 128자 랜덤 문자열
   - code_challenge: SHA256(code_verifier) → Base64URL 인코딩
4. state 생성: 32자 랜덤 문자열
5. 세션에 저장: `{ code_verifier, state, provider }`
6. OAuth 제공자 인증 페이지로 리다이렉트

**출력**:
```
302 Redirect
Location: https://accounts.google.com/o/oauth2/v2/auth?
  client_id=...&
  redirect_uri=...&
  response_type=code&
  scope=openid+email+profile&
  code_challenge=...&
  code_challenge_method=S256&
  state=...
```

**예외 처리**:
| 상황 | HTTP | 응답 |
|------|------|------|
| provider 없음 | 404 | `{ error: 'Provider not found' }` |
| config 미활성 | 403 | `{ error: 'Provider not configured' }` |
| DB 연결 오류 | 500 | `{ error: 'Internal server error' }` |

---

### F2: OAuth 콜백 처리 (GET /oauth/callback)

**목적**: OAuth 제공자가 인증 코드와 함께 리다이렉트 한 콜백 처리

**입력**:
```
GET /oauth/callback?code=...&state=...&error=...
```
- Query Parameters:
  - `code`: OAuth 인증 코드
  - `state`: CSRF 방지 토큰
  - `error`: 오류 발생 시 (선택)

**처리 흐름**:
1. 세션에서 저장된 state 조회
2. Query state와 세션 state 비교 → 불일치 시 거부 (CSRF)
3. 세션에서 code_verifier, provider 조회
4. code + code_verifier로 OAuth 제공자에 토큰 요청
5. 액세스 토큰으로 사용자 정보 조회 (이름, 이메일)
6. users 테이블에 Upsert (provider + providerId 기준)
7. 세션에 userId 저장
8. 세션에서 임시 데이터(code_verifier, state) 삭제
9. / 리다이렉트

**출력**:
```
302 Redirect
Location: /

Set-Cookie: connect.sid=...; HttpOnly; SameSite=Lax; Max-Age=604800
```

**예외 처리**:
| 상황 | HTTP | 응답 |
|------|------|------|
| state 검증 실패 | 400 | `{ error: 'Invalid state parameter' }` |
| 토큰 요청 실패 | 401 | `{ error: 'Authentication failed' }` |
| 사용자 정보 조회 실패 | 401 | `{ error: 'Cannot fetch user info' }` |
| DB Upsert 실패 | 500 | `{ error: 'Internal server error' }` |

---

### F3: 관리자 설정 조회 (GET /admin/config)

**목적**: 현재 설정된 OAuth 제공자 정보 조회

**입력**:
```
GET /admin/config
```

**처리 흐름**:
1. DB의 social_configs 테이블에서 모든 행 조회
2. clientSecret 마스킹 (보안)
3. JSON 응답

**출력**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "provider": "google",
      "clientId": "xxx.apps.googleusercontent.com",
      "clientSecret": "***",
      "redirectUri": "http://localhost:3000/oauth/callback",
      "isActive": true,
      "createdAt": "2026-04-02T00:00:00Z",
      "updatedAt": "2026-04-02T00:00:00Z"
    },
    ...
  ]
}
```

**예외 처리**:
| 상황 | HTTP | 응답 |
|------|------|------|
| DB 연결 오류 | 500 | `{ error: 'Database connection failed' }` |

---

### F4: 관리자 설정 저장 (POST /admin/config)

**목적**: OAuth 제공자 설정 추가 또는 수정 (Upsert)

**입력**:
```
POST /admin/config
Content-Type: application/json

{
  "provider": "google",
  "clientId": "...",
  "clientSecret": "...",
  "redirectUri": "http://localhost:3000/oauth/callback",
  "isActive": true
}
```

**검증**:
```typescript
const configSchema = z.object({
  provider: z.enum(['google', 'kakao', 'naver']),
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  redirectUri: z.string().url(),
  isActive: z.boolean()
});
```

**처리 흐름**:
1. 입력 검증 (Zod)
2. provider 기준으로 DB 조회
3. 존재하면 UPDATE, 없으면 INSERT (Upsert)
4. 캐시 무효화 (ConfigService 캐시 clear)
5. 저장된 정보 반환

**출력**:
```json
{
  "success": true,
  "message": "Configuration saved successfully",
  "data": {
    "id": 1,
    "provider": "google",
    "clientId": "...",
    "clientSecret": "***",
    "redirectUri": "...",
    "isActive": true,
    "updatedAt": "2026-04-02T12:34:56Z"
  }
}
```

**예외 처리**:
| 상황 | HTTP | 응답 |
|------|------|------|
| 검증 실패 | 400 | `{ error: 'Validation failed', details: [...] }` |
| 중복 provider | 409 | `{ error: 'Provider already exists' }` (신규 추가 시만) |
| DB 오류 | 500 | `{ error: 'Failed to save configuration' }` |

---

### F5: 세션 관리 (로그인/로그아웃)

**목적**: 사용자 인증 상태를 HttpOnly 쿠키 세션으로 관리

**세션에 저장되는 데이터**:
```typescript
interface Session {
  userId?: number;        // 로그인 후
  provider?: string;      // 로그인 후
  code_verifier?: string; // OAuth 진행 중
  state?: string;         // OAuth 진행 중
}
```

**세션 쿠키 설정**:
```javascript
{
  httpOnly: true,         // JavaScript 접근 불가
  sameSite: 'lax',        // CSRF 방지
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7일
  secure: process.env.NODE_ENV === 'production'
}
```

**로그인 흐름**:
1. OAuth 콜백에서 userId, provider 세션에 저장
2. Set-Cookie 헤더로 브라우저에 전송
3. 이후 요청마다 브라우저가 자동 전송 (쿠키)

**로그아웃 (GET /logout)**:
1. 세션 전체 삭제
2. Set-Cookie 헤더로 쿠키 만료 (maxAge=0)
3. / 리다이렉트

**출력**:
```
302 Redirect
Location: /

Set-Cookie: connect.sid=; maxAge=0; Path=/
```

---

### F6: 메인 페이지 뷰 (GET /)

**목적**: 애플리케이션 랜딩 페이지

**입력**:
```
GET /
```

**처리 흐름**:
1. 세션 확인 (로그인 여부)
2. 로그인 상태에 따라 다른 EJS 렌더링

**출력 (로그인하지 않은 경우)**:
```html
<!DOCTYPE html>
<html>
<head>
  <title>Social Auth</title>
  ...
</head>
<body>
  <div class="hero">
    <h1>One Click Login</h1>
    <p>소셜 로그인으로 빠르게 시작하세요</p>
    <a href="/login" class="btn">로그인</a>
  </div>
</body>
</html>
```

**출력 (로그인한 경우)**:
```html
<!DOCTYPE html>
<html>
<head>
  <title>Social Auth</title>
  ...
</head>
<body>
  <div class="profile">
    <h1>환영합니다, <%= user.name %></h1>
    <p>이메일: <%= user.email %></p>
    <p>제공자: <%= user.provider %></p>
    <a href="/logout" class="btn btn-danger">로그아웃</a>
  </div>
</body>
</html>
```

---

### F7: 로그인 페이지 뷰 (GET /login)

**목적**: 소셜 로그인 버튼 제공

**입력**:
```
GET /login
```

**처리 흐름**:
1. DB에서 활성화된 provider 목록 조회 (캐시 활용)
2. 각 provider에 대한 버튼 EJS 렌더링

**출력**:
```html
<!DOCTYPE html>
<html>
<head>
  <title>Login - Social Auth</title>
  ...
</head>
<body>
  <div class="login-container">
    <h1>로그인</h1>
    <% if (google) { %>
      <a href="/oauth/auth/google" class="btn btn-google">
        <img src="/google.svg" /> Google로 로그인
      </a>
    <% } %>
    <% if (kakao) { %>
      <a href="/oauth/auth/kakao" class="btn btn-kakao">
        <img src="/kakao.svg" /> Kakao로 로그인
      </a>
    <% } %>
    <% if (naver) { %>
      <a href="/oauth/auth/naver" class="btn btn-naver">
        <img src="/naver.svg" /> Naver로 로그인
      </a>
    <% } %>
  </div>
</body>
</html>
```

---

## 4. OAuth 2.1 + PKCE 플로우 다이어그램

```
┌─────────────┐                           ┌──────────────┐
│   사용자     │                           │   로컬 서버   │
└──────┬──────┘                           └──────┬───────┘
       │                                         │
       │ 1. "Google 로그인" 버튼 클릭            │
       ├─────────────── GET /oauth/auth/google ──→│
       │                                         │
       │                                    2. DB 조회
       │                                    config 가져오기
       │                                         │
       │                                    3. PKCE 생성
       │                                    code_verifier 생성
       │                                    code_challenge 계산
       │                                         │
       │                                    4. state 생성
       │                                    5. 세션 저장
       │  6. 302 Redirect (구글 인증 페이지)    │
       │← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤
       │                    
       │  7. 구글 인증 페이지 로드
       │  ┌────────────────────────────┐
       │→ │ Sign in with Google         │
       │  │ [Email input]               │
       │  │ [Password input]            │
       │  │ [Consent button]            │
       │  └────────────────────────────┘
       │  사용자 인증
       │←─────────────────────────────
       │
       │  8. 구글 → 서버 리다이렉트
       │────────── GET /oauth/callback?code=...&state=... ──→│
       │                                                      │
       │                              9. state 검증 (세션과 비교)
       │                              10. code_verifier 조회
       │                              11. POST to Google
       │                                  (code + code_verifier
       │                                   로 토큰 교환)
       │                                         │
       │                              12. access_token 획득
       │                              13. 사용자 정보 조회
       │                                  (이름, 이메일)
       │                                         │
       │                              14. users DB Upsert
       │                              15. 세션에 userId 저장
       │                              16. 임시 데이터 삭제
       │  17. 302 Redirect (/)                  │
       │← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤
       │  Set-Cookie: sessionId (HttpOnly)
       │
       │  18. 메인 페이지 로드 (로그인 상태)
       │────────────── GET / ──────────────────→│
       │                                        │
       │                      19. 세션 유효 확인
       │                          사용자 정보 렌더링
       │  20. HTML 응답 (프로필)                │
       │← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤
       │
       └──────────────────────────────────────→│
                                               │
                                     [세션 유지]
                                     maxAge: 7일
```

---

## 5. 비기능 요구사항 (NFR)

### 성능

| 요구사항 | 목표 | 검증 |
|---------|------|------|
| OAuth 플로우 응답 시간 | <500ms | 로컬 테스트 |
| DB 쿼리 응답 | <100ms | 인덱스 확인 |
| 캐시 히트율 | >90% (5분 TTL) | 로깅 |
| 동시 세션 수 | 100+ | 부하 테스트 |

### 보안

| 요구사항 | 구현 | 검증 |
|---------|------|------|
| PKCE (S256) | RFC 7636 준수 | 코드 리뷰 |
| state 검증 | CSRF 방지 | 단위 테스트 |
| HttpOnly 쿠키 | XSS 방지 | 개발자 도구 확인 |
| Helmet 헤더 | CSP, X-Frame-Options 등 | HTTP 헤더 검증 |
| 입력 검증 | Zod 스키마 | 단위 테스트 |

### 확장성

| 요구사항 | 설계 |
|---------|------|
| 새 제공자 추가 | Service/Repository 메서드만 추가, DB 설정으로 활성화 |
| 레이어드 아키텍처 | Route → Controller → Service → Repository |
| DB 마이그레이션 | Drizzle 관리 (SQL 버전 관리) |

### 운영성

| 요구사항 | 구현 |
|---------|------|
| 환경 변수 검증 | .env 로드 시 Zod 검증 |
| 에러 로깅 | 구조화된 로그 (timestamp, level, message) |
| 헬스체크 | GET /health 엔드포인트 |

---

## 6. 명시적 Out of Scope (이번 버전에 미포함)

다음 기능은 **향후 릴리스**에서 구현합니다:

| 기능 | 사유 |
|------|------|
| 다중 인증 (MFA/2FA) | 초기 버전에서 불필요, 별도 로직 필요 |
| 소셜 계정 병합 | 정책 결정 필요 (중복 계정 처리) |
| 프로필 수정 | 소셜 계정 정보 변경 비영속화 |
| 역할 기반 권한 (RBAC) 고도화 | 사용자/관리자 이분법으로 충분 |
| 모바일 네이티브 앱 | 웹 전용 초기 대상 |
| 이메일/비밀번호 로그인 | 소셜 로그인 전용 |
| 로그인 이력 조회 | 운영 분석은 별도 대시보드 |
| 계정 삭제 | GDPR 등 규제 고려 후 구현 |

---

## 7. 완료 기준

### 프로젝트 완료 = 다음 모든 조건 만족:

1. **기능 완성**
   - [ ] 7개 엔드포인트 모두 구현
   - [ ] 3개 OAuth 제공자 (Google, Kakao, Naver) 연동
   - [ ] 관리자 설정 페이지 작동

2. **보안**
   - [ ] PKCE 구현 (RFC 7636 준수)
   - [ ] state 검증 성공
   - [ ] HttpOnly + SameSite 쿠키
   - [ ] Helmet 헤더 적용

3. **테스트**
   - [ ] 단위 테스트: Repository, Service (>80% 커버리지)
   - [ ] 통합 테스트: OAuth 플로우 모킹 (3개 제공자)
   - [ ] 관리자 API 테스트 (CRUD)

4. **문서**
   - [ ] README.md (설치, 실행, API)
   - [ ] API 문서 (Swagger 또는 OpenAPI)
   - [ ] 환경 변수 가이드

5. **코드 품질**
   - [ ] TypeScript strict mode (타입 에러 0개)
   - [ ] ESLint / Prettier 통과
   - [ ] `any` 타입 0개
   - [ ] 순환 의존성 0개

---

**상태**: 확정 (2026-04-02)  
**최종 검토자**: Product Lead
