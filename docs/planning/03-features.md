# 기능 명세서
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)

---

## 요약

각 기능별 입출력, 처리 로직, 보안 요구사항, 에러 처리를 상세히 정의합니다. OAuth 2.1 + PKCE 플로우를 중심으로 설명합니다.

---

## 1. 기능 분류

```
┌── 인증 (Authentication)
│   ├── F1.1: 소셜 로그인 (Google)
│   ├── F1.2: 소셜 로그인 (Kakao)
│   ├── F1.3: 소셜 로그인 (Naver)
│   ├── F1.4: OAuth 콜백 처리
│   └── F1.5: 로그아웃
│
├── 설정 관리 (Configuration)
│   ├── F2.1: OAuth 설정 등록 (Create)
│   ├── F2.2: OAuth 설정 조회 (Read)
│   ├── F2.3: OAuth 설정 수정 (Update)
│   └── F2.4: OAuth 설정 삭제 (Delete)
│
├── 세션 관리 (Session)
│   ├── F3.1: 세션 생성
│   ├── F3.2: 세션 검증
│   └── F3.3: 세션 삭제
│
└── 사용자 관리 (User)
    ├── F4.1: 사용자 등록 (신규 로그인)
    └── F4.2: 사용자 조회 (기존 로그인)
```

---

## 2. 인증 기능 (Authentication)

### F1.1: 소셜 로그인 (Google)

**담당**: backend-specialist, frontend-specialist  
**우선순위**: MUST  
**의존성**: F2.2 (OAuth 설정 조회), F3.1 (세션 생성)

#### 개요
사용자가 로그인 페이지에서 "Google로 로그인" 버튼을 클릭하면, 데이터베이스에서 Google의 OAuth 설정을 조회하고 Authorization Request를 생성하여 Google OAuth 페이지로 리다이렉트합니다.

#### 입력
```json
{
  "provider": "google",
  "client_ip": "192.168.1.1",
  "user_agent": "Mozilla/5.0..."
}
```

#### 처리 흐름

**Step 1: 설정 조회**
```
1. GET /oauth/auth/google 요청 수신
2. DB에서 provider='google'인 social_config 조회
3. 설정 없음 또는 is_active=false → 에러 반환 (ERR_OAUTH_001)
```

**Step 2: PKCE 생성**
```
1. code_verifier 생성 (Base64-URLEncoded, 길이: 43-128자)
   - 추천: crypto.randomBytes(32).toString('base64url')
2. code_challenge = SHA-256(code_verifier) Base64-URLEncoded
3. code_challenge_method = "S256"
```

**Step 3: state 파라미터 생성**
```
1. state = crypto.randomBytes(32).toString('hex')
2. state_timestamp = new Date().toISOString()
3. state 저장 (Redis 또는 session 메모리, 유효기간: 10분)
   {
     "state": "abc123...",
     "timestamp": "2026-04-02T10:00:00Z",
     "provider": "google",
     "code_verifier": "xyz789..."
   }
```

**Step 4: Authorization URL 구성**
```
https://accounts.google.com/o/oauth2/v2/auth?
  client_id={client_id}
  &redirect_uri={redirect_uri}
  &response_type=code
  &scope=openid%20profile%20email
  &state={state}
  &code_challenge={code_challenge}
  &code_challenge_method=S256
```

**Step 5: 리다이렉트**
```
HTTP 302 → Google OAuth 페이지
```

#### 출력
```
HTTP 302 Location: https://accounts.google.com/o/oauth2/v2/auth?...
```

#### 보안 요구사항
- [ ] code_verifier는 안전한 난수로 생성 (최소 43자)
- [ ] state 파라미터는 10분 유효기간
- [ ] state는 일회용 (사용 후 삭제)
- [ ] HTTPS 필수

#### 에러 처리
```json
{
  "error": "ERR_OAUTH_001",
  "message": "Google OAuth 설정이 활성화되지 않았습니다"
}
```

#### 관련 테스트
- `test/oauth/google-auth.test.ts`
- code_verifier 길이 검증
- state 생성 및 저장 검증
- Authorization URL 형식 검증

---

### F1.2: 소셜 로그인 (Kakao)

**담당**: backend-specialist, frontend-specialist  
**우선순위**: MUST  
**의존성**: F2.2, F3.1

#### 개요
Google과 동일하게 Kakao OAuth 플로우를 구현합니다. Kakao는 scope이 다를 수 있습니다.

#### 차이점
- **Kakao 엔드포인트**: https://kauth.kakao.com/oauth/authorize
- **Scope**: openid, profile_nickname, profile_image, account_email
- **사용자 정보 응답**: JSON 형식 (OAuth 표준)

#### 입력/출력
F1.1과 동일 (provider="kakao" 제외)

#### 처리 흐름
F1.1과 동일 (provider명과 엔드포인트만 다름)

---

### F1.3: 소셜 로그인 (Naver)

**담당**: backend-specialist, frontend-specialist  
**우선순위**: MUST  
**의존성**: F2.2, F3.1

#### 개요
Naver OAuth 플로우 구현합니다.

#### 차이점
- **Naver 엔드포인트**: https://nid.naver.com/oauth2.0/authorize
- **response_type**: code (동일)
- **Scope**: profile, email
- **state 필수**: Naver는 state를 반드시 요구

#### 입력/출력
F1.1과 동일 (provider="naver" 제외)

---

### F1.4: OAuth 콜백 처리

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F1.1/F1.2/F1.3, F3.1, F4.1, F4.2

#### 개요
OAuth provider에서 인증 코드를 받아 토큰을 획득하고, 사용자 정보를 조회한 후 세션을 생성합니다.

#### 입력
```json
{
  "code": "4/0Aey7LCn...",
  "state": "abc123...",
  "provider": "google"
}
```

#### 처리 흐름

**Step 1: 요청 검증**
```
1. URL 파라미터에서 code, state 추출
   GET /oauth/callback?code={code}&state={state}
2. error 파라미터 확인 (사용자 거부 등)
3. state 파라미터 검증 (DB에서 조회)
```

**Step 2: state 검증 (CSRF 방지)**
```
1. DB/Redis에서 state 조회
2. state 존재하지 않음 → 에러 (ERR_OAUTH_002: Invalid state)
3. state 타임스탬프 확인 (현재 - 타임스탬프 > 10분) → 에러
4. state 일치하지 않음 → 에러
5. state 검증 통과 후 삭제 (일회용)
```

**Step 3: 토큰 요청 (PKCE 포함)**
```
POST https://oauth2.googleapis.com/token
Content-Type: application/x-www-form-urlencoded

{
  "client_id": "{client_id}",
  "client_secret": "{client_secret}",
  "code": "{code}",
  "redirect_uri": "{redirect_uri}",
  "grant_type": "authorization_code",
  "code_verifier": "{code_verifier}"  // PKCE
}
```

**Step 4: 응답 처리**
```json
{
  "access_token": "ya29.a0AfH6SMC...",
  "token_type": "Bearer",
  "expires_in": 3599,
  "refresh_token": "1//0gRx..." (선택사항),
  "scope": "openid profile email",
  "id_token": "eyJhbGciOiJSUzI1NiIsImtpZCI6IjEzOWQ..." (OpenID)
}
```

**Step 5: 사용자 정보 조회**
```
provider = "google"이면:
  GET https://openidconnect.googleapis.com/v1/userinfo
  Authorization: Bearer {access_token}

응답:
{
  "sub": "123456789",
  "email": "user@gmail.com",
  "name": "John Doe",
  "picture": "https://..."
}
```

**Step 6: 사용자 저장/조회 (F4.1/F4.2)**
```
1. provider_id = OAuth response의 "sub" 또는 "id"
2. DB 쿼리: 
   SELECT * FROM users 
   WHERE provider='google' AND provider_id='123456789'
3. 기존 사용자:
   - 업데이트: email, name, updated_at
4. 신규 사용자:
   - 삽입: provider, provider_id, email, name, created_at
```

**Step 7: 세션 생성 (F3.1)**
```
세션 저장소에 저장:
{
  "session_id": "sess_abc123...",
  "user_id": 1,
  "provider": "google",
  "created_at": "2026-04-02T10:00:00Z",
  "expires_at": "2026-04-09T10:00:00Z"
}

쿠키에 저장:
Set-Cookie: session_id=sess_abc123...; 
  Path=/; 
  HttpOnly; 
  SameSite=Lax; 
  Max-Age=604800; 
  Secure (HTTPS 환경)
```

**Step 8: 리다이렉트**
```
HTTP 302 → Location: / (홈페이지)
```

#### 출력
```
HTTP 302 Location: /
Set-Cookie: session_id=...
```

#### 보안 요구사항
- [ ] state 검증 필수
- [ ] PKCE code_verifier 검증 필수
- [ ] access_token은 메모리에만 저장 (쿠키/로컬스토리지 금지)
- [ ] HttpOnly 쿠키만 사용
- [ ] SameSite=Lax (CSRF 방지)
- [ ] code는 일회용 (재사용 방지)
- [ ] 민감한 정보 로깅 금지

#### 에러 처리
```json
{
  "error": "ERR_OAUTH_002",
  "message": "Invalid state parameter (CSRF 공격 감지)"
}
```

#### 관련 테스트
- `test/oauth/callback.test.ts`
- state 검증 테스트
- PKCE 검증 테스트
- 토큰 요청 실패 (네트워크 에러)
- 사용자 정보 조회 실패

---

### F1.5: 로그아웃

**담당**: backend-specialist, frontend-specialist  
**우선순위**: MUST  
**의존성**: F3.3 (세션 삭제)

#### 개요
사용자의 세션을 종료하고 쿠키를 삭제합니다.

#### 입력
```
POST /logout
Cookie: session_id=sess_abc123...
```

#### 처리 흐름
```
1. 요청 헤더에서 session_id 쿠키 추출
2. 세션 저장소에서 삭제
3. 쿠키 삭제 (Max-Age=0 또는 Expires=과거)
4. 홈페이지로 리다이렉트
```

#### 출력
```
HTTP 302 Location: /
Set-Cookie: session_id=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax
```

#### 에러 처리
- 세션이 없는 경우: 그냥 홈페이지로 리다이렉트 (에러 아님)

---

## 3. 설정 관리 기능 (Configuration)

### F2.1: OAuth 설정 등록 (Create)

**담당**: frontend-specialist, backend-specialist  
**우선순위**: MUST  
**의존성**: 없음

#### 개요
관리자가 웹 UI에서 소셜 로그인 API 키(client_id, client_secret, redirect_uri)를 등록합니다.

#### 입력
```json
{
  "provider": "google",
  "client_id": "1234567890-abcdefg.apps.googleusercontent.com",
  "client_secret": "GOCSPX-1234567890abcdefg",
  "redirect_uri": "https://example.com/oauth/callback",
  "is_active": true
}
```

#### 처리 흐름
```
1. 입력값 검증:
   - provider: "google" | "kakao" | "naver" (필수)
   - client_id: 최소 10자 (필수)
   - client_secret: 최소 10자 (필수)
   - redirect_uri: 유효한 URL 형식 (필수)
   - is_active: boolean (기본값: false)

2. 기존 설정 확인:
   SELECT * FROM social_configs 
   WHERE provider = ?

3. Upsert 로직:
   - 기존 있음: UPDATE
   - 없음: INSERT

4. 데이터베이스 저장:
   INSERT INTO social_configs 
   (provider, client_id, client_secret, redirect_uri, is_active, created_at)
   VALUES (?, ?, ?, ?, ?, now())
   
   또는
   
   UPDATE social_configs 
   SET client_id=?, client_secret=?, redirect_uri=?, 
       is_active=?, updated_at=now()
   WHERE provider=?
```

#### 출력
```json
{
  "success": true,
  "message": "Google OAuth 설정이 저장되었습니다",
  "data": {
    "id": 1,
    "provider": "google",
    "client_id": "1234567890-abcdefg.apps.googleusercontent.com",
    "redirect_uri": "https://example.com/oauth/callback",
    "is_active": true,
    "created_at": "2026-04-02T10:00:00Z",
    "updated_at": "2026-04-02T10:00:00Z"
  }
}
```

#### 보안 요구사항
- [ ] client_secret은 UI에서 응답에 포함하지 않음 (반환 금지)
- [ ] 관리자 인증 필수 (접근 제어)
- [ ] HTTPS 필수
- [ ] 입력값 검증 (SQL Injection 방지)

#### 에러 처리
```json
{
  "success": false,
  "error": "ERR_VALIDATION_001",
  "message": "client_id는 최소 10글자 이상이어야 합니다"
}
```

---

### F2.2: OAuth 설정 조회 (Read)

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: 없음

#### 개요
데이터베이스에서 특정 provider의 OAuth 설정을 조회합니다. 로그인 처리(F1.1-F1.3) 및 관리자 페이지(F2.1)에서 사용됩니다.

#### 입력
```
provider = "google"
```

#### 처리 흐름
```
SELECT * FROM social_configs 
WHERE provider = ? AND is_active = true
```

#### 출력 (로그인 엔드포인트용)
```json
{
  "id": 1,
  "provider": "google",
  "client_id": "1234567890-abcdefg.apps.googleusercontent.com",
  "client_secret": "GOCSPX-1234567890abcdefg",
  "redirect_uri": "https://example.com/oauth/callback",
  "is_active": true
}
```

#### 출력 (관리자 페이지용 - client_secret 제외)
```json
{
  "id": 1,
  "provider": "google",
  "client_id": "1234567890-abcdefg.apps.googleusercontent.com",
  "redirect_uri": "https://example.com/oauth/callback",
  "is_active": true,
  "created_at": "2026-04-02T10:00:00Z",
  "updated_at": "2026-04-02T10:00:00Z"
}
```

#### 캐싱
```
redis.get(`oauth:config:${provider}`)
if (null) {
  data = db.query(...)
  redis.setex(`oauth:config:${provider}`, 300, JSON.stringify(data))
}
```

---

### F2.3: OAuth 설정 수정 (Update)

**담당**: frontend-specialist, backend-specialist  
**우선순위**: MUST  
**의존성**: F2.1 (유효성 검증 재사용)

#### 개요
이미 등록된 OAuth 설정을 수정합니다. F2.1과 동일한 입력 형식이지만 provider는 변경 불가합니다.

#### 입력
```json
{
  "provider": "google",
  "client_id": "새로운-client-id",
  "client_secret": "새로운-secret",
  "redirect_uri": "https://newdomain.com/oauth/callback",
  "is_active": false
}
```

#### 처리 흐름
```
1. 입력값 검증 (F2.1과 동일)
2. provider가 기존 값과 일치하는지 확인
3. UPDATE 실행:
   UPDATE social_configs 
   SET client_id=?, client_secret=?, redirect_uri=?, 
       is_active=?, updated_at=now()
   WHERE provider=?
4. 캐시 무효화:
   redis.del(`oauth:config:${provider}`)
```

#### 출력
F2.1과 동일

---

### F2.4: OAuth 설정 삭제 (Delete)

**담당**: frontend-specialist, backend-specialist  
**우선순위**: SHOULD  
**의존성**: 없음

#### 개요
등록된 OAuth 설정을 삭제합니다. 로그인 페이지에서 자동으로 제외됩니다.

#### 입력
```json
{
  "provider": "google"
}
```

#### 처리 흐름
```
1. 존재 확인:
   SELECT * FROM social_configs WHERE provider = ?
2. 삭제:
   DELETE FROM social_configs WHERE provider = ?
3. 캐시 무효화:
   redis.del(`oauth:config:${provider}`)
```

#### 출력
```json
{
  "success": true,
  "message": "Google OAuth 설정이 삭제되었습니다"
}
```

---

## 4. 세션 관리 기능 (Session)

### F3.1: 세션 생성

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F4.1/F4.2 (사용자 정보 필요)

#### 개요
사용자 정보를 기반으로 세션을 생성하고 HttpOnly 쿠키로 저장합니다.

#### 입력
```json
{
  "user_id": 1,
  "provider": "google",
  "email": "user@gmail.com",
  "name": "John Doe"
}
```

#### 처리 흐름
```
1. 세션 ID 생성:
   session_id = crypto.randomUUID()

2. 세션 저장:
   redis.setex(`session:${session_id}`, 604800, JSON.stringify({
     "user_id": 1,
     "provider": "google",
     "email": "user@gmail.com",
     "name": "John Doe",
     "created_at": "2026-04-02T10:00:00Z",
     "expires_at": "2026-04-09T10:00:00Z"
   }))

3. 쿠키 설정:
   Set-Cookie: session_id={session_id};
     Path=/;
     HttpOnly;
     SameSite=Lax;
     Max-Age=604800;
     Secure (HTTPS 환경)
```

#### 쿠키 옵션 상세

| 옵션 | 값 | 설명 |
|------|-----|------|
| HttpOnly | true | JavaScript에서 접근 불가 (XSS 방지) |
| SameSite | Lax | CSRF 공격 방지, 크로스 사이트 요청에서 쿠키 전송 안 함 |
| Secure | true | HTTPS 환경에서만 전송 |
| Max-Age | 604800 | 7일 (초 단위) |
| Path | / | 전체 경로에서 유효 |

#### 출력
```
HTTP 200 OK
Set-Cookie: session_id=550e8400-e29b-41d4-a716-446655440000; 
  Path=/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure
```

---

### F3.2: 세션 검증

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F3.1

#### 개요
요청에 포함된 세션 쿠키가 유효한지 확인합니다. 모든 보호된 엔드포인트에서 사용됩니다.

#### 입력
```
Cookie: session_id=550e8400-e29b-41d4-a716-446655440000
```

#### 처리 흐름
```
1. 쿠키 추출:
   session_id = request.cookies['session_id']

2. 세션 조회:
   session = redis.get(`session:${session_id}`)

3. 검증:
   if (!session) → 에러 (ERR_SESSION_001: Invalid session)
   if (session.expires_at < now()) → 에러 (ERR_SESSION_002: Expired session)

4. 사용자 정보 반환:
   {
     "user_id": 1,
     "provider": "google",
     "email": "user@gmail.com",
     "name": "John Doe"
   }
```

#### 출력
```json
{
  "valid": true,
  "user": {
    "user_id": 1,
    "provider": "google",
    "email": "user@gmail.com",
    "name": "John Doe"
  }
}
```

---

### F3.3: 세션 삭제

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F3.1

#### 개요
사용자 로그아웃 시 세션을 삭제합니다.

#### 입력
```
session_id = 550e8400-e29b-41d4-a716-446655440000
```

#### 처리 흐름
```
1. 세션 삭제:
   redis.del(`session:${session_id}`)

2. 쿠키 삭제:
   Set-Cookie: session_id=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax
```

#### 출력
```
HTTP 302 Location: /
Set-Cookie: session_id=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax
```

---

## 5. 사용자 관리 기능 (User)

### F4.1: 사용자 등록 (신규 로그인)

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F1.4 (OAuth 콜백)

#### 개요
처음 로그인하는 사용자를 데이터베이스에 등록합니다.

#### 입력
```json
{
  "provider": "google",
  "provider_id": "123456789",
  "email": "user@gmail.com",
  "name": "John Doe"
}
```

#### 처리 흐름
```
1. 기존 사용자 확인:
   SELECT * FROM users 
   WHERE provider = ? AND provider_id = ?

2. 없으면 삽입:
   INSERT INTO users (provider, provider_id, email, name, created_at)
   VALUES (?, ?, ?, ?, now())

3. 삽입된 사용자 반환:
   {
     "user_id": 1,
     "provider": "google",
     "provider_id": "123456789",
     "email": "user@gmail.com",
     "name": "John Doe",
     "created_at": "2026-04-02T10:00:00Z"
   }
```

#### 데이터베이스 스키마
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(provider, provider_id)
);
```

#### 에러 처리
- provider_id 중복: 에러 아님, F4.2로 진행

---

### F4.2: 사용자 조회 (기존 로그인)

**담당**: backend-specialist  
**우선순위**: MUST  
**의존성**: F1.4

#### 개요
이미 등록된 사용자의 정보를 조회합니다.

#### 입력
```json
{
  "provider": "google",
  "provider_id": "123456789"
}
```

#### 처리 흐름
```
1. 사용자 조회:
   SELECT * FROM users 
   WHERE provider = ? AND provider_id = ?

2. 존재함:
   {
     "user_id": 1,
     "provider": "google",
     "provider_id": "123456789",
     "email": "user@gmail.com",
     "name": "John Doe",
     "created_at": "2026-04-02T10:00:00Z"
   }

3. 없음:
   NULL → F4.1로 새 사용자 등록
```

---

## 6. OAuth 2.1 + PKCE 플로우 다이어그램

```
┌─────────────────────────────────────────────────────────────────────┐
│ OAuth 2.1 + PKCE 인증 플로우                                        │
└─────────────────────────────────────────────────────────────────────┘

1. 로그인 요청 (User → App)
   ┌──────────────┐
   │ /login 페이지 │
   │ Google 버튼  │
   └──────┬───────┘
          │
          v
2. Authorization Request (App → Google)
   ┌──────────────────────────────┐
   │ GET /oauth/auth/google       │
   ├──────────────────────────────┤
   │ 생성:                         │
   │ - code_verifier             │
   │ - code_challenge (PKCE)     │
   │ - state                     │
   └──────┬───────────────────────┘
          │
          v
3. Google 로그인 페이지
   ┌──────────────────────────────┐
   │ https://accounts.google.com  │
   │ ?client_id=...              │
   │ &code_challenge=...         │
   │ &state=...                  │
   └──────┬───────────────────────┘
          │ (사용자 인증)
          v
4. 콜백 (Google → App)
   ┌──────────────────────────────┐
   │ GET /oauth/callback          │
   │ ?code=...                   │
   │ &state=...                  │
   └──────┬───────────────────────┘
          │
5. state 검증 (CSRF 방지)
   ┌──────────────────────────────┐
   │ state 파라미터 검증           │
   │ - DB/Redis에 존재하는가?     │
   │ - 타임스탬프 유효한가?       │
   │ - 일치하는가?                │
   └──────┬───────────────────────┘
          │ (검증 통과)
          v
6. Token Request (PKCE 포함)
   ┌──────────────────────────────┐
   │ POST /token (Google)         │
   │ code={code}                 │
   │ code_verifier={verifier}    │
   │ client_id={id}              │
   │ client_secret={secret}      │
   └──────┬───────────────────────┘
          │
          v
7. Token Response
   ┌──────────────────────────────┐
   │ {                            │
   │   access_token: "...",      │
   │   id_token: "...",          │
   │   expires_in: 3599          │
   │ }                            │
   └──────┬───────────────────────┘
          │
8. 사용자 정보 조회
   ┌──────────────────────────────┐
   │ GET /userinfo (Google)       │
   │ Authorization: Bearer {token}│
   └──────┬───────────────────────┘
          │
          v
9. 사용자 정보
   ┌──────────────────────────────┐
   │ {                            │
   │   sub: "123456789",         │
   │   email: "user@gmail.com",  │
   │   name: "John Doe"          │
   │ }                            │
   └──────┬───────────────────────┘
          │
10. 사용자 저장/조회 (DB)
    ┌──────────────────────────────┐
    │ SELECT/INSERT users          │
    │ WHERE provider=... AND ...   │
    └──────┬───────────────────────┘
           │
11. 세션 생성
    ┌──────────────────────────────┐
    │ session_id = UUID()          │
    │ Redis: session:{id} → data   │
    │ Cookie: HttpOnly, SameSite   │
    └──────┬───────────────────────┘
           │
12. 리다이렉트
    ┌──────────────────────────────┐
    │ HTTP 302 /                   │
    │ Set-Cookie: session_id=...   │
    └──────────────────────────────┘
```

---

## 7. 에러 코드 체계

| 코드 | HTTP | 설명 | 조치 |
|------|------|-----|------|
| ERR_OAUTH_001 | 400 | 설정 미활성화 | 관리자에게 설정 요청 |
| ERR_OAUTH_002 | 400 | state 검증 실패 | 사용자 재인증 유도 |
| ERR_OAUTH_003 | 400 | PKCE 검증 실패 | 사용자 재인증 유도 |
| ERR_OAUTH_004 | 500 | 토큰 요청 실패 | 재시도 후 에러 메시지 |
| ERR_OAUTH_005 | 500 | 사용자 정보 조회 실패 | 재시도 후 에러 메시지 |
| ERR_SESSION_001 | 401 | 세션 없음 | 로그인 페이지로 리다이렉트 |
| ERR_SESSION_002 | 401 | 세션 만료 | 로그인 페이지로 리다이렉트 |
| ERR_VALIDATION_001 | 400 | 입력값 검증 실패 | 입력 수정 후 재시도 |

---

## 8. 보안 체크리스트

- [ ] PKCE: code_verifier 길이 43-128자, SHA-256 해싱
- [ ] state: 난수 기반, 10분 유효기간, 일회용
- [ ] CSRF: state 파라미터, SameSite=Lax 쿠키
- [ ] XSS: HttpOnly 쿠키, EJS 자동 이스케이프
- [ ] 민감 정보: 로깅 금지 (token, secret, code)
- [ ] HTTPS: 프로덕션 환경 필수
- [ ] client_secret: 응답에 포함하지 않음
- [ ] 타임스탐프: 서버 시간 기반 (클라이언트 의존 금지)

---

## 9. 다음 단계

- **05-design-direction.md**: 관리자 페이지 UI 디자인
- **06-screens.md**: 화면 흐름 및 와이어프레임
- **07-coding-convention.md**: 구현 코딩 규칙
