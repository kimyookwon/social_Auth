# 프로젝트 헌법 (Constitution)

## 문서 정보
- **프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)
- **작성일**: 2026-04-02
- **버전**: 1.0.0
- **상태**: 확정 (협상 불가)

---

## 1. 프로젝트 식별

### 프로젝트명
**동적 소셜 로그인 모듈 (Social Auth)**

### 목적
Express.js 기반 서버에서 Google, Kakao, Naver 소셜 로그인을 **동적으로 설정/관리**할 수 있는 모듈을 제공합니다. 관리자가 DB에서 클라이언트 ID/Secret을 설정하면 즉시 적용되며, 반복적인 배포 없이 소셜 로그인 제공자를 추가/변경할 수 있습니다.

### 핵심 가치
- 소셜 로그인 제공자를 하드코딩하지 않고 DB에서 관리
- OAuth 2.1 + PKCE를 통한 높은 보안 수준
- 기업/비즈니스 스타일의 깔끔한 UI
- TypeScript strict mode를 통한 타입 안정성

---

## 2. 확정된 기술 스택 (변경 금지)

### 런타임 및 언어
| 항목 | 선택 | 변경 가능 | 사유 |
|------|------|---------|------|
| Node.js | 20+ | ✗ 변경 불가 | LTS 안정성 |
| TypeScript | 5 | ✗ 변경 불가 | strict mode 필수 |

### 백엔드 프레임워크
| 항목 | 선택 | 변경 가능 | 사유 |
|------|------|---------|------|
| Express | 5 | ✗ 변경 불가 | 경량, OAuth 자유도 높음 |
| Drizzle ORM | - | ✗ 변경 불가 | 타입 안정성, SQL 직접 제어 |
| SQLite | (better-sqlite3) | ✗ 변경 불가 | 로컬 개발, 배포 단순화 |

### 세션 및 보안
| 항목 | 선택 | 변경 가능 | 사유 |
|-----|------|---------|------|
| express-session | 1.17+ | ✗ 변경 불가 | OAuth state 저장 필수 |
| helmet | 7+ | ✗ 변경 불가 | 보안 헤더 필수 |
| crypto (내장) | Node.js 내장 | ✗ 변경 불가 | PKCE 구현 |

### HTTP 및 검증
| 항목 | 선택 | 변경 가능 | 사유 |
|------|------|---------|------|
| axios | 1.6+ | ○ 변경 가능* | OAuth 콜백 처리 (fetch 대체 가능) |
| zod | 3+ | ✗ 변경 불가 | 입력값 검증 필수 |

*axios는 필요시 Node.js fetch로 대체 가능하지만, 현재는 axios 사용 권장

### 템플릿 엔진
| 항목 | 선택 | 변경 가능 | 사유 |
|------|------|---------|------|
| EJS | 3.1+ | ✗ 변경 불가 | 간단한 서버사이드 렌더링 |

### 테스트
| 항목 | 선택 | 변경 가능 | 사유 |
|------|------|---------|------|
| Vitest | - | ✗ 변경 불가 | TypeScript 네이티브 지원 |
| supertest | - | ✗ 변경 불가 | HTTP 테스트 필수 |

---

## 3. 디자인 원칙 (비협상)

### 디자인 방향
**기업/비즈니스 (Enterprise Light Mode)**

### 색상 토큰

| 목적 | 색상 | Hex | 용도 |
|------|------|-----|------|
| 배경색 | Slate 50 | #F8FAFC | 페이지 백그라운드 |
| 강조색 | Blue 500 | #3B82F6 | 버튼, 링크, 포커스 |
| 텍스트 | Slate 900 | #0F172A | 본문 텍스트 |
| 보조 텍스트 | Slate 600 | #475569 | 설명, 라벨 |
| 테두리 | Slate 200 | #E2E8F0 | 폼 입력, 구분선 |
| 성공 | Green 500 | #10B981 | 알림, 상태 표시 |
| 경고 | Amber 500 | #F59E0B | 주의 알림 |
| 에러 | Red 500 | #EF4444 | 에러 메시지 |

### 타이포그래피

| 용도 | 폰트 | 사이즈 | 가중치 |
|------|------|--------|--------|
| 제목 (H1) | Inter | 32px | 700 Bold |
| 제목 (H2) | Inter | 24px | 700 Bold |
| 본문 | Inter | 16px | 400 Regular |
| 라벨/보조 | Noto Sans KR | 14px | 400 Regular |
| 코드 | Courier New | 13px | 400 Regular |

### 스타일 가이드

1. **버튼**: 배경 파란색(#3B82F6), 흰색 텍스트, 12px 패딩, 4px 테두리반경
2. **입력 필드**: 테두리 Slate 200, 포커스 시 파란색 테두리, 8px 패딩
3. **카드**: 흰색 배경, 1px 테두리(Slate 200), 8px 테두리반경, 그림자 미적 사용
4. **반응형**: Mobile-first, 768px 이상에서 데스크톱 레이아웃

---

## 4. 코딩 원칙 (비협상)

### TypeScript 설정

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true
  }
}
```

**비협상 항목**:
- TypeScript strict mode 필수
- `any` 타입 사용 금지 (unknown 대체 가능)
- 모든 함수는 명시적 반환 타입 지정

### 코딩 스타일

| 항목 | 규칙 | 비협상 |
|------|------|--------|
| 들여쓰기 | 2칸 | ✓ |
| 줄 끝 | LF | ✓ |
| 세미콜론 | 필수 | ✓ |
| 따옴표 | 큰따옴표 (") | ○ |
| 변수 네이밍 | camelCase | ✓ |
| 상수 네이밍 | UPPER_SNAKE_CASE | ✓ |
| 클래스 네이밍 | PascalCase | ✓ |
| 파일 네이밍 | kebab-case.ts | ✓ |

### 환경 변수 관리

**비협상 규칙**:
- OAuth 키(client_id, client_secret)는 절대 코드에 하드코딩 금지
- 모든 민감한 정보는 환경 변수 또는 DB에서만 로드
- `.env` 파일은 `.gitignore`에 포함
- `.env.example`에 더미 값으로 필수 변수 문서화

### 에러 처리

**비협상 항목**:
- 커스텀 에러 클래스 사용 필수 (예: `AppError`, `OAuthError`, `ValidationError`)
- 모든 에러는 구조화된 형식으로 응답 (code, message, details)
- 예외를 무시하거나 console.log로 출력 금지 → 적절한 로깅 또는 throw

### 보안 관련 코딩

**PKCE 구현 (RFC 7636)**:
- code_verifier: 43-128자 랜덤 문자열 (기본 128자)
- code_challenge: SHA256(code_verifier)를 Base64URL로 인코딩
- 반드시 "S256" challenge_method 사용

**HttpOnly 쿠키 필수**:
```javascript
// ✓ 올바름
res.cookie('sessionId', token, {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production'
});

// ✗ 금지
res.cookie('sessionId', token); // httpOnly 없음
```

**state 파라미터 (CSRF 방지)**:
- OAuth 요청마다 고유한 state 생성
- state는 세션에 저장 후 콜백에서 검증
- state 검증 실패 시 요청 거부

---

## 5. 아키텍처 원칙 (비협상)

### 레이어드 아키텍처

```
HTTP Request
    ↓
[Route Layer] — 라우팅, 미들웨어 적용
    ↓
[Controller Layer] — 요청/응답 처리, DTO 변환
    ↓
[Service Layer] — 비즈니스 로직, 외부 API 호출
    ↓
[Repository Layer] — DB CRUD 작업
    ↓
[Database]
```

### 의존성 방향

**비협상 규칙**:
- 상위 → 하위 방향만 가능 (Route → Controller → Service → Repository)
- 역방향 의존성 금지 (Repository가 Service를 호출하면 안 됨)
- 모듈 간 순환 의존성 금지

**구체적 예**:
```typescript
// ✓ 올바름
Controller → Service로 의존 (상위 → 하위)

// ✗ 금지
Service → Controller로 의존 (하위 → 상위)
Service → Service 순환 의존 (A → B → A)
```

### 전역 변수 및 상태 관리

**비협상 규칙**:
- 전역 변수 사용 금지 (프로세스 전체에 영향)
- 설정값은 클래스 또는 의존성 주입으로 관리
- 캐싱이 필요한 경우 Map 또는 LRU 캐시로 구현, 반드시 TTL 설정

**금지 예**:
```typescript
// ✗ 금지
let globalConfig = {}; // 전역 변수

// ✓ 올바름
class ConfigService {
  private cache: Map<string, any> = new Map();
  // TTL 로직 포함
}
```

### DB 접근

**비협상 규칙**:
- DB 직접 접근은 Repository 레이어에서만 수행
- Service에서는 Repository 메서드 호출로만 데이터 접근
- ORM(Drizzle) 쿼리는 Repository 파일에만 포함

---

## 6. 보안 요구사항 (비협상)

### OAuth 2.1 준수

| 항목 | 요구사항 | 검증 방법 |
|------|---------|---------|
| PKCE | S256 필수 사용 | 콜백 시 code_verifier로 토큰 요청 |
| state | CSRF 방지 | 요청 state ≠ 세션 state → 거부 |
| redirect_uri | DB 저장된 값과 일치 | 콜백 처리 전 검증 |
| response_type | "code" 사용 | Implicit flow 금지 |

### HttpOnly + SameSite 쿠키

**비협상 설정**:
```javascript
{
  httpOnly: true,        // JavaScript 접근 불가 (XSS 방지)
  sameSite: 'lax',      // Cross-site 요청 중 POST만 포함 (CSRF 방지)
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7일
  secure: true          // HTTPS only (프로덕션)
}
```

### 보안 헤더 (Helmet)

**필수 헤더**:
```javascript
helmet({
  contentSecurityPolicy: true,    // XSS 방지
  frameguard: { action: 'deny' }, // Clickjacking 방지
  noSniff: true,                   // MIME sniffing 방지
  xssFilter: true                  // Legacy XSS 필터
})
```

### 입력 검증

**비협상 규칙**:
- 모든 사용자 입력은 Zod로 검증 필수
- 검증 실패 시 구조화된 에러 응답
- 에러 메시지는 공격자에게 정보 유출 금지 (예: "사용자 없음" → "인증 실패")

**검증 예**:
```typescript
const loginSchema = z.object({
  email: z.string().email('유효한 이메일 필요'),
  password: z.string().min(8, '8자 이상 필요')
});

// 사용
const result = loginSchema.safeParse(input);
if (!result.success) {
  throw new ValidationError(result.error);
}
```

### 로깅 및 모니터링

**비협상 규칙**:
- 모든 OAuth 시작/완료/실패 이벤트 로깅
- 민감한 정보(token, secret, password) 로그 금지
- 에러 로그에는 스택 트레이스 포함, 응답에는 미포함

---

## 7. 성능 및 확장성 원칙

### 캐싱 전략

| 데이터 | 캐시 위치 | TTL | 사유 |
|--------|----------|-----|------|
| social_configs | 메모리 Map | 5분 | 관리자 설정 변경 감지 |
| OAuth state | 세션 | 30분 | 보안, 타임아웃 방지 |
| 사용자 정보 | 세션 | 7일 | 성능 (DB 조회 감소) |

### DB 최적화

- 인덱스: `social_configs(provider)`, `users(provider, providerId)`
- 마이그레이션은 Drizzle 관리 (SQL 직접 작성 금지)

### 동시성

- express-session의 기본 메모리 저장소는 로컬 개발용
- 프로덕션에서는 Redis 또는 다른 세션 스토어 권장

---

## 8. 협상 불가 체크리스트

위 문서의 다음 항목은 **프로젝트 중단 수준의 협상 불가 사항**입니다:

- [ ] TypeScript strict mode
- [ ] `any` 타입 금지
- [ ] 환경 변수 하드코딩 금지
- [ ] PKCE (RFC 7636) 구현
- [ ] HttpOnly 쿠키 필수
- [ ] state 파라미터 검증 필수
- [ ] 레이어드 아키텍처 (Route → Controller → Service → Repository)
- [ ] 역방향 의존성 금지
- [ ] DB 직접 접근은 Repository에서만
- [ ] 커스텀 에러 클래스 사용
- [ ] Helmet 보안 헤더 필수
- [ ] Zod 입력 검증 필수

---

## 9. 다음 단계

1. 이 헌법을 프로젝트 전체 팀이 검토 → 서명
2. `docs/spec/spec.md`에서 기능 명세 확인
3. `docs/spec/plan.md`에서 아키텍처 상세 설계 검토
4. `docs/planning/06-tasks.md`에서 개발 태스크 시작

---

**상태**: 확정 (2026-04-02)  
**최종 검토자**: Architecture Lead  
**협상 가능성**: 0%
