// @TASK P1-T2 - 설정 관련 타입 정의
// @SPEC docs/planning/02-trd.md#설정-관리

/** DB에서 조회한 설정 데이터 */
export interface ConfigData {
  id: number;
  provider: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 설정 입력 (생성/수정) */
export interface ConfigInput {
  provider: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  isActive?: boolean;
}

/** Repository 인터페이스 (의존성 역전 - P1-T1과 병렬 작업용) */
export interface IConfigRepository {
  findByProvider(provider: string): Promise<ConfigData | null>;
  findAll(): Promise<ConfigData[]>;
  upsert(data: ConfigInput): Promise<ConfigData>;
}
