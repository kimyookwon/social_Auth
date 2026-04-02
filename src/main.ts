// @TASK P0-T3, P1-T8 - Express 앱 기본 구조, 라우트 등록
// @SPEC docs/planning/02-trd.md#서버-설정
/// <reference path="./types/express-session.d.ts" />

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { sessionConfig } from './config/session';
import { errorMiddleware } from './middleware/error.middleware';
import { env } from './config/environment';

// DB 및 Repository
import db from '../db';
import { ConfigRepository } from './repositories/config.repository';
import { UserRepository } from './repositories/user.repository';

// Service
import { ConfigService } from './services/config.service';
import { OAuthService } from './services/oauth.service';
import { KakaoOAuthService } from './services/kakao.oauth.service';
import { NaverOAuthService } from './services/naver.oauth.service';

// Router
import { createViewsRouter } from './routes/views';
import { createOAuthRouter } from './routes/oauth';
import { createAdminRouter } from './routes/admin';

const app = express();

// 뷰 엔진 설정
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../src/views'));

// 보안 미들웨어
app.use(helmet());
app.use(cors({ origin: env.NODE_ENV === 'development' ? '*' : false }));

// 요청 파싱
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 로깅
app.use(morgan('dev'));

// 정적 파일
app.use(express.static(path.join(__dirname, '../src/public')));

// 세션
app.use(sessionConfig);

// 의존성 구성 (DI)
const configRepository = new ConfigRepository(db);
const userRepository = new UserRepository(db);
const configService = new ConfigService(configRepository);
const oauthService = new OAuthService(configService, userRepository);
const kakaoOAuthService = new KakaoOAuthService(configService, userRepository);
const naverOAuthService = new NaverOAuthService(configService, userRepository);

// 헬스 체크
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', env: env.NODE_ENV });
});

// 라우트 등록
app.use('/', createViewsRouter(userRepository, configService));
app.use('/oauth', createOAuthRouter(oauthService, kakaoOAuthService, naverOAuthService));
app.use('/admin', createAdminRouter(configRepository));

// 에러 처리 (반드시 마지막)
app.use(errorMiddleware);

app.listen(env.PORT, () => {
  console.log(`Server running on :${env.PORT}`);
});

export default app;
