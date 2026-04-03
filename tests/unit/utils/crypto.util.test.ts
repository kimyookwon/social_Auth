// @TASK P1-T4 - RFC 7636 PKCE 유틸리티 테스트
// @SPEC docs/planning/02-trd.md#PKCE
import crypto from 'crypto';
import {
  generateCodeVerifier,
  generateCodeChallenge,
  generateState,
} from '../../../src/utils/crypto.util';

// URL-safe Base64 문자 패턴 (RFC 7636: A-Z a-z 0-9 - _ )
const URL_SAFE_PATTERN = /^[A-Za-z0-9\-_]+$/;

describe('generateCodeVerifier', () => {
  it('128자 code_verifier를 생성해야 함', () => {
    const verifier = generateCodeVerifier();
    expect(verifier).toHaveLength(128);
  });

  it('URL-safe 문자만 포함해야 함 (A-Z a-z 0-9 - _)', () => {
    const verifier = generateCodeVerifier();
    expect(verifier).toMatch(URL_SAFE_PATTERN);
  });

  it('호출마다 다른 값을 생성해야 함 (고유성)', () => {
    const verifier1 = generateCodeVerifier();
    const verifier2 = generateCodeVerifier();
    expect(verifier1).not.toBe(verifier2);
  });

  it('RFC 7636: 43-128자 범위 내에 있어야 함', () => {
    const verifier = generateCodeVerifier();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier.length).toBeLessThanOrEqual(128);
  });
});

describe('generateCodeChallenge', () => {
  it('code_verifier로부터 SHA256 Base64URL 해시를 생성해야 함', () => {
    const verifier = generateCodeVerifier();
    const challenge = generateCodeChallenge(verifier);

    // Base64URL 형식이어야 함
    expect(challenge).toMatch(URL_SAFE_PATTERN);
    // SHA256 해시의 Base64URL 인코딩은 43자
    expect(challenge).toHaveLength(43);
  });

  it('같은 verifier → 같은 challenge (결정적)', () => {
    const verifier = generateCodeVerifier();
    const challenge1 = generateCodeChallenge(verifier);
    const challenge2 = generateCodeChallenge(verifier);
    expect(challenge1).toBe(challenge2);
  });

  it('다른 verifier → 다른 challenge', () => {
    const verifier1 = generateCodeVerifier();
    const verifier2 = generateCodeVerifier();
    const challenge1 = generateCodeChallenge(verifier1);
    const challenge2 = generateCodeChallenge(verifier2);
    expect(challenge1).not.toBe(challenge2);
  });

  it('RFC 7636 S256 검증: SHA256(verifier) === Base64URL.decode(challenge)', () => {
    const verifier = generateCodeVerifier();
    const challenge = generateCodeChallenge(verifier);

    // Node.js crypto로 직접 검증
    const expectedChallenge = crypto
      .createHash('sha256')
      .update(verifier)
      .digest('base64url');

    expect(challenge).toBe(expectedChallenge);
  });
});

describe('generateState', () => {
  it('32자 state를 생성해야 함', () => {
    const state = generateState();
    expect(state).toHaveLength(32);
  });

  it('호출마다 다른 값을 생성해야 함 (고유성)', () => {
    const state1 = generateState();
    const state2 = generateState();
    expect(state1).not.toBe(state2);
  });

  it('URL-safe 문자만 포함해야 함', () => {
    const state = generateState();
    expect(state).toMatch(URL_SAFE_PATTERN);
  });
});
