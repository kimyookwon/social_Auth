// @TASK P1-T2 - 관리자 설정 컨트롤러
// @SPEC docs/planning/02-trd.md#관리자-설정-API
// @TEST tests/integration/admin.test.ts

import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '../services/config.service';
import { ConfigData, ConfigInput } from '../types/config.types';
import { z } from 'zod';

// 입력 검증 스키마 (Layer 1: API 진입점 검증)
const configInputSchema = z.object({
  provider: z.enum(['google', 'kakao', 'naver'], {
    errorMap: () => ({ message: 'provider는 google, kakao, naver 중 하나여야 합니다' }),
  }),
  clientId: z.string().min(10, 'clientId는 10자 이상이어야 합니다'),
  clientSecret: z.string().min(10, 'clientSecret은 10자 이상이어야 합니다'),
  redirectUri: z.string().url('올바른 URL 형식이어야 합니다'),
  isActive: z.coerce.boolean().optional().default(true),
});

/** clientSecret 마스킹 (앞 4자만 표시) */
function maskSecret(secret: string): string {
  if (secret.length <= 4) return '****';
  return secret.slice(0, 4) + '****';
}

/** 응답용 마스킹 처리 */
function maskConfigData(config: ConfigData): ConfigData & { clientSecretMasked: string } {
  return {
    ...config,
    clientSecret: maskSecret(config.clientSecret),
    clientSecretMasked: maskSecret(config.clientSecret),
  };
}

export class AdminController {
  constructor(private readonly configService: ConfigService) {}

  /**
   * GET /admin/config
   * 전체 설정 목록 조회 (clientSecret 마스킹)
   */
  getConfigs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const configs = await this.configService.getAllConfigs();
      const masked = configs.map(maskConfigData);
      res.status(200).json(masked);
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /admin/config
   * 설정 Upsert (Zod 검증 후 저장)
   */
  updateConfig = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = configInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'ValidationError',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const input: ConfigInput = parsed.data;
      const result = await this.configService.updateConfig(input);
      // clientSecret 마스킹 후 응답 (스펙: 응답에 평문 secret 포함 금지)
      res.status(200).json(maskConfigData(result));
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /admin/config/page
   * 관리자 설정 페이지 렌더링
   */
  renderConfigPage = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const configs = await this.configService.getAllConfigs();
      const masked = configs.map(maskConfigData);
      res.render('admin/config', { configs: masked });
    } catch (err) {
      next(err);
    }
  };
}
