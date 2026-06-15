import { Body, Controller, Get, HttpException, HttpStatus, Patch, Post } from '@nestjs/common';
import { BotService } from './bot.service';
import { ConfigService } from '../config/config.service';
import { DbService } from '../db/db.service';

@Controller('api')
export class BotController {
  constructor(
    private readonly bot: BotService,
    private readonly config: ConfigService,
    private readonly db: DbService,
  ) {}

  @Get('status')
  getStatus() {
    return this.bot.getStatus();
  }

  @Post('bot/start')
  async startBot() {
    try {
      await this.bot.start();
      return { ok: true };
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('bot/stop')
  async stopBot() {
    await this.bot.stop();
    return { ok: true };
  }

  @Get('settings')
  getSettings() {
    return this.config.getSettings();
  }

  @Patch('settings')
  async updateSettings(
    @Body() body: { keywords?: string[]; forwardImages?: boolean; sourceChannels?: string[]; destChannel?: string },
  ) {
    const wasRunning = this.bot.getStatus().state === 'running';
    const channelsChanged =
      (body.sourceChannels !== undefined &&
        JSON.stringify(body.sourceChannels) !== JSON.stringify(this.config.sourceChannels)) ||
      (body.destChannel !== undefined && body.destChannel !== this.config.destChannel);

    this.config.updateSettings(body);

    if (wasRunning && channelsChanged) {
      await this.bot.stop();
      await this.bot.start().catch(err => console.error('Restart failed:', err.message));
    }

    return { ok: true };
  }

  @Get('logs')
  getLogs() {
    return this.db.getRecentLogs(50);
  }
}