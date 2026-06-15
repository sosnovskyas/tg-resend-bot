import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DbModule } from './db/db.module';
import { BotModule } from './bot/bot.module';
import { LoginModule } from './login/login.module';

@Module({
  imports: [ConfigModule, DbModule, BotModule, LoginModule],
})
export class AppModule {}
