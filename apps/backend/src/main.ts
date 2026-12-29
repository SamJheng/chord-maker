import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AI_JSON_BODY_LIMIT } from 'shared';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  // 使用 pino logger 取代 NestJS 內建 logger
  app.useLogger(app.get(Logger));

  app.setGlobalPrefix('api');
  // Sized from AI attachment limits so allowed base64 uploads are not rejected with 413
  app.useBodyParser('json', { limit: AI_JSON_BODY_LIMIT });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const port = process.env.PORT || 3000;
  await app.listen(port);
  app.get(Logger).log(`🚀 Application is running on: http://localhost:${port}/api`);
}

bootstrap();
