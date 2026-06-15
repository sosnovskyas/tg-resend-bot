import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';
import { DbService } from './db/db.service';
import { BotService } from './bot/bot.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const config = app.get(ConfigService);
  const db = app.get(DbService);
  const bot = app.get(BotService);

  config.init();
  await db.init(config.dbPath);

  if (config.getSession() && config.sourceChannels.length && config.destChannel) {
    await bot.start().catch(err => console.error('Bot start failed:', err.message));
  }

  app.useStaticAssets(join(process.cwd(), 'src', 'public'));

  await app.listen(config.port);
  console.log(`Web UI: http://localhost:${config.port}`);
}

bootstrap();
