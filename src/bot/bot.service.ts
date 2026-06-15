import { Injectable } from '@nestjs/common';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage } from 'telegram/events';
import { ConfigService } from '../config/config.service';
import { DbService } from '../db/db.service';
import { shouldForward } from '../common/filters';

export type BotState = 'stopped' | 'starting' | 'running' | 'error';

@Injectable()
export class BotService {
  private client: TelegramClient | null = null;
  private state: BotState = 'stopped';
  private errorMessage: string | null = null;
  private startedAt: number | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly db: DbService,
  ) {}

  getStatus() {
    return {
      state: this.state,
      errorMessage: this.errorMessage,
      startedAt: this.startedAt,
      sourceChannels: this.config.sourceChannels,
      destChannel: this.config.destChannel,
      sessionSet: !!this.config.getSession(),
    };
  }

  async start() {
    if (this.state === 'running' || this.state === 'starting') return;
    if (!this.config.getSession()) throw new Error('Session not set. Run login first.');
    if (!this.config.sourceChannels.length || !this.config.destChannel) {
      throw new Error('Source channels and destination channel must be configured');
    }

    this.state = 'starting';
    this.errorMessage = null;

    try {
      this.client = new TelegramClient(
        new StringSession(this.config.getSession()),
        this.config.apiId,
        this.config.apiHash,
        { connectionRetries: 3 },
      );

      await this.client.connect();

      this.client.addEventHandler(
        (event: any) => this.handleMessage(event),
        new NewMessage({ chats: this.config.sourceChannels }),
      );

      this.state = 'running';
      this.startedAt = Date.now();
      console.log(`[bot] Listening on [${this.config.sourceChannels.join(', ')}] → ${this.config.destChannel}`);
    } catch (err) {
      this.state = 'error';
      this.errorMessage = err.message;
      throw err;
    }
  }

  async stop() {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
    this.state = 'stopped';
    this.startedAt = null;
    console.log('[bot] Stopped');
  }

  private async handleMessage(event: any) {
    const message = event.message;
    const msgId: number = message.id;
    const { keywords, forwardImages } = this.config.getSettings();

    if (this.db.isForwarded(msgId)) {
      console.log(`[skip] ${msgId} already forwarded`);
      return;
    }

    if (!shouldForward(message, keywords, forwardImages)) {
      console.log(`[skip] ${msgId} filtered out`);
      return;
    }

    const fromPeer = message.peerId?.channelId
      ? `-100${message.peerId.channelId}`
      : message.chatId?.toString();

    try {
      await this.client.forwardMessages(this.config.destChannel, {
        messages: [msgId],
        fromPeer,
      });
      console.log(`[forwarded] ${msgId}`);
    } catch {
      try {
        if (message.photo) {
          await this.client.sendFile(this.config.destChannel, {
            file: message.photo,
            caption: message.caption || '',
          });
        } else if (message.video) {
          await this.client.sendFile(this.config.destChannel, {
            file: message.video,
            caption: message.caption || '',
          });
        } else if (message.document) {
          await this.client.sendFile(this.config.destChannel, {
            file: message.document,
            caption: message.caption || '',
          });
        } else {
          await this.client.sendMessage(this.config.destChannel, { message: message.text });
        }
        console.log(`[re-sent] ${msgId}`);
      } catch (err) {
        console.error(`[error] ${msgId}: ${err.message}`);
        return;
      }
    }

    const text = message.text || message.caption || null;
    this.db.markForwarded(msgId);
    this.db.logForwarded(msgId, text);
  }
}
