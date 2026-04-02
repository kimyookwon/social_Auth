# 화면 명세서
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)

---

## 요약

각 화면의 레이아웃, 컴포넌트, 상호작용을 상세히 정의합니다. 텍스트 기반 와이어프레임과 상태 흐름도를 포함합니다.

---

## 1. 화면 구조 개요

```
┌─────────────────────────────────────────┐
│        메인 페이지 (/)                  │
│     ↓ "로그인하러 가기" 클릭            │
│                                         │
│        로그인 페이지 (/login)           │
│     ↓ Google/Kakao/Naver 클릭          │
│                                         │
│   OAuth Provider 로그인 페이지          │
│     ↓ 사용자 인증                      │
│                                         │
│     OAuth 콜백 (/oauth/callback)        │
│     ↓ 세션 생성                        │
│                                         │
│  메인 페이지 (로그인 상태)              │
│     ↓ "로그아웃" 클릭                  │
│                                         │
│  로그아웃 (/logout)                     │
│     ↓ 세션 삭제                        │
│                                         │
│  메인 페이지 (로그아웃 상태)            │
└─────────────────────────────────────────┘

관리자 화면:
┌─────────────────────────────────────────┐
│   관리자 설정 페이지 (/admin/config)    │
│   Google/Kakao/Naver 설정 폼           │
└─────────────────────────────────────────┘
```

---

## 2. 메인 페이지 (/)

### 2.1 화면 정의

**경로**: `/`
**담당**: frontend-specialist  
**기능**: 프로젝트 소개 및 로그인 유도

### 2.2 와이어프레임

```
┌─────────────────────────────────────────────────┐
│  Header                                         │
│  ├─ Logo "Social Auth"     [관리자 설정] [로그아웃]│
│  └─ ─────────────────────────────────────────── │
├─────────────────────────────────────────────────┤
│                                                 │
│           Main Content (로그인 전)               │
│           ┌──────────────────────────┐          │
│           │  2026 소셜 로그인 시스템  │          │
│           │                          │          │
│           │  이 시스템은 Google,     │          │
│           │  Kakao, Naver의          │          │
│           │  OAuth 2.1을 지원합니다. │          │
│           │                          │          │
│           │  [로그인하러 가기 →]     │          │
│           └──────────────────────────┘          │
│                                                 │
├─────────────────────────────────────────────────┤
│  Footer                                         │
│  © 2026 Social Auth. All rights reserved.      │
└─────────────────────────────────────────────────┘
```

### 2.3 컴포넌트 목록

| 컴포넌트 | 설명 | 상태 |
|---------|------|------|
| **헤더** | 로고 + 네비게이션 | 공통 |
| **타이틀** | "2026 소셜 로그인 시스템" | 텍스트 |
| **설명 텍스트** | 프로젝트 소개 | 텍스트 |
| **CTA 버튼** | "로그인하러 가기" | Primary 버튼 |
| **사용자 정보** | "반갑습니다, [이름]님" (로그인 시) | 조건부 |
| **로그아웃 버튼** | (로그인 시에만 표시) | Secondary 버튼 |
| **푸터** | 저작권 정보 | 공통 |

### 2.4 상태별 렌더링

#### 상태 1: 로그인 전
```
헤더:
- Logo "Social Auth"
- [관리자 설정] (숨김 또는 비활성)
- [로그아웃] (숨김)

메인:
- "2026 소셜 로그인 시스템" 타이틀
- 설명 텍스트
- [로그인하러 가기] 버튼 → /login으로 이동

푸터:
- 저작권 정보
```

#### 상태 2: 로그인 후
```
헤더:
- Logo "Social Auth"
- [관리자 설정] (활성, 관리자만)
- "반갑습니다, John Doe님" 텍스트
- [로그아웃] 버튼

메인:
- "2026 소셜 로그인 시스템" 타이틀
- 설명 텍스트
- [로그인하러 가기] 버튼 (숨김)

푸터:
- 저작권 정보
```

### 2.5 EJS 코드 구조

```html
<!-- views/index.ejs -->
<h1>2026 소셜 로그인 시스템</h1>
<p>이 시스템은 Google, Kakao, Naver의 OAuth 2.1을 지원합니다.</p>

<% if (isLoggedIn) { %>
  <p>반갑습니다, <%= user.name %>님</p>
  <a href="/logout">
    <button class="button-secondary">로그아웃</button>
  </a>
<% } else { %>
  <a href="/login">
    <button class="button-primary">로그인하러 가기 →</button>
  </a>
<% } %>
```

---

## 3. 로그인 페이지 (/login)

### 3.1 화면 정의

**경로**: `/login`
**담당**: frontend-specialist  
**기능**: OAuth provider 선택 및 인증 시작

### 3.2 와이어프레임

```
┌─────────────────────────────────────────────────┐
│  Header                                         │
│  ├─ Logo "Social Auth"                         │
│  └─ ─────────────────────────────────────────── │
├─────────────────────────────────────────────────┤
│                                                 │
│         Main Content (로그인 페이지)             │
│         ┌────────────────────────┐              │
│         │   소셜 로그인           │              │
│         │                        │              │
│         │  아래 중 선택하세요:   │              │
│         │                        │              │
│         │  [Google 로고] Google   │              │
│         │  [Kakao 로고] 카카오    │              │
│         │  [Naver 로고] 네이버    │              │
│         │                        │              │
│         │  ← 메인으로            │              │
│         └────────────────────────┘              │
│                                                 │
├─────────────────────────────────────────────────┤
│  Footer                                         │
│  © 2026 Social Auth. All rights reserved.      │
└─────────────────────────────────────────────────┘
```

### 3.3 컴포넌트 목록

| 컴포넌트 | 설명 | 상태 |
|---------|------|------|
| **타이틀** | "소셜 로그인" | 텍스트 |
| **설명 텍스트** | "아래 중 선택하세요" | 텍스트 |
| **Google 버튼** | [Google 아이콘] Google | 링크 |
| **Kakao 버튼** | [Kakao 아이콘] 카카오 | 링크 |
| **Naver 버튼** | [Naver 아이콘] 네이버 | 링크 |
| **뒤로가기 버튼** | "← 메인으로" | 링크 |

### 3.4 OAuth 버튼 스타일

#### Google 버튼
```css
background-color: #FFFFFF;
border: 1px solid #DADCE0;
color: #3C4043;
icon-color: [Google 색상];
hover: background-color #F8F9FA;
```

#### Kakao 버튼
```css
background-color: #FEE500;
border: 1px solid #FEE500;
color: #000000;
icon-color: [Kakao 색상];
hover: background-color #F4DE00;
```

#### Naver 버튼
```css
background-color: #00C73C;
border: 1px solid #00C73C;
color: #FFFFFF;
icon-color: white;
hover: background-color #00B030;
```

### 3.5 EJS 코드 구조

```html
<!-- views/login.ejs -->
<div class="login-container">
  <div class="login-card">
    <h2>소셜 로그인</h2>
    <p>아래 중 선택하세요:</p>
    
    <div class="oauth-buttons">
      <a href="/oauth/auth/google">
        <button class="oauth-button oauth-google">
          <img src="/icons/google.svg" alt="Google" />
          Google로 로그인
        </button>
      </a>
      
      <a href="/oauth/auth/kakao">
        <button class="oauth-button oauth-kakao">
          <img src="/icons/kakao.svg" alt="Kakao" />
          카카오로 로그인
        </button>
      </a>
      
      <a href="/oauth/auth/naver">
        <button class="oauth-button oauth-naver">
          <img src="/icons/naver.svg" alt="Naver" />
          네이버로 로그인
        </button>
      </a>
    </div>
    
    <a href="/" class="back-link">← 메인으로</a>
  </div>
</div>
```

---

## 4. 로그아웃 처리 (/logout)

### 4.1 화면 정의

**경로**: `/logout`
**메서드**: POST  
**담당**: backend-specialist  
**기능**: 세션 삭제 및 리다이렉트

### 4.2 처리 흐름

```
사용자 요청
  ↓
POST /logout 수신
  ↓
1. 세션 ID 쿠키 추출
2. 세션 저장소에서 삭제
3. 쿠키 삭제 (Max-Age=0)
  ↓
HTTP 302 → / (메인 페이지)
  ↓
메인 페이지 로드 (로그아웃 상태)
```

### 4.3 EJS 코드 구조

```html
<!-- views/index.ejs의 로그아웃 버튼 -->
<form action="/logout" method="POST" style="display: inline;">
  <button type="submit" class="button-secondary">로그아웃</button>
</form>
```

**또는** JavaScript:

```html
<button onclick="logout()" class="button-secondary">로그아웃</button>

<script>
  function logout() {
    fetch('/logout', { method: 'POST' })
      .then(() => window.location.href = '/')
      .catch(err => console.error('로그아웃 실패:', err));
  }
</script>
```

---

## 5. 관리자 설정 페이지 (/admin/config)

### 5.1 화면 정의

**경로**: `/admin/config`
**담당**: frontend-specialist, backend-specialist  
**기능**: OAuth 설정 등록/수정

### 5.2 와이어프레임

```
┌──────────────────────────────────────────────┐
│  Header                                      │
│  ├─ Logo "Social Auth"        [로그아웃]    │
│  └─ ────────────────────────────────────────│
├──────────────────────────────────────────────┤
│                                              │
│  Settings Header                             │
│  설정 관리                                    │
│  OAuth 설정을 추가하고 관리합니다.            │
│                                              │
│  ┌─────────────────────────────────────┐   │
│  │ Google 설정                         │   │
│  │ ─────────────────────────────────── │   │
│  │ [활성화] 토글                       │   │
│  │                                     │   │
│  │ Client ID:                          │   │
│  │ [텍스트 입력 필드]                  │   │
│  │                                     │   │
│  │ Client Secret:                      │   │
│  │ [텍스트 입력 필드]                  │   │
│  │                                     │   │
│  │ Redirect URI:                       │   │
│  │ [텍스트 입력 필드]                  │   │
│  │                                     │   │
│  │              [저장] [취소]           │   │
│  └─────────────────────────────────────┘   │
│                                              │
│  ┌─────────────────────────────────────┐   │
│  │ Kakao 설정                          │   │
│  │ (Google과 동일)                     │   │
│  └─────────────────────────────────────┘   │
│                                              │
│  ┌─────────────────────────────────────┐   │
│  │ Naver 설정                          │   │
│  │ (Google과 동일)                     │   │
│  └─────────────────────────────────────┘   │
│                                              │
│  설정 목록 (선택사항)                        │
│  ┌─────────────────────────────────────┐   │
│  │ Provider | Client ID | 활성화 | 작업 │   │
│  │ ─────────────────────────────────── │   │
│  │ Google   | 123***   | 활성   | 수정  │   │
│  │ Kakao    | 456***   | 비활성 | 수정  │   │
│  │ Naver    | 789***   | 활성   | 수정  │   │
│  └─────────────────────────────────────┘   │
│                                              │
├──────────────────────────────────────────────┤
│  Footer                                      │
│  © 2026 Social Auth. All rights reserved.   │
└──────────────────────────────────────────────┘
```

### 5.3 컴포넌트 목록

#### Provider 섹션 (Google/Kakao/Naver × 3)

| 컴포넌트 | 설명 | 필드 |
|---------|------|------|
| **헤더** | "[Provider] 설정" | 텍스트 |
| **토글** | 활성화/비활성화 | Boolean |
| **Client ID 필드** | 입력 | Text (필수) |
| **Client Secret 필드** | 입력 | Text (필수) |
| **Redirect URI 필드** | 입력 | URL (필수) |
| **저장 버튼** | 설정 저장 | Primary 버튼 |
| **취소 버튼** | 변경 취소 | Secondary 버튼 |

#### 설정 목록 테이블 (선택사항)

| 컬럼 | 설명 |
|------|------|
| Provider | Google/Kakao/Naver |
| Client ID | 일부 마스킹 (처음 10자만) |
| 활성화 | Badge (활성/비활성) |
| 생성일 | YYYY-MM-DD |
| 수정일 | YYYY-MM-DD |
| 작업 | 수정/삭제 버튼 |

### 5.4 입력 검증 (클라이언트)

```javascript
// 필수 필드 확인
- Client ID: 최소 10글자
- Client Secret: 최소 10글자
- Redirect URI: 유효한 URL 형식

// 실시간 검증
- 입력 시 유효성 표시
- 필드 위에 에러 메시지 표시
```

### 5.5 서버 응답 처리

#### 성공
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

#### 실패
```json
{
  "success": false,
  "error": "ERR_VALIDATION_001",
  "message": "client_id는 최소 10글자 이상이어야 합니다"
}
```

### 5.6 EJS 코드 구조

```html
<!-- views/admin/config.ejs -->
<div class="admin-container">
  <div class="settings-header">
    <h2>설정 관리</h2>
    <p>OAuth 설정을 추가하고 관리합니다.</p>
  </div>
  
  <% ['google', 'kakao', 'naver'].forEach(provider => { %>
    <div class="provider-section">
      <div class="provider-header">
        <img class="provider-icon" src="/icons/<%= provider %>.svg" />
        <h3><%= provider === 'kakao' ? '카카오' : provider.charAt(0).toUpperCase() + provider.slice(1) %> 설정</h3>
      </div>
      
      <form class="provider-form" data-provider="<%= provider %>">
        <div class="form-group">
          <label>활성화</label>
          <input 
            type="checkbox" 
            name="is_active" 
            id="<%= provider %>_active"
            class="toggle"
          />
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label for="<%= provider %>_client_id">Client ID</label>
            <input 
              type="text" 
              id="<%= provider %>_client_id"
              name="client_id"
              placeholder="최소 10글자"
              required
            />
            <small class="error-message"></small>
          </div>
          
          <div class="form-group">
            <label for="<%= provider %>_client_secret">Client Secret</label>
            <input 
              type="password" 
              id="<%= provider %>_client_secret"
              name="client_secret"
              placeholder="최소 10글자"
              required
            />
            <small class="error-message"></small>
          </div>
        </div>
        
        <div class="form-group">
          <label for="<%= provider %>_redirect_uri">Redirect URI</label>
          <input 
            type="url" 
            id="<%= provider %>_redirect_uri"
            name="redirect_uri"
            placeholder="https://example.com/oauth/callback"
            required
          />
          <small class="error-message"></small>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="button-primary">저장</button>
          <button type="reset" class="button-secondary">취소</button>
        </div>
      </form>
    </div>
  <% }) %>
</div>

<script>
  // 폼 제출 처리
  document.querySelectorAll('.provider-form').forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const provider = form.dataset.provider;
      const data = new FormData(form);
      
      try {
        const response = await fetch('/admin/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider,
            client_id: data.get('client_id'),
            client_secret: data.get('client_secret'),
            redirect_uri: data.get('redirect_uri'),
            is_active: form.querySelector('input[name="is_active"]').checked
          })
        });
        
        const result = await response.json();
        
        if (result.success) {
          alert('설정이 저장되었습니다');
          location.reload();
        } else {
          alert('오류: ' + result.message);
        }
      } catch (error) {
        alert('저장 실패: ' + error.message);
      }
    });
  });
</script>
```

---

## 6. 화면 전환 흐름도 (상태 다이어그램)

```
┌────────────────────────────────────────────────────┐
│                메인 페이지 (/)                      │
│          [로그인하러 가기] 또는                     │
│       [반갑습니다, [이름]님] + [로그아웃]          │
└────────────┬─────────────────────────────┬─────────┘
             │                             │
     [로그인하러 가기] 클릭            [로그아웃] 클릭
             │                             │
             v                             v
    ┌──────────────────┐         ┌──────────────────┐
    │  로그인 페이지   │         │ /logout 처리     │
    │   (/login)       │         │ (세션 삭제)      │
    │                  │         └──────────────────┘
    │ [Google]         │                │
    │ [Kakao]          │                │
    │ [Naver]          │                v
    └──────┬───────────┘         메인 페이지로 리다이렉트
           │
     [Google/Kakao/Naver] 클릭
           │
           v
    ┌──────────────────────────┐
    │ OAuth Provider 페이지    │
    │ (Google/Kakao/Naver)     │
    │ 사용자 인증 및 권한 부여  │
    └──────┬───────────────────┘
           │
     사용자 인증 완료
           │
           v
    ┌──────────────────────────┐
    │ /oauth/callback          │
    │ (state 검증, PKCE 검증)  │
    │ (토큰 요청, 사용자 정보) │
    │ (세션 생성)              │
    └──────┬───────────────────┘
           │
           v
      메인 페이지로 리다이렉트
      (로그인 상태 반영)
```

---

## 7. OAuth 플로우 흐름도

```
┌─────────────────────────────────────────────────────────────┐
│ User             App              OAuth Provider            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. [로그인 버튼 클릭]                                      │
│  ────────────────────────→                                 │
│                        GET /oauth/auth/google               │
│                        (생성: state, code_verifier)        │
│                                                             │
│  2. ────────────────────────────────────────────────→      │
│     OAuth 로그인 페이지 리다이렉트                          │
│     (authorization URL 포함 code_challenge)               │
│                                                             │
│     사용자 인증                                            │
│  3. ───(로그인 & 권한 부여)───→                            │
│                                                             │
│  4. ←────────────────────────────────────────────────      │
│     리다이렉트 (authorization_code + state)                │
│                                                             │
│                        GET /oauth/callback?code=...&state=..│
│                        (state 검증)                        │
│                                                             │
│  5.                 ────(PKCE 검증)────→                  │
│                     POST /token                            │
│                     (code + code_verifier)                 │
│                                                             │
│  6.                 ←────────────────────                  │
│                     access_token, id_token                 │
│                                                             │
│  7.                 ────(토큰 검증)────→                  │
│                     GET /userinfo                          │
│                                                             │
│  8.                 ←────────────────────                  │
│                     사용자 정보 (email, name, sub)         │
│                                                             │
│                        (DB 저장, 세션 생성)                │
│                                                             │
│  9. ←────────────────────────────────────────────────      │
│     302 리다이렉트: /                                       │
│     Set-Cookie: session_id=...                            │
│                                                             │
│  10. [메인 페이지]                                         │
│  ────────────────────────→                                │
│                        (로그인 상태 반영)                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. 에러 처리 흐름

### 8.1 로그인 에러

```
사용자가 OAuth 인증 거부
  ↓
OAuth Provider에서 에러 콜백
  ↓
/oauth/callback에서 error 파라미터 감지
  ↓
로그인 페이지로 리다이렉트
  ↓
에러 메시지 표시:
"Google 인증에 실패했습니다. 다시 시도해주세요."
```

### 8.2 State 검증 실패

```
CSRF 공격으로 의심되는 요청
  ↓
/oauth/callback에서 state 검증 실패
  ↓
HTTP 400 Bad Request
  ↓
에러 메시지:
"보안 검증 실패. 다시 로그인해주세요."
```

### 8.3 관리자 설정 에러

```
클라이언트 입력 검증 실패
  ↓
클라이언트: 알림 메시지
"client_id는 최소 10글자 이상이어야 합니다"

↓ (또는)

서버 검증 실패
  ↓
JSON 응답: { success: false, message: "..." }
  ↓
JavaScript로 에러 메시지 표시
```

---

## 9. 반응형 레이아웃

### 9.1 데스크톱 (1024px+)

```
로그인 페이지:
┌─────────────────────────────┐
│  Header                     │
├─────────────────────────────┤
│                             │
│      (중앙 배치)            │
│  ┌─────────────────────┐   │
│  │  소셜 로그인        │   │
│  │                     │   │
│  │ [Google] [Kakao]   │   │
│  │ [Naver]            │   │
│  │                     │   │
│  │ ← 메인으로         │   │
│  └─────────────────────┘   │
│                             │
├─────────────────────────────┤
│  Footer                     │
└─────────────────────────────┘
```

### 9.2 모바일 (480px 이하)

```
┌────────────────────┐
│  Header            │
├────────────────────┤
│                    │
│   소셜 로그인      │
│                    │
│ ┌────────────────┐ │
│ │ [Google]       │ │
│ └────────────────┘ │
│                    │
│ ┌────────────────┐ │
│ │ [Kakao]        │ │
│ └────────────────┘ │
│                    │
│ ┌────────────────┐ │
│ │ [Naver]        │ │
│ └────────────────┘ │
│                    │
│ ← 메인으로        │
│                    │
├────────────────────┤
│  Footer            │
└────────────────────┘
```

---

## 10. 접근성 고려사항

### 10.1 포커스 관리

```html
<!-- 로그인 페이지에서 포커스 순서 -->
1. Google 버튼 (자동 포커스)
2. Kakao 버튼
3. Naver 버튼
4. 뒤로가기 링크
```

### 10.2 ARIA 라벨

```html
<button aria-label="Google 계정으로 로그인">
  <img src="google.svg" alt="Google" />
  Google
</button>
```

### 10.3 색상 대비

- 모든 텍스트: 4.5:1 이상 (WCAG AA)
- 버튼 텍스트: 4.5:1 이상

---

## 11. 다음 단계

- **07-coding-convention.md**: 구현 코딩 규칙
- **08-tasks.md** (향후): TDD 기반 개발 태스크
- **구현**: EJS 템플릿 작성 및 스타일 적용
