// @TASK P1-T4 - RFC 7636 PKCE 구현 유틸리티
// @SPEC docs/planning/02-trd.md#PKCE
import crypto from 'crypto';

/**
 * RFC 7636 PKCE 구현 유틸리티
 * OAuth 2.0 Authorization Code Flow에서 PKCE 확장을 위한 함수들
 */

/**
 * code_verifier 생성 (128자, URL-safe Base64)
 * 96바이트 랜덤 데이터를 Base64URL 인코딩하여 128자 문자열 생성
 * RFC 7636 Section 4.1: 43-128자 범위의 고엔트로피 암호학적 랜덤 문자열
 */
export function generateCodeVerifier(): string {
  return crypto.randomBytes(96).toString('base64url');
}

/**
 * code_challenge 생성 (S256 method)
 * SHA256 해시 후 Base64URL 인코딩 (43자)
 * RFC 7636 Section 4.2: code_challenge = BASE64URL(SHA256(code_verifier))
 */
export function generateCodeChallenge(verifier: string): string {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

/**
 * CSRF 방지용 state 파라미터 생성 (32자)
 * 24바이트 랜덤 데이터를 Base64URL 인코딩하여 32자 문자열 생성
 */
export function generateState(): string {
  return crypto.randomBytes(24).toString('base64url');
}
