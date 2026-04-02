// @TASK P0-T3 - Express 앱 기본 구조 및 미들웨어
// @SPEC docs/planning/02-trd.md#서버-설정

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { sessionConfig } from './config/session';
import { errorMiddleware } from './middleware/error.middleware';
import { env } from './config/environment';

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

// 헬스 체크
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', env: env.NODE_ENV });
});

// 루트 엔드포인트 (임시)
app.get('/', (_req, res) => {
  res.status(200).send('Social Auth Module');
});

// 에러 처리 (반드시 마지막)
app.use(errorMiddleware);

app.listen(env.PORT, () => {
  console.log(`Server running on :${env.PORT}`);
});

export default app;
