# 디자인 방향
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)
**디자인 철학**: 기업/비즈니스, 신뢰감, 안정감

---

## 요약

B2B 엔터프라이즈 환경을 대상으로 한 **신뢰감 있고 안정적인** 디자인입니다. 라이트모드 배경에 파란색 강조색을 사용하여 기술 회사의 프로페셔널함을 표현합니다. 모든 UI는 EJS 템플릿 + 인라인 CSS로 구성되어 있습니다.

---

## 1. 색상 팔레트

### 1.1 기본 색상

| 용도 | 색상 | HEX | RGB | 사용처 |
|------|------|-----|-----|--------|
| **배경** | 라이트 블루 | #F8FAFC | rgb(248, 250, 252) | 페이지 배경 |
| **강조** | 프라이머리 블루 | #3B82F6 | rgb(59, 130, 246) | 버튼, 링크, 활성 상태 |
| **텍스트 주** | 다크 그레이 | #1F2937 | rgb(31, 41, 55) | 본문 텍스트 |
| **텍스트 보조** | 미디엄 그레이 | #6B7280 | rgb(107, 114, 128) | 부제목, 라벨 |
| **테두리** | 라이트 그레이 | #E5E7EB | rgb(229, 231, 235) | 입력 필드 테두리 |
| **배경 2차** | 화이트 | #FFFFFF | rgb(255, 255, 255) | 카드, 모달 |

### 1.2 의미별 색상

| 의미 | 색상 | HEX | 사용처 |
|------|------|-----|--------|
| **성공** | 녹색 | #10B981 | 저장 성공, 활성화 |
| **경고** | 주황색 | #F59E0B | 주의 필요, 변경 예정 |
| **에러** | 빨강색 | #EF4444 | 오류 메시지, 삭제 |
| **정보** | 파랑색 | #3B82F6 | 정보 메시지, 팁 |

### 1.3 색상 사용 규칙

```css
/* 기본 변수 */
--color-bg-primary: #F8FAFC;    /* 페이지 배경 */
--color-bg-secondary: #FFFFFF;  /* 카드/모달 배경 */
--color-text-primary: #1F2937;  /* 주 텍스트 */
--color-text-secondary: #6B7280;/* 보조 텍스트 */
--color-border: #E5E7EB;        /* 테두리 */
--color-accent: #3B82F6;        /* 강조 색상 */
--color-success: #10B981;       /* 성공 */
--color-error: #EF4444;         /* 에러 */
--color-warning: #F59E0B;       /* 경고 */
```

---

## 2. 타이포그래피

### 2.1 폰트 선택

| 용도 | 폰트 | 폴백 |
|------|------|------|
| **제목/헤더** | Inter (300, 400, 600, 700) | -apple-system, BlinkMacSystemFont, segoe-ui |
| **본문/UI** | Inter (400, 500) | -apple-system, BlinkMacSystemFont, segoe-ui |
| **한글** | Noto Sans KR (400, 500, 700) | 시스템 폰트 |

### 2.2 폰트 스택

```css
font-family: 'Inter', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
```

### 2.3 텍스트 스타일

#### 헤더 1 (H1)
```css
font-size: 32px;      /* 2rem */
font-weight: 700;
line-height: 1.2;
letter-spacing: -0.02em;
color: #1F2937;
```

#### 헤더 2 (H2)
```css
font-size: 24px;      /* 1.5rem */
font-weight: 600;
line-height: 1.3;
color: #1F2937;
```

#### 헤더 3 (H3)
```css
font-size: 18px;      /* 1.125rem */
font-weight: 600;
line-height: 1.4;
color: #1F2937;
```

#### 본문 (Body)
```css
font-size: 16px;      /* 1rem */
font-weight: 400;
line-height: 1.5;
color: #1F2937;
```

#### 라벨 (Label)
```css
font-size: 14px;      /* 0.875rem */
font-weight: 500;
line-height: 1.4;
color: #6B7280;
text-transform: uppercase;
letter-spacing: 0.05em;
```

#### 작은 텍스트 (Small)
```css
font-size: 12px;      /* 0.75rem */
font-weight: 400;
line-height: 1.4;
color: #6B7280;
```

---

## 3. 컴포넌트 스타일 가이드

### 3.1 버튼 (Button)

#### 기본 버튼 (Primary)
```css
/* 스타일 */
background-color: #3B82F6;
color: #FFFFFF;
border: none;
border-radius: 8px;
padding: 12px 24px;
font-size: 14px;
font-weight: 500;
cursor: pointer;
transition: all 0.3s ease;
box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);

/* 호버 */
&:hover {
  background-color: #2563EB;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

/* 포커스 */
&:focus {
  outline: 2px solid #3B82F6;
  outline-offset: 2px;
}

/* 비활성 */
&:disabled {
  background-color: #D1D5DB;
  color: #9CA3AF;
  cursor: not-allowed;
  box-shadow: none;
}
```

#### 보조 버튼 (Secondary)
```css
background-color: transparent;
color: #3B82F6;
border: 2px solid #3B82F6;
border-radius: 8px;
padding: 10px 22px;
font-size: 14px;
font-weight: 500;
cursor: pointer;
transition: all 0.3s ease;

&:hover {
  background-color: #EFF6FF;
  border-color: #2563EB;
  color: #2563EB;
}

&:focus {
  outline: 2px solid #3B82F6;
  outline-offset: 2px;
}
```

#### 위험 버튼 (Danger)
```css
background-color: #EF4444;
color: #FFFFFF;
border: none;
border-radius: 8px;
padding: 12px 24px;
font-size: 14px;
font-weight: 500;
cursor: pointer;
transition: all 0.3s ease;

&:hover {
  background-color: #DC2626;
}

&:focus {
  outline: 2px solid #EF4444;
  outline-offset: 2px;
}
```

### 3.2 입력 필드 (Input)

#### 텍스트 입력
```css
width: 100%;
max-width: 100%;
padding: 12px 16px;
font-size: 14px;
font-family: inherit;
background-color: #FFFFFF;
border: 1px solid #E5E7EB;
border-radius: 8px;
transition: all 0.3s ease;

/* 포커스 */
&:focus {
  outline: none;
  border-color: #3B82F6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* 에러 상태 */
&.error {
  border-color: #EF4444;
  background-color: #FEF2F2;
}

&.error:focus {
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

/* 비활성 */
&:disabled {
  background-color: #F3F4F6;
  color: #9CA3AF;
  cursor: not-allowed;
}

/* 플레이스홀더 */
&::placeholder {
  color: #9CA3AF;
}
```

### 3.3 폼 그룹 (Form Group)

```css
.form-group {
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
}

.form-group > label {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #6B7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.form-group > input,
.form-group > textarea {
  /* 위의 Input 스타일 적용 */
}

.form-group > small {
  margin-top: 4px;
  font-size: 12px;
  color: #9CA3AF;
}

.form-group.error > small {
  color: #EF4444;
  font-weight: 500;
}
```

### 3.4 카드 (Card)

```css
.card {
  background-color: #FFFFFF;
  border: 1px solid #E5E7EB;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.card:hover {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  border-color: #D1D5DB;
}

/* 카드 헤더 */
.card-header {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #E5E7EB;
}

.card-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #1F2937;
}

/* 카드 바디 */
.card-body {
  margin-bottom: 16px;
}

/* 카드 푸터 */
.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #E5E7EB;
}
```

### 3.5 테이블 (Table)

```css
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: #1F2937;
}

thead {
  background-color: #F9FAFB;
  border-bottom: 2px solid #E5E7EB;
}

th {
  padding: 12px 16px;
  font-weight: 600;
  text-align: left;
  color: #6B7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 12px;
}

td {
  padding: 12px 16px;
  border-bottom: 1px solid #E5E7EB;
  vertical-align: middle;
}

tbody tr:hover {
  background-color: #F9FAFB;
}

tbody tr:last-child td {
  border-bottom: none;
}
```

### 3.6 배지 (Badge)

#### 활성
```css
display: inline-block;
padding: 4px 12px;
background-color: #DBEAFE;
color: #1E40AF;
border-radius: 12px;
font-size: 12px;
font-weight: 500;
```

#### 비활성
```css
display: inline-block;
padding: 4px 12px;
background-color: #F3F4F6;
color: #6B7280;
border-radius: 12px;
font-size: 12px;
font-weight: 500;
```

#### 에러
```css
display: inline-block;
padding: 4px 12px;
background-color: #FEE2E2;
color: #991B1B;
border-radius: 12px;
font-size: 12px;
font-weight: 500;
```

### 3.7 알림 (Alert)

#### 성공
```css
.alert-success {
  background-color: #F0FDF4;
  border-left: 4px solid #10B981;
  padding: 12px 16px;
  border-radius: 8px;
  color: #065F46;
  font-size: 14px;
  margin-bottom: 16px;
}
```

#### 에러
```css
.alert-error {
  background-color: #FEF2F2;
  border-left: 4px solid #EF4444;
  padding: 12px 16px;
  border-radius: 8px;
  color: #991B1B;
  font-size: 14px;
  margin-bottom: 16px;
}
```

#### 정보
```css
.alert-info {
  background-color: #EFF6FF;
  border-left: 4px solid #3B82F6;
  padding: 12px 16px;
  border-radius: 8px;
  color: #1E40AF;
  font-size: 14px;
  margin-bottom: 16px;
}
```

### 3.8 모달 (Modal)

```css
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.modal {
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 0 20px 25px rgba(0, 0, 0, 0.15);
  max-width: 500px;
  width: 90%;
  animation: slideUp 0.3s ease;
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid #E5E7EB;
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1F2937;
}

.modal-body {
  padding: 24px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #E5E7EB;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
```

---

## 4. 레이아웃 시스템

### 4.1 그리드 시스템

```css
/* 1200px 기준 */
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 16px;
}

/* 반응형 */
@media (max-width: 768px) {
  .container {
    padding: 0 16px;
  }
}

@media (max-width: 480px) {
  .container {
    padding: 0 12px;
  }
}
```

### 4.2 간격 (Spacing)

```css
/* 기본 간격 단위: 4px */
--spacing-xs: 4px;
--spacing-sm: 8px;
--spacing-md: 16px;
--spacing-lg: 24px;
--spacing-xl: 32px;
--spacing-2xl: 48px;
--spacing-3xl: 64px;
```

---

## 5. EJS 템플릿 CSS 통합

### 5.1 기본 레이아웃 구조

```html
<!-- views/layout.ejs -->
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><%= title %> | 소셜 로그인</title>
  
  <!-- 폰트 로드 -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
  
  <!-- 스타일 -->
  <style>
    /* 전역 스타일 */
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      background-color: #F8FAFC;
      color: #1F2937;
      font-family: 'Inter', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      line-height: 1.5;
    }
    
    /* 헤더 */
    header {
      background-color: #FFFFFF;
      border-bottom: 1px solid #E5E7EB;
      padding: 16px 0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    }
    
    header .container {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    header h1 {
      font-size: 24px;
      font-weight: 700;
      color: #3B82F6;
    }
    
    /* 메인 콘텐츠 */
    main {
      padding: 48px 0;
      min-height: calc(100vh - 120px);
    }
    
    /* 푸터 */
    footer {
      background-color: #FFFFFF;
      border-top: 1px solid #E5E7EB;
      padding: 24px 0;
      text-align: center;
      color: #6B7280;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <header>
    <div class="container">
      <h1>Social Auth</h1>
      <nav>
        <!-- 네비게이션 -->
      </nav>
    </div>
  </header>
  
  <main class="container">
    <%- body %>
  </main>
  
  <footer>
    <div class="container">
      <p>&copy; 2026 Social Auth Module. All rights reserved.</p>
    </div>
  </footer>
</body>
</html>
```

### 5.2 화면별 CSS

#### 로그인 페이지
```css
.login-container {
  max-width: 480px;
  margin: 0 auto;
  padding: 48px 16px;
}

.login-card {
  background-color: #FFFFFF;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.login-card h2 {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
  text-align: center;
  color: #1F2937;
}

.login-card p {
  font-size: 14px;
  color: #6B7280;
  text-align: center;
  margin-bottom: 32px;
}

.oauth-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.oauth-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 20px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  background-color: #FFFFFF;
  cursor: pointer;
  transition: all 0.3s ease;
}

.oauth-button:hover {
  background-color: #F9FAFB;
  border-color: #D1D5DB;
}

.oauth-button img {
  width: 20px;
  height: 20px;
}
```

#### 관리자 설정 페이지
```css
.admin-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 48px 16px;
}

.settings-header {
  margin-bottom: 32px;
}

.settings-header h2 {
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 8px;
}

.settings-header p {
  font-size: 14px;
  color: #6B7280;
}

.provider-section {
  background-color: #FFFFFF;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  border: 1px solid #E5E7EB;
}

.provider-section h3 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.provider-icon {
  width: 24px;
  height: 24px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
```

---

## 6. 반응형 디자인

### 6.1 미디어 쿼리 기준점

| 기기 | 너비 | 사용 |
|------|------|------|
| **데스크톱** | 1024px+ | 기본 (2열 레이아웃) |
| **태블릿** | 768px - 1023px | 1열 또는 2열 |
| **모바일** | 480px - 767px | 1열 (스택 레이아웃) |
| **소형 모바일** | < 480px | 1열, 최소 간격 |

### 6.2 반응형 규칙

```css
/* 데스크톱 (기본) */
.container {
  max-width: 1200px;
  padding: 0 24px;
}

/* 태블릿 */
@media (max-width: 1024px) {
  .container {
    max-width: 100%;
    padding: 0 20px;
  }
}

/* 모바일 */
@media (max-width: 768px) {
  .container {
    padding: 0 16px;
  }
  
  body {
    font-size: 15px;
  }
  
  h1 { font-size: 24px; }
  h2 { font-size: 20px; }
  h3 { font-size: 16px; }
}

/* 소형 모바일 */
@media (max-width: 480px) {
  .container {
    padding: 0 12px;
  }
  
  body {
    font-size: 14px;
  }
  
  h1 { font-size: 20px; }
  h2 { font-size: 18px; }
  h3 { font-size: 14px; }
}
```

---

## 7. 접근성 (Accessibility)

### 7.1 색상 대비

| 요소 | 배경 | 전경 | 대비비 |
|------|------|------|--------|
| 본문 텍스트 | #F8FAFC | #1F2937 | 11:1 ✓ |
| 버튼 텍스트 | #3B82F6 | #FFFFFF | 4.5:1 ✓ |
| 보조 텍스트 | #F8FAFC | #6B7280 | 7:1 ✓ |

### 7.2 포커스 상태

```css
/* 모든 대화형 요소에 포커스 표시 */
button:focus,
input:focus,
a:focus {
  outline: 2px solid #3B82F6;
  outline-offset: 2px;
}
```

### 7.3 ARIA 라벨

```html
<!-- 버튼 -->
<button aria-label="Google로 로그인">
  <img src="google.svg" alt="Google" />
  Google
</button>

<!-- 폼 -->
<label for="client_id">Client ID</label>
<input id="client_id" type="text" aria-required="true" />
```

---

## 8. 다크모드 (미래 계획)

```css
@media (prefers-color-scheme: dark) {
  body {
    background-color: #1F2937;
    color: #F3F4F6;
  }
  
  .card {
    background-color: #374151;
    border-color: #4B5563;
  }
  
  input {
    background-color: #4B5563;
    border-color: #6B7280;
    color: #F3F4F6;
  }
}
```

---

## 9. CSS 아키텍처

### 9.1 CSS 파일 구조

```
views/
├── layout.ejs           # 기본 레이아웃
├── index.ejs            # 메인 페이지 (인라인 CSS)
├── login.ejs            # 로그인 페이지 (인라인 CSS)
└── admin/
    ├── layout.ejs       # 관리자 레이아웃
    └── config.ejs       # 설정 페이지 (인라인 CSS)
```

### 9.2 CSS 전처리 (선택사항)

SCSS/SASS 사용 시:
```scss
// styles/variables.scss
$color-bg-primary: #F8FAFC;
$color-accent: #3B82F6;
$spacing-md: 16px;

// styles/components.scss
@import 'variables';

.button-primary {
  background-color: $color-accent;
  padding: $spacing-md;
}
```

---

## 10. 기업 가이드라인

### 10.1 브랜드 목소리

- **톤**: 전문적, 친절함, 신뢰감
- **언어**: 간결하고 명확한 설명
- **시각**: 미니멀, 모던, 안정적

### 10.2 일관성 체크리스트

- [ ] 모든 버튼이 동일한 스타일
- [ ] 모든 입력 필드가 동일한 높이/패딩
- [ ] 색상이 정의된 팔레트에서만 사용
- [ ] 폰트 크기가 정의된 스케일 준수
- [ ] 간격이 4px 배수

---

## 11. 다음 단계

- **06-screens.md**: 화면별 상세 레이아웃 및 와이어프레임
- **07-coding-convention.md**: EJS 템플릿 작성 규칙
- **구현**: 위의 CSS를 EJS 템플릿에 통합
