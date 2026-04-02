// @TASK P1-T8 - 뷰 렌더링 및 로그아웃 컨트롤러
// @SPEC docs/planning/02-trd.md#세션-관리

import { Request, Response, NextFunction } from 'express';
import { UserRepository } from '../repositories/user.repository';
import { ConfigService } from '../services/config.service';

const ALL_PROVIDERS = ['google', 'kakao', 'naver'] as const;

export class UserController {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly configService: ConfigService
  ) {}

  /**
   * GET /
   * 홈 페이지 렌더링
   * - 로그인 상태: 사용자 프로필 표시
   * - 미로그인 상태: CTA 표시
   */
  getHome = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = req.session;

      if (!userId) {
        res.render('index', { user: null });
        return;
      }

      const user = await this.userRepository.findById(userId);
      if (!user) {
        // 세션에 userId가 있지만 DB에 없는 경우 세션 정리
        req.session.destroy(() => {
          res.render('index', { user: null });
        });
        return;
      }

      res.render('index', { user });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /login
   * 로그인 페이지 렌더링 (소셜 버튼 목록)
   * - 이미 로그인된 경우 홈으로 리다이렉트
   */
  getLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // 이미 로그인된 경우 홈으로 리다이렉트
      if (req.session.userId) {
        res.redirect('/');
        return;
      }

      const configs = await this.configService.getAllConfigs();

      // 3개 provider 모두 표시 (DB에 없으면 비활성 처리)
      const providers = ALL_PROVIDERS.map((provider) => {
        const config = configs.find((c) => c.provider === provider);
        return {
          provider,
          isActive: config ? Boolean(config.isActive) : false,
        };
      });

      res.render('login', { providers });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /logout
   * 세션 삭제 후 홈으로 리다이렉트
   */
  logout = (req: Request, res: Response, next: NextFunction): void => {
    req.session.destroy((err) => {
      if (err) {
        next(err);
        return;
      }
      // 쿠키 만료 처리
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  };
}
