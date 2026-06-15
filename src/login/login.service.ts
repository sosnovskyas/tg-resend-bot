import { Injectable } from '@nestjs/common';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { Api } from 'telegram';
import { ConfigService } from '../config/config.service';

@Injectable()
export class LoginService {
  private client: TelegramClient | null = null;
  private phoneNumber: string | null = null;
  private phoneCodeHash: string | null = null;

  constructor(private readonly config: ConfigService) {}

  async sendCode(phoneNumber: string) {
    this.client = new TelegramClient(
      new StringSession(''),
      this.config.apiId,
      this.config.apiHash,
      { connectionRetries: 3 },
    );
    await this.client.connect();

    const result = await this.client.invoke(
      new Api.auth.SendCode({
        phoneNumber,
        apiId: this.config.apiId,
        apiHash: this.config.apiHash,
        settings: new Api.CodeSettings({}),
      }),
    );

    this.phoneNumber = phoneNumber;
    this.phoneCodeHash = (result as any).phoneCodeHash;
  }

  async verifyCode(code: string): Promise<{ requires2FA: boolean }> {
    if (!this.client || !this.phoneNumber || !this.phoneCodeHash) {
      throw new Error('Login session expired. Start over.');
    }

    try {
      await this.client.invoke(
        new Api.auth.SignIn({
          phoneNumber: this.phoneNumber,
          phoneCodeHash: this.phoneCodeHash,
          phoneCode: code,
        }),
      );

      const session = this.client.session.save() as unknown as string;
      this.config.setSession(session);
      await this.cleanup();
      return { requires2FA: false };
    } catch (err) {
      if (err.errorMessage === 'SESSION_PASSWORD_NEEDED') {
        return { requires2FA: true };
      }
      throw err;
    }
  }

  async verify2FA(password: string) {
    if (!this.client) throw new Error('Login session expired. Start over.');

    const { computeCheck } = require('telegram/Password');
    const passwordData = await this.client.invoke(new Api.account.GetPassword());
    const passwordCheck = await computeCheck(passwordData, password);
    await this.client.invoke(new Api.auth.CheckPassword({ password: passwordCheck }));

    const session = this.client.session.save() as unknown as string;
    this.config.setSession(session);
    await this.cleanup();
  }

  private async cleanup() {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
    this.phoneNumber = null;
    this.phoneCodeHash = null;
  }
}