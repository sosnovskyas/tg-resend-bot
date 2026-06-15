import { Body, Controller, HttpException, HttpStatus, Post } from '@nestjs/common';
import { LoginService } from './login.service';
import { BotService } from '../bot/bot.service';
import { ConfigService } from '../config/config.service';

@Controller('api/login')
export class LoginController {
  constructor(
    private readonly login: LoginService,
    private readonly bot: BotService,
    private readonly config: ConfigService,
  ) {}

  @Post('send-code')
  async sendCode(@Body() body: { phoneNumber: string }) {
    try {
      await this.login.sendCode(body.phoneNumber);
      return { ok: true };
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('verify-code')
  async verifyCode(@Body() body: { code: string }) {
    try {
      const result = await this.login.verifyCode(body.code);
      if (!result.requires2FA) {
        this.autoStartBot();
      }
      return result;
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('verify-2fa')
  async verify2FA(@Body() body: { password: string }) {
    try {
      await this.login.verify2FA(body.password);
      this.autoStartBot();
      return { ok: true };
    } catch (err) {
      throw new HttpException(err.message, HttpStatus.BAD_REQUEST);
    }
  }

  private autoStartBot() {
    if (this.config.sourceChannels.length && this.config.destChannel) {
      this.bot.start().catch(err => console.error('Auto-start failed:', err.message));
    }
  }
}
