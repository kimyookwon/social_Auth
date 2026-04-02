# 사용자 스토리
## 동적 소셜 로그인 모듈 (Social Auth)

**작성일**: 2026-04-02
**프로젝트명**: 동적 소셜 로그인 모듈 (Social Auth)

---

## 요약

사용자 중심의 요구사항 정의. 각 역할(관리자, 일반 사용자, 개발자)별 스토리, 수용 기준(Acceptance Criteria), 우선순위(MoSCoW 방식)를 명시합니다.

---

## 1. 관리자 (Administrator)

### US-ADM-001: OAuth 설정 등록
**우선순위**: MUST (필수)

```
As a 관리자
I want to 웹 UI에서 소셜 로그인 API 키(client_id, client_secret, redirect_uri)를 등록할 수 있다
So that 배포 없이 런타임 중에 OAuth 설정을 변경할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] `/admin/config` 페이지에 Google, Kakao, Naver 3개 섹션 표시
- [ ] 각 provider별 다음 필드 입력 가능:
  - [ ] client_id (필수, 최소 10글자)
  - [ ] client_secret (필수, 최소 10글자)
  - [ ] redirect_uri (필수, 유효한 URL 형식)
  - [ ] is_active (토글, 기본값: false)
- [ ] 저장 버튼 클릭 시 데이터베이스에 저장 (Upsert)
- [ ] 저장 성공 메시지 표시 ("설정이 저장되었습니다")
- [ ] 저장 실패 시 에러 메시지 표시
- [ ] 저장된 설정이 즉시 로그인 페이지에 반영됨

**태스크**: ADM-001-F, ADM-001-B, ADM-001-T

---

### US-ADM-002: OAuth 설정 수정
**우선순위**: MUST (필수)

```
As a 관리자
I want to 이미 등록된 설정을 수정할 수 있다
So that 변경된 API 키를 빠르게 적용할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 기존 설정이 입력 필드에 미리 로드됨
- [ ] client_id, client_secret, redirect_uri 변경 가능
- [ ] is_active 토글로 provider 활성화/비활성화 가능
- [ ] 저장 클릭 시 데이터베이스 UPDATE
- [ ] 변경 이력이 created_at, updated_at에 기록됨
- [ ] 변경 후 즉시 로그인 페이지에 반영됨

**태스크**: ADM-002-F, ADM-002-B, ADM-002-T

---

### US-ADM-003: 설정 목록 조회
**우선순위**: MUST (필수)

```
As a 관리자
I want to 현재 등록된 모든 소셜 로그인 설정을 한눈에 볼 수 있다
So that 어떤 provider가 활성화되어 있는지 확인할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] `/admin/config` 페이지에 설정 목록 테이블 표시
- [ ] 테이블 컬럼: Provider, Client ID (일부 마스킹), 활성화 여부, 생성일, 수정일, 작업(수정/삭제)
- [ ] Client Secret은 표시하지 않음 (보안)
- [ ] 활성화된 provider만 로그인 페이지에 노출
- [ ] 비활성화된 provider는 관리자 페이지에는 보이지만 로그인 페이지에 미표시

**태스크**: ADM-003-F, ADM-003-B

---

### US-ADM-004: 설정 삭제
**우선순위**: SHOULD (권장)

```
As a 관리자
I want to 더 이상 사용하지 않는 OAuth 설정을 삭제할 수 있다
So that 사용하지 않는 설정을 정리할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 설정 목록의 "삭제" 버튼으로 제거 가능
- [ ] 삭제 확인 모달 표시
- [ ] 삭제 후 목록에서 제거됨
- [ ] 데이터베이스에서 완전히 삭제됨

**태스크**: ADM-004-F, ADM-004-B

---

## 2. 일반 사용자 (End User)

### US-USR-001: Google로 로그인
**우선순위**: MUST (필수)

```
As a 사용자
I want to 로그인 페이지에서 "Google 로그인" 버튼을 클릭하여 인증할 수 있다
So that 간편하게 서비스에 접근할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 로그인 페이지(`/login`)에 Google 버튼 표시
- [ ] Google 버튼 클릭 시 Google OAuth 로그인 페이지로 리다이렉트
- [ ] 사용자가 Google 계정으로 인증 후 돌아옴
- [ ] 사용자 정보(email, name, provider_id) 저장
- [ ] 세션 생성 후 홈페이지(`/`)로 리다이렉트
- [ ] 로그인 상태가 유지됨 (쿠키 기반)

**태스크**: USR-001-F, USR-001-B, USR-001-T

---

### US-USR-002: Kakao로 로그인
**우선순위**: MUST (필수)

```
As a 사용자
I want to 로그인 페이지에서 "카카오 로그인" 버튼을 클릭하여 인증할 수 있다
So that 편리하게 서비스를 이용할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 로그인 페이지에 Kakao 버튼 표시
- [ ] Kakao 버튼 클릭 시 Kakao OAuth 로그인 페이지로 리다이렉트
- [ ] 카카오 계정으로 인증 후 돌아옴
- [ ] 사용자 정보(email, name, provider_id) 저장
- [ ] 세션 생성 후 홈페이지로 리다이렉트
- [ ] 로그인 상태가 유지됨

**태스크**: USR-002-F, USR-002-B, USR-002-T

---

### US-USR-003: Naver로 로그인
**우선순위**: MUST (필수)

```
As a 사용자
I want to 로그인 페이지에서 "네이버 로그인" 버튼을 클릭하여 인증할 수 있다
So that 네이버 계정으로 편하게 접근할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 로그인 페이지에 Naver 버튼 표시
- [ ] Naver 버튼 클릭 시 Naver OAuth 로그인 페이지로 리다이렉트
- [ ] 네이버 계정으로 인증 후 돌아옴
- [ ] 사용자 정보(email, name, provider_id) 저장
- [ ] 세션 생성 후 홈페이지로 리다이렉트
- [ ] 로그인 상태가 유지됨

**태스크**: USR-003-F, USR-003-B, USR-003-T

---

### US-USR-004: 메인 페이지 접근
**우선순위**: MUST (필수)

```
As a 사용자
I want to 홈페이지에서 "2026 소셜 로그인 시스템" 타이틀과 로그인 버튼을 볼 수 있다
So that 어떤 서비스인지 이해하고 로그인할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 홈페이지(`/`)에 타이틀 문구 "2026 소셜 로그인 시스템" 표시
- [ ] "로그인하러 가기" CTA 버튼 표시
- [ ] 로그인되지 않은 상태에서만 로그인 버튼 표시
- [ ] 로그인된 상태에서는 "반갑습니다, [이름]님" + "로그아웃" 버튼 표시
- [ ] 버튼 클릭 시 `/login` 페이지로 이동

**태스크**: USR-004-F, USR-004-T

---

### US-USR-005: 로그아웃
**우선순위**: MUST (필수)

```
As a 사용자
I want to 로그아웃 버튼을 클릭하여 세션을 종료할 수 있다
So that 다른 사용자가 내 계정으로 접근하지 못한다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 홈페이지에 "로그아웃" 버튼 표시 (로그인된 상태에서만)
- [ ] 로그아웃 버튼 클릭 시 세션 쿠키 삭제
- [ ] 로그아웃 후 홈페이지(`/`)로 리다이렉트
- [ ] 로그아웃 후 "로그인하러 가기" 버튼이 다시 표시됨
- [ ] 이전 로그인 정보는 브라우저에 남지 않음

**태스크**: USR-005-F, USR-005-B

---

### US-USR-006: 로그인 상태 유지
**우선순위**: MUST (필수)

```
As a 사용자
I want to 브라우저를 닫았다가 다시 열어도 로그인 상태가 유지되도록 하고 싶다
So that 매번 로그인할 필요가 없다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 세션 쿠키가 HttpOnly 플래그로 보호됨
- [ ] 세션 쿠키가 SameSite=Lax로 CSRF 방지
- [ ] 쿠키 유효 기간 설정 (예: 7일)
- [ ] 쿠키 만료 후 재로그인 필요
- [ ] 개인정보 보호 (세션 ID만 쿠키에 저장)

**태스크**: USR-006-B, USR-006-T

---

## 3. 개발자 (Developer)

### US-DEV-001: 모듈 통합 가이드
**우선순위**: MUST (필수)

```
As a 개발자
I want to 상세한 설명서를 통해 이 모듈을 내 프로젝트에 쉽게 통합할 수 있다
So that 새 프로젝트에서 소셜 로그인을 빠르게 구현할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] README.md에 설치 및 사용 방법 기록
- [ ] OAuth 2.1 + PKCE 플로우 설명
- [ ] 설정 파일(database, environment) 예시
- [ ] API 엔드포인트 문서화
- [ ] 에러 처리 패턴 설명
- [ ] 타입스크립트 타입 정의 제공

**태스크**: DEV-001-DOC

---

### US-DEV-002: TypeScript 타입 안정성
**우선순위**: MUST (필수)

```
As a 개발자
I want to 모든 코드가 타입 안전(any 타입 금지)하게 작성되기를 원한다
So that 컴파일 타임에 에러를 발견할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 모든 함수의 파라미터 타입 명시
- [ ] 모든 함수의 반환 타입 명시
- [ ] any 타입 사용 금지
- [ ] 데이터 모델 인터페이스 정의
- [ ] TypeScript strict 모드 활성화

**태스크**: DEV-002-ARCH

---

### US-DEV-003: 커스터마이징 확장성
**우선순위**: SHOULD (권장)

```
As a 개발자
I want to 새로운 OAuth provider를 추가할 때 기존 코드를 최소화하고 싶다
So that 유지보수와 확장이 쉽다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] Provider 추상화 클래스/인터페이스 설계
- [ ] Provider 등록 시스템 (팩토리 패턴)
- [ ] 새 provider 추가 가이드 (5단계 이내)
- [ ] 기존 코드 변경 최소화
- [ ] 테스트 케이스 템플릿 제공

**태스크**: DEV-003-ARCH

---

### US-DEV-004: 에러 처리 표준화
**우선순위**: MUST (필수)

```
As a 개발자
I want to 일관된 에러 처리 패턴을 사용하고 싶다
So that 디버깅과 모니터링이 쉽다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] 모든 에러가 구조화된 포맷으로 로깅됨
- [ ] 에러 코드 체계 정의 (예: ERR_OAUTH_001)
- [ ] 사용자 친화적 에러 메시지
- [ ] 개발자용 상세 에러 메시지
- [ ] 에러 추적 ID (request_id) 포함

**태스크**: DEV-004-B

---

### US-DEV-005: 보안 코딩 가이드
**우선순위**: MUST (필수)

```
As a 개발자
I want to 보안 코딩 가이드를 따라 구현하고 싶다
So that 보안 취약점을 사전에 방지할 수 있다
```

**수용 기준 (Acceptance Criteria)**:
- [ ] PKCE 구현 (code_verifier 길이 >43)
- [ ] state 파라미터 검증 (타임스탐프 포함)
- [ ] CSRF 토큰 검증
- [ ] XSS 방지 (EJS 템플릿 안전성)
- [ ] SQL Injection 방지 (Drizzle ORM 사용)
- [ ] 민감 정보 로깅 금지 (token, secret)

**태스크**: DEV-005-ARCH

---

## 4. 우선순위 매트릭스 (MoSCoW)

### MUST (필수 - Phase 1)
- [ ] US-ADM-001: OAuth 설정 등록
- [ ] US-ADM-002: OAuth 설정 수정
- [ ] US-ADM-003: 설정 목록 조회
- [ ] US-USR-001: Google로 로그인
- [ ] US-USR-002: Kakao로 로그인
- [ ] US-USR-003: Naver로 로그인
- [ ] US-USR-004: 메인 페이지 접근
- [ ] US-USR-005: 로그아웃
- [ ] US-USR-006: 로그인 상태 유지
- [ ] US-DEV-001: 모듈 통합 가이드
- [ ] US-DEV-002: TypeScript 타입 안정성
- [ ] US-DEV-004: 에러 처리 표준화
- [ ] US-DEV-005: 보안 코딩 가이드

### SHOULD (권장 - Phase 2)
- [ ] US-ADM-004: 설정 삭제
- [ ] US-DEV-003: 커스터마이징 확장성

### COULD (선택사항)
- (현재 없음)

### WONT (범위 외)
- 다중 인증 (MFA)
- 계정 연동
- 사용자 프로필 수정

---

## 5. 스토리 포인트 추정

| 스토리 | 복잡도 | 포인트 | 설명 |
|--------|--------|--------|------|
| US-ADM-001 | 중간 | 8 | 폼 + API + DB Upsert |
| US-ADM-002 | 낮음 | 5 | Upsert 로직 재사용 |
| US-ADM-003 | 낮음 | 3 | 조회 쿼리 + UI 테이블 |
| US-ADM-004 | 낮음 | 3 | DELETE 쿼리 + 확인 모달 |
| US-USR-001 | 높음 | 13 | OAuth 플로우 + PKCE |
| US-USR-002 | 높음 | 13 | OAuth 플로우 (재사용) |
| US-USR-003 | 높음 | 13 | OAuth 플로우 (재사용) |
| US-USR-004 | 낮음 | 2 | 정적 페이지 + 조건부 렌더링 |
| US-USR-005 | 중간 | 5 | 세션 삭제 + 리다이렉트 |
| US-USR-006 | 중간 | 8 | 쿠키 설정 + 보안 |
| US-DEV-001 | 낮음 | 5 | 문서 작성 |
| US-DEV-002 | 중간 | 8 | 타입 정의 + 검증 |
| US-DEV-003 | 중간 | 8 | 아키텍처 설계 |
| US-DEV-004 | 중간 | 5 | 에러 처리 구현 |
| US-DEV-005 | 중간 | 8 | 보안 검토 + 구현 |

**전체 포인트**: 119 포인트

---

## 6. 의존성 그래프

```
US-USR-004 (메인 페이지)
  ├─ 의존: 없음 (독립적)
  
US-USR-001/002/003 (로그인)
  ├─ 의존: US-ADM-001 (OAuth 설정이 필요)
  └─ 의존: US-USR-004와 병렬 가능
  
US-USR-005 (로그아웃)
  ├─ 의존: US-USR-006 (세션 관리 필요)
  
US-ADM-001/002/003/004 (관리자)
  ├─ 의존: 없음 (DB 스키마만 필요)
  
US-DEV-001/002/003/004/005 (개발자)
  ├─ 의존: 모든 기능 구현 후 수행
```

---

## 7. 다음 단계

- **03-features.md**: 각 스토리별 상세 기능 명세 작성
- **04-tech-stack.md**: 기술 스택 최종 확정
- **06-screens.md**: UI 와이어프레임 및 화면 흐름 설계
- **08-tasks.md**: TDD 기반 개발 태스크 정의
